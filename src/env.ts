import type { OAuthHelpers } from "@cloudflare/workers-oauth-provider";

/** Bindings, variables and secrets. Configured in wrangler.jsonc and with `wrangler secret put`. */
export interface Env {
  DB: D1Database;
  OAUTH_KV: KVNamespace;
  /** Injected by OAuthProvider into the default handler. */
  OAUTH_PROVIDER: OAuthHelpers;
  GITHUB_CLIENT_ID: string;
  GITHUB_CLIENT_SECRET: string;
  /** The public URL clients connect to, for example https://helpdesk-mcp.you.workers.dev/mcp */
  MCP_RESOURCE: string;
  /** Local development only: "true" lets http://localhost/mcp skip login. Never set it in production. */
  DEV_AUTH_BYPASS?: string;
}

/** What completeAuthorization() stores in the token. Available to the /mcp handler as ctx.props. */
export interface AuthProps {
  githubId: string;
  login: string;
  name: string | null;
}
