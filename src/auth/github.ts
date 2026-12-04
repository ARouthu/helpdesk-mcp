import type { AuthRequest } from "@cloudflare/workers-oauth-provider";
import type { AuthProps, Env } from "../env.js";
import { escapeHtml, pkcePair, randomToken, readCookie, safeEqual, setCookie } from "./util.js";

/**
 * The login half of OAuth. Two OAuth flows chain together here:
 *
 *   MCP client --(OAuth 2.1 + PKCE)--> this Worker --(OAuth + PKCE)--> GitHub
 *
 * This Worker is the authorization server for Claude/Copilot, and an OAuth
 * client of GitHub. GitHub only proves who the user is. The token the MCP
 * client receives is issued by this Worker (via OAuthProvider) and works
 * only against this server's /mcp endpoint.
 */

const CONSENT_COOKIE = "helpdesk_consent";
const STATE_COOKIE = "helpdesk_state";
const TEN_MINUTES = 600;

interface PendingLogin {
  oauthReq: AuthRequest;
  verifier: string;
}

export const githubHandler = {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/authorize" && request.method === "GET") return showConsent(request, env);
    if (url.pathname === "/authorize" && request.method === "POST") return handleConsent(request, env);
    if (url.pathname === "/callback" && request.method === "GET") return handleCallback(request, env);
    if (url.pathname === "/" && request.method === "GET") return landingPage(url);
    return new Response("Not found", { status: 404 });
  },
};

/**
 * Step 1: show who is asking for access before sending the user to GitHub.
 * Without this page, any site could register a client and silently obtain a
 * token for a user who is already signed in to GitHub (a "confused deputy").
 */
async function showConsent(request: Request, env: Env): Promise<Response> {
  let oauthReq: AuthRequest;
  try {
    oauthReq = await env.OAUTH_PROVIDER.parseAuthRequest(request);
  } catch (err) {
    return htmlResponse(page("Invalid request", `<p>${escapeHtml(String((err as Error).message ?? err))}</p>`), 400);
  }
  const client = await env.OAUTH_PROVIDER.lookupClient(oauthReq.clientId);
  if (!client) return htmlResponse(page("Unknown application", "<p>This application is not registered.</p>"), 400);

  const consentId = randomToken();
  await env.OAUTH_KV.put(`consent:${consentId}`, JSON.stringify(oauthReq), { expirationTtl: TEN_MINUTES });

  const clientName = escapeHtml(client.clientName || "An MCP client");
  const redirectHost = escapeHtml(safeHost(oauthReq.redirectUri));
  const body = `
    <p><strong>${clientName}</strong> wants to use the Brightline IT Help Desk on your behalf.</p>
    <p>It will be able to search IT articles, check system status, and create, read and update <em>your</em> tickets.</p>
    <p class="muted">After you approve, you'll be sent back to <code>${redirectHost}</code>.</p>
    <form method="POST" action="/authorize">
      <input type="hidden" name="consent_id" value="${consentId}">
      <button name="decision" value="approve">Continue with GitHub</button>
      <button name="decision" value="deny" class="secondary">Cancel</button>
    </form>`;
  return htmlResponse(page("Allow access?", body), 200, {
    "Set-Cookie": setCookie(CONSENT_COOKIE, consentId, TEN_MINUTES),
    // The consent page must never be framed, or a hostile site could trick a click on "Continue".
    "Content-Security-Policy": "frame-ancestors 'none'",
    "X-Frame-Options": "DENY",
  });
}

/** Step 2: the user approved. Start GitHub's OAuth flow, with our own PKCE pair. */
async function handleConsent(request: Request, env: Env): Promise<Response> {
  const form = await request.formData();
  const consentId = String(form.get("consent_id") ?? "");
  const cookie = readCookie(request, CONSENT_COOKIE);
  // The form value must match the cookie this browser got with the page: a cross-site form post can't do that.
  if (!consentId || !cookie || !safeEqual(consentId, cookie)) {
    return htmlResponse(page("Session expired", "<p>Please start the connection again from your app.</p>"), 400);
  }
  const stored = await env.OAUTH_KV.get(`consent:${consentId}`);
  await env.OAUTH_KV.delete(`consent:${consentId}`);
  if (!stored) return htmlResponse(page("Session expired", "<p>Please start the connection again from your app.</p>"), 400);
  const oauthReq = JSON.parse(stored) as AuthRequest;

  if (form.get("decision") !== "approve") {
    const back = new URL(oauthReq.redirectUri);
    back.searchParams.set("error", "access_denied");
    if (oauthReq.state) back.searchParams.set("state", oauthReq.state);
    return Response.redirect(back.toString(), 302);
  }

  const { verifier, challenge } = await pkcePair();
  const state = randomToken();
  const pending: PendingLogin = { oauthReq, verifier };
  await env.OAUTH_KV.put(`login:${state}`, JSON.stringify(pending), { expirationTtl: TEN_MINUTES });

  const github = new URL("https://github.com/login/oauth/authorize");
  github.searchParams.set("client_id", env.GITHUB_CLIENT_ID);
  github.searchParams.set("redirect_uri", new URL("/callback", request.url).toString());
  github.searchParams.set("scope", "read:user"); // identity only: we never touch the user's repos
  github.searchParams.set("state", state);
  github.searchParams.set("code_challenge", challenge);
  github.searchParams.set("code_challenge_method", "S256");

  return new Response(null, {
    status: 302,
    headers: { Location: github.toString(), "Set-Cookie": setCookie(STATE_COOKIE, state, TEN_MINUTES) },
  });
}

/** Step 3: GitHub sent the user back. Verify state, swap the code for a GitHub token, look up the user, issue our token. */
async function handleCallback(request: Request, env: Env): Promise<Response> {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const cookie = readCookie(request, STATE_COOKIE);
  if (!code || !state || !cookie || !safeEqual(state, cookie)) {
    return htmlResponse(page("Sign-in failed", "<p>The sign-in link was invalid or expired. Please try again.</p>"), 400);
  }
  const stored = await env.OAUTH_KV.get(`login:${state}`);
  await env.OAUTH_KV.delete(`login:${state}`); // single use
  if (!stored) return htmlResponse(page("Sign-in expired", "<p>Please start the connection again.</p>"), 400);
  const { oauthReq, verifier } = JSON.parse(stored) as PendingLogin;

  const tokenRes = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: env.GITHUB_CLIENT_ID,
      client_secret: env.GITHUB_CLIENT_SECRET,
      code,
      redirect_uri: new URL("/callback", request.url).toString(),
      code_verifier: verifier,
    }),
  });
  const token = (await tokenRes.json()) as { access_token?: string; error_description?: string };
  if (!token.access_token) {
    return htmlResponse(page("Sign-in failed", `<p>GitHub said: ${escapeHtml(token.error_description ?? "no access token")}</p>`), 502);
  }

  const userRes = await fetch("https://api.github.com/user", {
    headers: { Authorization: `Bearer ${token.access_token}`, "User-Agent": "helpdesk-mcp", Accept: "application/vnd.github+json" },
  });
  if (!userRes.ok) return htmlResponse(page("Sign-in failed", "<p>Could not read your GitHub profile.</p>"), 502);
  const gh = (await userRes.json()) as { id: number; login: string; name: string | null };

  // The GitHub token is used once, here, and then dropped. Only identity goes into our token's props.
  const props: AuthProps = { githubId: String(gh.id), login: gh.login, name: gh.name };
  const { redirectTo } = await env.OAUTH_PROVIDER.completeAuthorization({
    request: oauthReq,
    userId: props.githubId,
    metadata: { label: gh.login },
    scope: oauthReq.scope,
    props,
  });

  return new Response(null, {
    status: 302,
    headers: { Location: redirectTo, "Set-Cookie": setCookie(STATE_COOKIE, "", 0) },
  });
}

function landingPage(url: URL): Response {
  const endpoint = escapeHtml(`${url.origin}/mcp`);
  return htmlResponse(
    page(
      "Brightline IT Help Desk (MCP)",
      `<p>This is a remote MCP server. Add it to Claude or Copilot Studio with this URL:</p><p><code>${endpoint}</code></p>
       <p class="muted">You'll be asked to sign in with GitHub. Every user sees only their own tickets.</p>`,
    ),
  );
}

function safeHost(uri: string): string {
  try {
    return new URL(uri).host;
  } catch {
    return "an unknown address";
  }
}

function htmlResponse(html: string, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(html, { status, headers: { "Content-Type": "text/html; charset=utf-8", ...headers } });
}

function page(title: string, body: string): string {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(title)}</title>
<style>
  body{font:16px/1.5 system-ui,sans-serif;max-width:32rem;margin:4rem auto;padding:0 1rem;color:#1a1a1a}
  h1{font-size:1.4rem} .muted{color:#666;font-size:.9rem} code{background:#f2f2f2;padding:.1rem .3rem;border-radius:4px}
  button{font:inherit;padding:.6rem 1rem;border-radius:6px;border:1px solid #1a1a1a;background:#1a1a1a;color:#fff;cursor:pointer;margin-right:.5rem}
  button.secondary{background:#fff;color:#1a1a1a}
</style></head><body><h1>${escapeHtml(title)}</h1>${body}</body></html>`;
}
