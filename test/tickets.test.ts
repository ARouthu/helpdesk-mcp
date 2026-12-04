import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { TicketError, TicketService, parseTicketId } from "../src/core/tickets.js";
import { getSystemStatus } from "../src/core/status.js";
import { createTestDb } from "./sqlite-d1.js";

const alice = { id: "1001", login: "alice" };
const bob = { id: "2002", login: "bob" };
const sample = { title: "VPN drops", description: "Disconnects every few minutes", category: "network" };

describe("TicketService", () => {
  let tickets: TicketService;
  beforeEach(() => {
    tickets = new TicketService(createTestDb());
  });

  it("creates a ticket with defaults and a display ID", async () => {
    const t = await tickets.create(alice, sample);
    assert.match(t.id, /^HD-\d+$/);
    assert.equal(t.status, "open");
    assert.equal(t.priority, "normal");
    assert.equal(t.escalated, false);
  });

  it("gets a ticket by any accepted ID format", async () => {
    const t = await tickets.create(alice, sample);
    const n = t.id.slice(3);
    for (const id of [t.id, t.id.toLowerCase(), `#${n}`, n]) {
      assert.equal((await tickets.get(alice, id)).id, t.id);
    }
  });

  describe("ownership isolation", () => {
    it("hides other users' tickets from get, with the same message as a missing ticket", async () => {
      const t = await tickets.create(alice, sample);
      const theirs = await tickets.get(bob, t.id).catch((e) => e);
      const missing = await tickets.get(bob, "HD-999999").catch((e) => e);
      assert.ok(theirs instanceof TicketError && theirs.code === "not_found");
      assert.equal(theirs.message.replace(/HD-\d+/, "X"), missing.message.replace(/HD-\d+/, "X"));
    });

    it("never lists another user's tickets", async () => {
      await tickets.create(alice, sample);
      await tickets.create(alice, { ...sample, title: "Printer jam" });
      await tickets.create(bob, { ...sample, title: "Bob's laptop" });
      const aliceList = await tickets.list(alice);
      const bobList = await tickets.list(bob);
      assert.equal(aliceList.length, 2);
      assert.deepEqual(bobList.map((t) => t.title), ["Bob's laptop"]);
    });

    it("refuses to update or comment on another user's ticket and leaves it unchanged", async () => {
      const t = await tickets.create(alice, sample);
      await assert.rejects(tickets.update(bob, t.id, { status: "closed", comment: "pwned" }), { code: "not_found" });
      const after = await tickets.get(alice, t.id);
      assert.equal(after.status, "open");
      assert.equal(after.comments?.length, 0);
    });
  });

  it("adds comments and closes a ticket", async () => {
    const t = await tickets.create(alice, sample);
    const updated = await tickets.update(alice, t.id, { status: "closed", comment: "Fixed after restart" });
    assert.equal(updated.status, "closed");
    assert.deepEqual(updated.comments?.map((c) => [c.author, c.body]), [["alice", "Fixed after restart"]]);
  });

  it("does not let users set IT-team statuses", async () => {
    const t = await tickets.create(alice, sample);
    await assert.rejects(tickets.update(alice, t.id, { status: "resolved" }), { code: "invalid_change" });
  });

  it("rejects an update with nothing to change", async () => {
    const t = await tickets.create(alice, sample);
    await assert.rejects(tickets.update(alice, t.id, {}), { code: "nothing_to_update" });
  });

  it("filters active tickets", async () => {
    const a = await tickets.create(alice, sample);
    await tickets.create(alice, { ...sample, title: "Second" });
    await tickets.update(alice, a.id, { status: "closed" });
    assert.deepEqual((await tickets.list(alice, { status: "active" })).map((t) => t.title), ["Second"]);
    assert.deepEqual((await tickets.list(alice, { status: "closed" })).map((t) => t.title), ["VPN drops"]);
  });

  it("records escalations", async () => {
    const t = await tickets.create(alice, { ...sample, priority: "urgent" }, { reason: "security_incident" });
    assert.equal(t.escalated, true);
    assert.equal(t.escalationReason, "security_incident");
  });

  it("rejects malformed ticket IDs with a helpful message", () => {
    assert.throws(() => parseTicketId("abc"), /Ticket IDs look like HD-1042/);
    assert.throws(() => parseTicketId("HD-1; DROP TABLE tickets"), { code: "invalid_id" });
  });
});

describe("system status", () => {
  it("returns all seeded services, or one", async () => {
    const db = createTestDb();
    assert.deepEqual((await getSystemStatus(db)).map((s) => s.service), ["email", "printers", "vpn", "wifi"]);
    const [vpn] = await getSystemStatus(db, "vpn");
    assert.equal(vpn.state, "degraded");
  });
});
