import { McpServer } from "@modelcontextprotocol/server";
import { ARTICLES } from "../data/articles.js";
import { Bm25Retriever } from "../core/retriever.js";
import type { Db } from "../core/db.js";
import type { User } from "../core/tickets.js";
import { handlers, type Deps } from "./handlers.js";
import * as s from "./schemas.js";

// Built once per Worker instance and reused across requests: the index is read-only.
const retriever = new Bm25Retriever(ARTICLES);

/**
 * Builds a fresh MCP server for one request. createMcpHandler calls this per
 * request (the server is stateless), and the user is captured in the closure,
 * so each request's tools only ever see that request's verified user.
 */
export function buildServer(db: Db, user: User): McpServer {
  const deps: Deps = { db, retriever, user };
  const server = new McpServer({ name: "helpdesk-mcp", version: "1.0.0" });

  server.registerTool(
    "search_knowledge_base",
    {
      title: "Search IT knowledge base",
      description:
        "Search Brightline's IT how-to articles. Call this first for any IT question. It returns either an article to answer from, " +
        "with its source, or a decision to escalate (security incidents, access requests, or questions the knowledge base can't answer confidently).",
      inputSchema: s.searchKnowledgeBaseShape,
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    (args) => handlers.search_knowledge_base(deps, args),
  );

  server.registerTool(
    "check_system_status",
    {
      title: "Check system status",
      description:
        "Check the IT status page for email, VPN, Wi-Fi and printers. Call this when a user reports something not working, before troubleshooting, to see if it's a known outage.",
      inputSchema: s.checkSystemStatusShape,
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    (args) => handlers.check_system_status(deps, args),
  );

  server.registerTool(
    "create_ticket",
    {
      title: "Create ticket",
      description:
        "Open a help desk ticket for the signed-in user when the knowledge base didn't solve the problem. Confirm the details with the user first.",
      inputSchema: s.createTicketShape,
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
    },
    (args) => handlers.create_ticket(deps, args),
  );

  server.registerTool(
    "get_ticket",
    {
      title: "Get ticket",
      description: "Get one of the signed-in user's tickets, with its comments.",
      inputSchema: s.getTicketShape,
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    (args) => handlers.get_ticket(deps, args),
  );

  server.registerTool(
    "list_my_tickets",
    {
      title: "List my tickets",
      description: "List the signed-in user's tickets, newest activity first. Users only ever see their own tickets.",
      inputSchema: s.listMyTicketsShape,
      annotations: { readOnlyHint: true, openWorldHint: false },
    },
    (args) => handlers.list_my_tickets(deps, args),
  );

  server.registerTool(
    "update_ticket",
    {
      title: "Update ticket",
      description:
        "Add a comment to one of the user's tickets, change its priority, close it when the user says it's solved, or reopen it.",
      inputSchema: s.updateTicketShape,
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
    },
    (args) => handlers.update_ticket(deps, args),
  );

  server.registerTool(
    "escalate_to_human",
    {
      title: "Escalate to a human",
      description:
        "Hand the conversation to the IT team. Use it when search_knowledge_base says to escalate, for any security incident, " +
        "for access or permission requests, or when the user asks for a person. Creates a high-priority ticket.",
      inputSchema: s.escalateToHumanShape,
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false },
    },
    (args) => handlers.escalate_to_human(deps, args),
  );

  return server;
}
