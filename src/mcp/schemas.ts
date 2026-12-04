import { z } from "zod";
import { SERVICES } from "../core/status.js";

/**
 * Input schemas for every tool. The MCP SDK validates arguments against these
 * before a handler runs, and sends the client a readable error when they fail.
 * Each field's .describe() text is shown to the model, so it doubles as
 * documentation for Claude and Copilot.
 */

export const CATEGORIES = ["network", "accounts", "email", "printing", "devices", "software", "security", "other"] as const;
export const PRIORITIES = ["low", "normal", "high", "urgent"] as const;

const ticketId = z
  .string()
  .trim()
  .regex(/^(?:hd-|#)?\d{1,9}$/i, "Ticket IDs look like HD-1042.")
  .describe("Ticket ID, for example HD-1042.");

export const searchKnowledgeBaseShape = {
  question: z
    .string()
    .trim()
    .min(3, "Ask a question of at least 3 characters.")
    .max(500, "Keep the question under 500 characters.")
    .describe("The user's IT question, in their own words."),
};

export const createTicketShape = {
  title: z.string().trim().min(5, "Title needs at least 5 characters.").max(120).describe("One-line summary of the problem."),
  description: z
    .string()
    .trim()
    .min(10, "Describe the problem in at least 10 characters.")
    .max(4000)
    .describe("What happened, what the user already tried, and any error messages."),
  category: z.enum(CATEGORIES).describe("Best-fit category."),
  priority: z.enum(PRIORITIES).default("normal").describe("urgent = nobody can work; high = one person blocked; normal otherwise."),
};

export const getTicketShape = { ticket_id: ticketId };

export const listMyTicketsShape = {
  status: z
    .enum(["active", "open", "in_progress", "waiting_on_user", "resolved", "closed"])
    .optional()
    .describe('Filter by status. "active" means anything not resolved or closed. Omit for all tickets.'),
  limit: z.number().int().min(1).max(50).default(20).describe("Maximum tickets to return (1-50)."),
};

export const updateTicketShape = {
  ticket_id: ticketId,
  status: z.enum(["open", "closed"]).optional().describe('"closed" if the user says the problem is solved, "open" to reopen.'),
  priority: z.enum(PRIORITIES).optional(),
  comment: z.string().trim().min(1).max(2000).optional().describe("A note to add to the ticket, for example new details from the user."),
};

export const checkSystemStatusShape = {
  service: z.enum(SERVICES).optional().describe("One service to check. Omit to get all services."),
};

export const escalateToHumanShape = {
  reason: z
    .enum(["security_incident", "access_request", "human_requested", "low_confidence", "other"])
    .describe("Why a person is needed. Use the reason search_knowledge_base returned when it said to escalate."),
  summary: z
    .string()
    .trim()
    .min(10, "Summarize the situation in at least 10 characters.")
    .max(2000)
    .describe("What the user needs and what has been tried, written for the technician."),
  category: z.enum(CATEGORIES).default("other"),
};

/** z.object versions, used by the tests to check validation rules directly. */
export const schemas = {
  search_knowledge_base: z.object(searchKnowledgeBaseShape),
  create_ticket: z.object(createTicketShape),
  get_ticket: z.object(getTicketShape),
  list_my_tickets: z.object(listMyTicketsShape),
  update_ticket: z.object(updateTicketShape),
  check_system_status: z.object(checkSystemStatusShape),
  escalate_to_human: z.object(escalateToHumanShape),
};
