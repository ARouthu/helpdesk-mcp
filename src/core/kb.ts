import { matchEscalationRule, type EscalationReason } from "./escalation.js";
import type { Retriever, SearchHit } from "./retriever.js";

/**
 * Minimum coverage for the top article before we trust it. Below this, the
 * question escalates as low_confidence instead of being answered.
 */
export const CONFIDENCE_THRESHOLD = 0.4;

export type KbDecision =
  | {
      decision: "answer";
      confidence: number;
      source: { id: string; title: string };
      answer: string;
      related: { id: string; title: string; confidence: number }[];
    }
  | {
      decision: "escalate";
      reason: EscalationReason;
      detail: string;
      confidence: number;
      /** Best guess, shown to the agent as context even when escalating. */
      closest: { id: string; title: string; confidence: number }[];
    };

const round = (n: number) => Math.round(n * 100) / 100;
const brief = (h: SearchHit) => ({ id: h.article.id, title: h.article.title, confidence: round(h.coverage) });

/**
 * The core help desk decision: rules first, then retrieval, then a
 * confidence check.
 */
export function answerQuestion(retriever: Retriever, question: string, threshold = CONFIDENCE_THRESHOLD): KbDecision {
  const hits = retriever.search(question, 3);
  const top = hits[0];
  const confidence = top ? round(top.coverage) : 0;

  const rule = matchEscalationRule(question);
  if (rule) {
    return { decision: "escalate", reason: rule.reason, detail: rule.label, confidence, closest: hits.map(brief) };
  }
  if (!top || top.coverage < threshold) {
    return {
      decision: "escalate",
      reason: "low_confidence",
      detail: top
        ? `Best match "${top.article.title}" covers only ${Math.round(top.coverage * 100)}% of the question.`
        : "No article matched the question.",
      confidence,
      closest: hits.map(brief),
    };
  }
  return {
    decision: "answer",
    confidence,
    source: { id: top.article.id, title: top.article.title },
    answer: top.article.body,
    related: hits.slice(1).map(brief),
  };
}
