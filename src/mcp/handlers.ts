import { answerQuestion } from "../core/kb.js";
import type { Retriever } from "../core/retriever.js";
import type { Db } from "../core/db.js";
import { getSystemStatus, type Service } from "../core/status.js";
import { TicketError, TicketService, type Priority, type Status, type User } from "../core/tickets.js";

/**
 * Tool logic, kept separate from MCP wiring so tests can call it directly.
 * Every handler gets the signed-in user from the verified token. Nothing in
 * the tool arguments can change whose tickets are read or written.
 */
export interface Deps {
  db: Db;
  retriever: Retriever;
  user: User;
}

export interface ToolResult {
  content: { type: "text"; text: string }[];
  isError?: boolean;
  [key: string]: unknown;
}

const ok = (data: unknown): ToolResult => ({ content: [{ type: "text", text: JSON.stringify(data, null, 2) }] });
const fail = (message: string): ToolResult => ({ content: [{ type: "text", text: message }], isError: true });

/** Turns expected errors into clear messages and hides unexpected ones. */
async function guard(fn: () => Promise<ToolResult>): Promise<ToolResult> {
  try {
    return await fn();
  } catch (err) {
    if (err instanceof TicketError) return fail(err.message);
    console.error("tool error", err);
    return fail("Something went wrong on the help desk server. Please try again in a moment.");
  }
}

const SECURITY_NOTE =
  "Tell the user not to use the affected account or device until the security team contacts them.";

export const handlers = {
  async search_knowledge_base(deps: Deps, args: { question: string }): Promise<ToolResult> {
    const result = answerQuestion(deps.retriever, args.question);
    if (result.decision === "answer") {
      return ok({
        ...result,
        instructions: `Answer using only this article and cite it as "${result.source.title}" (${result.source.id}). If the user says it did not help, offer to create a ticket.`,
      });
    }
    return ok({
      ...result,
      instructions:
        `Do not answer from the closest articles. Call escalate_to_human with reason "${result.reason}".` +
        (result.reason === "security_incident" ? ` ${SECURITY_NOTE}` : ""),
    });
  },

  async create_ticket(
    deps: Deps,
    args: { title: string; description: string; category: string; priority?: Priority },
  ): Promise<ToolResult> {
    return guard(async () => {
      const ticket = await new TicketService(deps.db).create(deps.user, args);
      return ok({ message: `Created ${ticket.id}.`, ticket });
    });
  },

  async get_ticket(deps: Deps, args: { ticket_id: string }): Promise<ToolResult> {
    return guard(async () => ok(await new TicketService(deps.db).get(deps.user, args.ticket_id)));
  },

  async list_my_tickets(
    deps: Deps,
    args: { status?: Status | "active"; limit?: number },
  ): Promise<ToolResult> {
    return guard(async () => {
      const tickets = await new TicketService(deps.db).list(deps.user, args);
      return ok({
        count: tickets.length,
        tickets: tickets.map(({ id, title, status, priority, escalated, updatedAt }) => ({ id, title, status, priority, escalated, updatedAt })),
      });
    });
  },

  async update_ticket(
    deps: Deps,
    args: { ticket_id: string; status?: Status; priority?: Priority; comment?: string },
  ): Promise<ToolResult> {
    return guard(async () => {
      const { ticket_id, ...changes } = args;
      const ticket = await new TicketService(deps.db).update(deps.user, ticket_id, changes);
      return ok({ message: `Updated ${ticket.id}.`, ticket });
    });
  },

  async check_system_status(deps: Deps, args: { service?: Service }): Promise<ToolResult> {
    return guard(async () => {
      const services = await getSystemStatus(deps.db, args.service);
      const problems = services.filter((s) => s.state !== "operational");
      return ok({
        summary: problems.length ? `${problems.length} service(s) with known issues.` : "All checked services are operational.",
        services,
      });
    });
  },

  async escalate_to_human(
    deps: Deps,
    args: { reason: string; summary: string; category?: string },
  ): Promise<ToolResult> {
    return guard(async () => {
      const security = args.reason === "security_incident";
      const ticket = await new TicketService(deps.db).create(
        deps.user,
        {
          title: `[Escalated: ${args.reason.replace(/_/g, " ")}] ${args.summary.slice(0, 80)}`,
          description: args.summary,
          category: security ? "security" : (args.category ?? "other"),
          priority: security ? "urgent" : "high",
        },
        { reason: args.reason },
      );
      return ok({
        message: `Escalated to the IT team as ${ticket.id}. A technician will follow up${security ? " within 15 minutes" : " within one business day"}.`,
        ticket,
        instructions: security ? SECURITY_NOTE : "Tell the user the ticket number and expected response time.",
      });
    });
  },
};
