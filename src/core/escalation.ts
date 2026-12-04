/**
 * Rules that decide when a question must go to a person instead of the
 * knowledge base. Rules run before search: no article should talk someone
 * through a security incident or grant access on its own.
 */

export type EscalationReason = "security_incident" | "access_request" | "human_requested" | "low_confidence";

interface Rule {
  reason: Exclude<EscalationReason, "low_confidence">;
  label: string;
  pattern: RegExp;
}

const RULES: Rule[] = [
  // Security incidents: something already happened, as opposed to "how do I report phishing?"
  { reason: "security_incident", label: "clicked or opened something suspicious", pattern: /\b(clicked|opened|downloaded|ran)\b.{0,40}\b(link|attachment|file|email|macro)\b/ },
  { reason: "security_incident", label: "entered credentials somewhere", pattern: /\b(entered|typed|gave|shared)\b.{0,30}\b(password|credentials|login|mfa code|code)\b/ },
  { reason: "security_incident", label: "account or device compromise", pattern: /\b(hacked|compromised|breach(ed)?|malware|ransomware|virus|keylogger|trojan|spyware)\b/ },
  { reason: "security_incident", label: "lost or stolen device", pattern: /\b(lost|stolen|stole|missing|left)\b.{0,40}\b(laptop|computer|phone|device|badge|tablet|macbook)\b|\b(laptop|computer|phone|device|badge|tablet|macbook)\b.{0,30}\b(was|is|got|been) (lost|stolen|missing)\b/ },
  { reason: "security_incident", label: "suspicious sign-in activity", pattern: /\b(someone|somebody|stranger)\b.{0,40}\b(logged|logging|signed|signing|accessed|using)\b|\b(suspicious|unknown|unrecognized|unfamiliar)\b.{0,20}\b(sign-?in|login|log-?in|activity|mfa|prompt)s?\b|\bmfa (prompts?|requests?) (i|that i) (didn'?t|did not)\b/ },
  { reason: "security_incident", label: "MFA prompts the user did not trigger", pattern: /\b(didn'?t|did not|never)\b.{0,20}\b(request|trigger|start|initiate)\b.{0,20}\b(mfa|prompt|code|approval)\b|\b(getting|receiving|keep getting)\b.{0,20}\b(mfa|approval) (prompts?|requests?|notifications?)\b/ },

  // Access requests: granting access needs an approver, not instructions.
  { reason: "access_request", label: "request for access or permissions", pattern: /\b(need|request|want|give me|grant( me)?|get)\b.{0,15}\b(access|permissions?)\b(?!.{0,15}\b(vpn|wifi|wi-fi|email)\b)/ },
  { reason: "access_request", label: "admin rights", pattern: /\b(admin|administrator|root|elevated|local admin)\b.{0,15}\b(rights|access|privileges?|permissions?|account)\b/ },
  { reason: "access_request", label: "add me to a group or resource", pattern: /\badd (me|my account|us)\b.{0,30}\b(to|into)\b.{0,30}\b(group|team|channel|mailbox|distribution list|repo|repository|folder|drive|site|project|list)\b/ },
  { reason: "access_request", label: "software not in Company Portal", pattern: /\b(install|need|get)\b.{0,30}\b(not in|isn'?t in|missing from) company portal\b/ },

  // People who ask for a person get one.
  { reason: "human_requested", label: "asked for a person", pattern: /\b(talk|speak|chat)\b.{0,10}\b(to|with)\b.{0,10}\b(a |an )?(human|person|agent|technician|someone|somebody|real person)\b/ },
];

export interface RuleMatch {
  reason: Exclude<EscalationReason, "low_confidence">;
  label: string;
}

/** Returns the first rule that matches, in priority order (security first), or null. */
export function matchEscalationRule(question: string): RuleMatch | null {
  const text = question.toLowerCase().replace(/[’]/g, "'");
  for (const rule of RULES) {
    if (rule.pattern.test(text)) return { reason: rule.reason, label: rule.label };
  }
  return null;
}
