import type { Db } from "./db.js";

/** The signed-in user, taken from the verified OAuth token. Never from tool input. */
export interface User {
  id: string;
  login: string;
}

export type Priority = "low" | "normal" | "high" | "urgent";
export type Status = "open" | "in_progress" | "waiting_on_user" | "resolved" | "closed";

export interface Ticket {
  id: string; // display form, e.g. "HD-1042"
  title: string;
  description: string;
  category: string;
  priority: Priority;
  status: Status;
  escalated: boolean;
  escalationReason: string | null;
  createdAt: string;
  updatedAt: string;
  comments?: { author: string; body: string; createdAt: string }[];
}

export class TicketError extends Error {
  constructor(
    public code: "not_found" | "invalid_id" | "invalid_change" | "nothing_to_update",
    message: string,
  ) {
    super(message);
  }
}

interface TicketRow {
  id: number;
  title: string;
  description: string;
  category: string;
  priority: Priority;
  status: Status;
  escalated: number;
  escalation_reason: string | null;
  created_at: string;
  updated_at: string;
}

/** Statuses a user may set themselves. "in_progress" and "resolved" belong to the IT team. */
const USER_SETTABLE: Status[] = ["open", "closed"];

export const formatTicketId = (n: number) => `HD-${n}`;

/** Accepts "HD-1042", "hd-1042", "#1042" or "1042". */
export function parseTicketId(input: string): number {
  const m = input.trim().match(/^(?:hd-|#)?(\d{1,9})$/i);
  if (!m) throw new TicketError("invalid_id", `"${input}" is not a ticket ID. Ticket IDs look like HD-1042.`);
  return Number(m[1]);
}

const toTicket = (r: TicketRow): Ticket => ({
  id: formatTicketId(r.id),
  title: r.title,
  description: r.description,
  category: r.category,
  priority: r.priority,
  status: r.status,
  escalated: r.escalated === 1,
  escalationReason: r.escalation_reason,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

/**
 * All ticket access goes through this class, and every query includes
 * `owner_id = ?`. A user asking for someone else's ticket gets the same
 * "not found" as for a ticket that does not exist, so IDs reveal nothing.
 */
export class TicketService {
  constructor(private db: Db) {}

  async create(
    user: User,
    input: { title: string; description: string; category: string; priority?: Priority },
    escalation?: { reason: string },
  ): Promise<Ticket> {
    const row = await this.db
      .prepare(
        `INSERT INTO tickets (owner_id, owner_login, title, description, category, priority, escalated, escalation_reason)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)
         RETURNING *`,
      )
      .bind(
        user.id,
        user.login,
        input.title,
        input.description,
        input.category,
        input.priority ?? "normal",
        escalation ? 1 : 0,
        escalation?.reason ?? null,
      )
      .first<TicketRow>();
    if (!row) throw new Error("Insert returned no row");
    return toTicket(row);
  }

  async get(user: User, ticketId: string): Promise<Ticket> {
    const id = parseTicketId(ticketId);
    const row = await this.db
      .prepare(`SELECT * FROM tickets WHERE id = ? AND owner_id = ?`)
      .bind(id, user.id)
      .first<TicketRow>();
    if (!row) throw new TicketError("not_found", `No ticket ${formatTicketId(id)} found in your tickets.`);
    const { results } = await this.db
      .prepare(`SELECT author, body, created_at FROM ticket_comments WHERE ticket_id = ? ORDER BY id`)
      .bind(id)
      .all<{ author: string; body: string; created_at: string }>();
    return { ...toTicket(row), comments: results.map((c) => ({ author: c.author, body: c.body, createdAt: c.created_at })) };
  }

  async list(user: User, opts: { status?: Status | "active"; limit?: number } = {}): Promise<Ticket[]> {
    const limit = opts.limit ?? 20;
    let sql = `SELECT * FROM tickets WHERE owner_id = ?`;
    const params: unknown[] = [user.id];
    if (opts.status === "active") {
      sql += ` AND status NOT IN ('resolved', 'closed')`;
    } else if (opts.status) {
      sql += ` AND status = ?`;
      params.push(opts.status);
    }
    sql += ` ORDER BY updated_at DESC, id DESC LIMIT ?`;
    params.push(limit);
    const { results } = await this.db.prepare(sql).bind(...params).all<TicketRow>();
    return results.map(toTicket);
  }

  async update(
    user: User,
    ticketId: string,
    changes: { status?: Status; priority?: Priority; comment?: string },
  ): Promise<Ticket> {
    if (changes.status === undefined && changes.priority === undefined && !changes.comment) {
      throw new TicketError("nothing_to_update", "Nothing to update. Provide a status, a priority, or a comment.");
    }
    if (changes.status && !USER_SETTABLE.includes(changes.status)) {
      throw new TicketError(
        "invalid_change",
        `You can set a ticket to ${USER_SETTABLE.join(" or ")}. "${changes.status}" is set by the IT team.`,
      );
    }
    // Ownership check first: get() throws not_found for other users' tickets.
    await this.get(user, ticketId);
    const id = parseTicketId(ticketId);

    if (changes.status || changes.priority) {
      await this.db
        .prepare(
          `UPDATE tickets
             SET status = COALESCE(?, status),
                 priority = COALESCE(?, priority),
                 updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
           WHERE id = ? AND owner_id = ?`,
        )
        .bind(changes.status ?? null, changes.priority ?? null, id, user.id)
        .run();
    }
    if (changes.comment) {
      await this.db
        .prepare(`INSERT INTO ticket_comments (ticket_id, author, body) VALUES (?, ?, ?)`)
        .bind(id, user.login, changes.comment)
        .run();
      if (!changes.status && !changes.priority) {
        await this.db
          .prepare(`UPDATE tickets SET updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ? AND owner_id = ?`)
          .bind(id, user.id)
          .run();
      }
    }
    return this.get(user, ticketId);
  }
}
