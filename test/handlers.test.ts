import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ARTICLES } from "../src/data/articles.js";
import { Bm25Retriever } from "../src/core/retriever.js";
import { handlers, type Deps } from "../src/mcp/handlers.js";
import { schemas } from "../src/mcp/schemas.js";
import { createTestDb } from "./sqlite-d1.js";

const retriever = new Bm25Retriever(ARTICLES);
const json = (r: { content: { text: string }[] }) => JSON.parse(r.content[0].text);

function asUser(db: ReturnType<typeof createTestDb>, id: string, login: string): Deps {
  return { db, retriever, user: { id, login } };
}

describe("tool handlers", () => {
  it("search_knowledge_base tells the model to cite the source", async () => {
    const r = json(await handlers.search_knowledge_base(asUser(createTestDb(), "1", "a"), { question: "how do I add a printer" }));
    assert.equal(r.decision, "answer");
    assert.equal(r.source.id, "printer-add");
    assert.match(r.instructions, /cite it/);
  });

  it("search_knowledge_base tells the model to escalate, not answer, on a security incident", async () => {
    const r = json(
      await handlers.search_knowledge_base(asUser(createTestDb(), "1", "a"), { question: "someone is logged in to my account" }),
    );
    assert.equal(r.decision, "escalate");
    assert.match(r.instructions, /escalate_to_human/);
  });

  it("escalate_to_human creates an urgent security ticket", async () => {
    const deps = asUser(createTestDb(), "1", "alice");
    const r = json(await handlers.escalate_to_human(deps, { reason: "security_incident", summary: "Clicked a phishing link and typed password" }));
    assert.equal(r.ticket.priority, "urgent");
    assert.equal(r.ticket.category, "security");
    assert.equal(r.ticket.escalated, true);
  });

  it("returns a clear isError result instead of throwing", async () => {
    const r = await handlers.get_ticket(asUser(createTestDb(), "1", "a"), { ticket_id: "HD-42" });
    assert.equal(r.isError, true);
    assert.match(r.content[0].text, /No ticket HD-42/);
  });

  it("one user's tool calls can't see another user's tickets", async () => {
    const db = createTestDb();
    const alice = asUser(db, "1", "alice");
    const bob = asUser(db, "2", "bob");
    const created = json(await handlers.create_ticket(alice, { title: "Monitor broken", description: "Dock not detected", category: "devices" }));
    assert.equal(json(await handlers.list_my_tickets(bob, {})).count, 0);
    assert.equal((await handlers.get_ticket(bob, { ticket_id: created.ticket.id })).isError, true);
    assert.equal((await handlers.update_ticket(bob, { ticket_id: created.ticket.id, status: "closed" })).isError, true);
  });

  it("check_system_status summarizes known issues", async () => {
    const r = json(await handlers.check_system_status(asUser(createTestDb(), "1", "a"), {}));
    assert.match(r.summary, /2 service\(s\) with known issues/);
  });
});

describe("input validation (zod)", () => {
  it("accepts good input and applies defaults", () => {
    const r = schemas.create_ticket.parse({ title: "Laptop slow", description: "Takes 5 minutes to boot", category: "devices" });
    assert.equal(r.priority, "normal");
  });

  it("rejects bad input with readable messages", () => {
    const bad = schemas.get_ticket.safeParse({ ticket_id: "drop table" });
    assert.equal(bad.success, false);
    assert.match(JSON.stringify(bad.error?.issues), /Ticket IDs look like HD-1042/);

    assert.equal(schemas.create_ticket.safeParse({ title: "x", description: "short", category: "devices" }).success, false);
    assert.equal(schemas.create_ticket.safeParse({ title: "Valid title", description: "Valid description", category: "cars" }).success, false);
    assert.equal(schemas.list_my_tickets.safeParse({ limit: 500 }).success, false);
    assert.equal(schemas.update_ticket.safeParse({ ticket_id: "HD-1", status: "resolved" }).success, false);
  });
});
