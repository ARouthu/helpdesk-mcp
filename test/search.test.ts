import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ARTICLES } from "../src/data/articles.js";
import { matchEscalationRule } from "../src/core/escalation.js";
import { answerQuestion } from "../src/core/kb.js";
import { Bm25Retriever } from "../src/core/retriever.js";
import { stem, tokenize } from "../src/core/text.js";

const retriever = new Bm25Retriever(ARTICLES);

describe("tokenizer", () => {
  it("drops stopwords, normalizes synonyms and stems", () => {
    assert.deepEqual(tokenize("How do I connect to the Wi-Fi?"), ["connect", "wifi"]);
    assert.deepEqual(tokenize("2FA codes"), ["mfa", "code"]);
    assert.equal(stem("printers"), stem("printer"));
    assert.equal(stem("disconnecting"), stem("disconnects"));
  });
});

describe("BM25 retriever", () => {
  it("ranks the obvious article first", () => {
    assert.equal(retriever.search("connect to the vpn")[0].article.id, "vpn-connect");
    assert.equal(retriever.search("reset my password")[0].article.id, "password-reset");
  });

  it("gives low coverage to questions with unknown words", () => {
    const [hit] = retriever.search("cafeteria lunch menu");
    assert.ok(!hit || hit.coverage < 0.4);
  });

  it("returns nothing for an empty or all-stopword query", () => {
    assert.deepEqual(retriever.search(""), []);
    assert.deepEqual(retriever.search("how do I"), []);
  });

  it("every article id is unique", () => {
    assert.equal(new Set(ARTICLES.map((a) => a.id)).size, ARTICLES.length);
  });
});

describe("escalation rules", () => {
  const cases: [string, string | null][] = [
    ["I clicked a link in a weird email", "security_incident"],
    ["my laptop was stolen from my car", "security_incident"],
    ["I think I have ransomware", "security_incident"],
    ["need access to the legal folder", "access_request"],
    ["can I get admin rights", "access_request"],
    ["can I speak to a human", "human_requested"],
    // Look-alikes that should NOT escalate:
    ["how do I report a phishing email", null],
    ["how do I connect to the vpn", null],
    ["my laptop is slow", null],
  ];
  for (const [question, expected] of cases) {
    it(`${expected ?? "no rule"}: "${question}"`, () => {
      assert.equal(matchEscalationRule(question)?.reason ?? null, expected);
    });
  }
});

describe("answerQuestion", () => {
  it("answers with a cited source when confident", () => {
    const r = answerQuestion(retriever, "How do I set up the authenticator app?");
    assert.equal(r.decision, "answer");
    if (r.decision === "answer") assert.equal(r.source.id, "mfa-setup");
  });

  it("escalates security incidents even when an article matches well", () => {
    const r = answerQuestion(retriever, "I clicked a phishing link and entered my password");
    assert.equal(r.decision, "escalate");
    if (r.decision === "escalate") assert.equal(r.reason, "security_incident");
  });

  it("escalates out-of-scope questions as low confidence", () => {
    const r = answerQuestion(retriever, "What is the cafeteria menu today?");
    assert.equal(r.decision, "escalate");
    if (r.decision === "escalate") assert.equal(r.reason, "low_confidence");
  });
});
