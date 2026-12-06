# helpdesk-mcp

An IT help desk that an AI assistant (Claude or Microsoft Copilot) can run. It is an MCP server: it gives the assistant a small set of tools to answer IT questions from a knowledge base, check for outages, and open and track tickets. When a question needs a person, such as a security incident or an access request, the server escalates it instead of answering.

Brightline, the company in the knowledge base, is made up.

## What it does

A user asks the assistant something like "My VPN keeps dropping." The assistant uses the tools to:

1. Check the status page, and find that the VPN is having a known issue.
2. Search the knowledge base, and answer with the steps from the matching article.
3. If that doesn't fix it, open a ticket for the user and track it later.

## Tools

| Tool | What it does |
| --- | --- |
| `search_knowledge_base` | Finds the best help article for a question, or says the question should go to a person |
| `check_system_status` | Shows whether email, VPN, Wi-Fi or printers have a known problem |
| `create_ticket` | Opens a ticket for the signed-in user |
| `get_ticket` | Shows one of the user's tickets, with its comments |
| `list_my_tickets` | Lists the user's tickets |
| `update_ticket` | Adds a comment, changes priority, or closes or reopens a ticket |
| `escalate_to_human` | Hands the issue to the IT team as a high-priority ticket |

## How a question gets answered

`search_knowledge_base` makes one of two decisions: answer, or escalate.

1. **Escalation rules run first.** Some questions should never get an automatic answer: "I clicked a link and typed my password", "my laptop was stolen", "I need admin rights", "let me talk to a person". These match simple text rules and go straight to a person.
2. **Then search.** The question is matched against 25 help articles using BM25, a standard keyword-ranking method.
3. **Then a confidence check.** If the best article covers less than 40% of the question, the server escalates instead of guessing.

## Security

- Users sign in with GitHub (OAuth). Every tool acts as the signed-in user, taken from their login, never from what the assistant sends.
- Users can only see and change their own tickets.
- Users can close or reopen a ticket, but only the IT team can mark it resolved.

## Built with

- **Cloudflare Workers:** runs the server.
- **Cloudflare D1** (a SQLite database): stores tickets and the status page.
- **TypeScript**, the **MCP TypeScript SDK**, and **Zod** to check tool inputs.
- **GitHub OAuth** for sign-in.

## Project layout

```
src/
  index.ts         Entry point: sends /mcp to the tools, everything else to the login flow
  mcp/             Tool definitions and their input checks
  core/            Help desk logic: search, escalation rules, tickets, status page
  auth/            GitHub sign-in
  data/articles.ts The knowledge base
migrations/        Database tables
test/              Tests
```

## Run it locally

Requires Node.js 22.13 or later.

```
npm install                # downloads the libraries the project uses
npm run db:migrate:local   # creates the local database
npm run dev                # starts the server at http://localhost:8788
```

To try the tools by hand, run `npm run inspector`, which opens the MCP Inspector in the browser, and connect it to `http://localhost:8788/mcp`. For this to work without signing in, copy `.dev.vars.example` to `.dev.vars`. It turns on a login bypass that only works on your own computer.

## Tests

```
npm test
```

The tests cover search and escalation decisions, tickets (including users not seeing each other's tickets), the tool handlers, and the login helpers. They run against an in-memory SQLite database that uses the same tables as production.

## Deploy

Needs a free Cloudflare account and a GitHub OAuth app whose callback URL is `https://<your-worker-url>/callback`.

```
npx wrangler login
npx wrangler d1 create helpdesk                # paste the database_id into wrangler.jsonc
npx wrangler kv namespace create OAUTH_KV      # paste the id into wrangler.jsonc
npx wrangler secret put GITHUB_CLIENT_ID
npx wrangler secret put GITHUB_CLIENT_SECRET
npm run db:migrate:remote
npm run deploy
```

Then set `MCP_RESOURCE` in `wrangler.jsonc` to your Worker URL plus `/mcp`, and deploy again.

## Connect it to Claude

In Claude, add a custom connector with the URL `https://<your-worker-url>/mcp`. Claude opens the GitHub sign-in, and then the tools are available in chat.

## Next steps

- A demo page to try it in the browser

## License

MIT
