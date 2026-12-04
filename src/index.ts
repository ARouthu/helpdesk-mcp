import { OAuthProvider } from "@cloudflare/workers-oauth-provider";
import { createMcpHandler } from "agents/mcp/server";
import { githubHandler } from "./auth/github.js";
import type { User } from "./core/tickets.js";
import type { AuthProps, Env } from "./env.js";
import { buildServer } from "./mcp/server.js";

/**
 * Request flow:
 *
 *   /mcp                    -> OAuthProvider checks the Bearer token, then mcpApi
 *   /authorize, /callback   -> githubHandler (consent page + GitHub login)
 *   /oauth/token,
 *   /oauth/register,
 *   /.well-known/*          -> handled inside OAuthProvider
 *
 * OAuthProvider only calls mcpApi with a valid, unexpired token issued by this
 * Worker for this resource. ctx.props is what githubHandler stored at login.
 */
const mcpApi = {
  fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    // workers-types v5 types ctx.props as unknown; OAuthProvider sets it to what githubHandler stored.
    const props = ctx.props as AuthProps | undefined;
    if (!props?.githubId) return Promise.resolve(new Response("Unauthorized", { status: 401 }));
    return serveMcp(request, env, ctx, { id: props.githubId, login: props.login });
  },
};

function serveMcp(request: Request, env: Env, ctx: ExecutionContext, user: User): Promise<Response> {
  // A fresh server per request, closed over this request's user. Nothing is shared between users.
  const handler = createMcpHandler(() => buildServer(env.DB, user), { route: "/mcp" });
  return handler(request, env, ctx);
}

let provider: OAuthProvider | undefined;
function getProvider(env: Env): OAuthProvider {
  provider ??= new OAuthProvider({
    apiRoute: "/mcp",
    apiHandler: mcpApi,
    defaultHandler: githubHandler,
    authorizeEndpoint: "/authorize",
    tokenEndpoint: "/oauth/token",
    // Dynamic Client Registration: Claude and Copilot Studio ("Dynamic discovery") register themselves.
    clientRegistrationEndpoint: "/oauth/register",
    scopesSupported: ["helpdesk"],
    // Tokens are bound to this exact resource URL, so they can't be replayed against another server.
    resourceMetadata: { resource: env.MCP_RESOURCE },
  });
  return provider;
}

const DEV_USER: User = { id: "dev-user", login: "local-dev" };
const isLocalhost = (url: URL) => url.hostname === "localhost" || url.hostname === "127.0.0.1";

export default {
  fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    // Local development shortcut for the MCP Inspector. Requires BOTH the
    // flag from .dev.vars AND a localhost request, so it can't switch on in production.
    if (env.DEV_AUTH_BYPASS === "true" && isLocalhost(url) && url.pathname === "/mcp") {
      return serveMcp(request, env, ctx, DEV_USER);
    }
    return getProvider(env).fetch(request, env, ctx);
  },
} satisfies ExportedHandler<Env>;
