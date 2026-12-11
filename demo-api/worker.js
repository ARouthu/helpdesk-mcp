// Backend for the demo's AI chat. Paste this file into a Cloudflare Worker
// (dashboard: Workers & Pages -> Create -> Worker), and add your Anthropic API
// key as a Secret named ANTHROPIC_API_KEY. No installs needed.
//
// It only adds the key and passes the conversation to Claude. The instructions,
// model and tools are fixed here, so callers can't change them. The demo page
// runs the search and status tools itself and asks before sending any ticket.

const ALLOWED_ORIGINS = ["https://arouthu.github.io", "null"]; // "null" = the page opened as a local file
const MODEL = "claude-haiku-5-5";
// Cost limits. Each visitor message makes about 3 requests (status, search, reply),
// and one request costs well under a tenth of a cent.
const MAX_MESSAGES = 24; // longest conversation accepted (about 4 visitor messages with tool steps)
const MAX_TEXT = 800; // longest single message typed by a visitor
const MAX_BODY = 40000; // largest request accepted, in characters
const MAX_REPLY_TOKENS = 500; // longest reply Claude may write
const REQUESTS_PER_MINUTE = 15; // per visitor
const REQUESTS_PER_DAY = 150; // per visitor
const REQUESTS_PER_DAY_TOTAL = 1000; // for everyone together; the chat pauses until tomorrow after this

const SYSTEM_PROMPT = `You are the IT help desk assistant for a hypothetical company of about 400 people, chatting with an employee. The company runs on Microsoft 365 (Outlook, Teams, OneDrive, SharePoint, Office), signs in with Microsoft Entra ID single sign-on and MFA in the Authenticator app, manages Windows 11 and Mac laptops with Intune and Company Portal, and uses the GlobalConnect VPN and FollowMe badge-release printing. Use these names when they help the employee find things.

How to help:
1. If they mention email, VPN, Wi-Fi or printers, call check_system_status for that service first.
2. Call search_knowledge_base with their problem. Follow the "instructions" in its result exactly.
3. If the result is an answer, give the fix as short numbered steps from the article only. Briefly mention the other possible solutions by title. Then ask whether it worked.
4. If the result is low_confidence, ask ONE short clarifying question (for example which app or device, or what exactly happens), then search again with the clearer description. If it is still low confidence, call create_ticket. The employee will be asked to confirm before it is sent.
5. If the employee says a fix didn't work, or asks for a ticket, call create_ticket.
6. If the result says to escalate (security incident, access request, or they asked for a person), call escalate_to_human straight away. Give no troubleshooting steps for security incidents.

Rules: never invent fixes that aren't in an article. Keep replies under 120 words, plain text, numbered steps allowed, no headings or bold. Only help with IT problems; politely decline anything else.`;

const TOOLS = [
  {
    name: "check_system_status",
    description: "Check the IT status page for email, VPN, Wi-Fi or printers, to see if a problem is a known outage.",
    strict: true,
    input_schema: {
      type: "object",
      properties: { service: { type: "string", enum: ["email", "vpn", "wifi", "printers"] } },
      required: ["service"],
      additionalProperties: false,
    },
  },
  {
    name: "search_knowledge_base",
    description:
      "Search the IT knowledge base. Returns the best article with a confidence score and other possible solutions, or says to escalate. Includes instructions to follow.",
    strict: true,
    input_schema: {
      type: "object",
      properties: { question: { type: "string", description: "The employee's problem in their own words, plus any details they added." } },
      required: ["question"],
      additionalProperties: false,
    },
  },
  {
    name: "create_ticket",
    description: "Open a help desk ticket. The employee is asked to confirm before it is sent.",
    strict: true,
    input_schema: {
      type: "object",
      properties: {
        title: { type: "string", description: "Short summary, under 80 characters." },
        description: { type: "string", description: "What the employee reported and what was tried." },
        priority: { type: "string", enum: ["normal", "high"] },
      },
      required: ["title", "description", "priority"],
      additionalProperties: false,
    },
  },
  {
    name: "escalate_to_human",
    description: "Hand the problem to the IT team right away: security incidents, access requests, or when the employee asks for a person.",
    strict: true,
    input_schema: {
      type: "object",
      properties: {
        reason: { type: "string", enum: ["security_incident", "access_request", "human_requested"] },
        summary: { type: "string", description: "One or two sentences for the technician." },
      },
      required: ["reason", "summary"],
      additionalProperties: false,
    },
  },
];

// Rate limits, kept in memory. Cloudflare can run more than one copy of a Worker,
// so they're approximate. The hard cap is prepaid credits with auto-reload off.
const recent = new Map(); // visitor IP -> request times in the last day
let today = "";
let totalToday = 0;

/** Returns an error message if this request is over a limit, otherwise null. */
function overLimit(ip) {
  const now = Date.now();
  const date = new Date(now).toISOString().slice(0, 10);
  if (date !== today) {
    today = date;
    totalToday = 0;
    recent.clear();
  }
  const times = (recent.get(ip) ?? []).filter((t) => now - t < 86400000);
  if (times.filter((t) => now - t < 60000).length >= REQUESTS_PER_MINUTE) return "Too many messages. Wait a minute and try again.";
  if (times.length >= REQUESTS_PER_DAY) return "You've reached today's limit for the AI chat. Try again tomorrow.";
  if (totalToday >= REQUESTS_PER_DAY_TOTAL) return "The AI chat has reached its limit for today. Try again tomorrow.";
  times.push(now);
  recent.set(ip, times);
  totalToday++;
  return null;
}

// Accepts only a help desk conversation: text, tool calls and tool results, in turn order.
const BLOCK_TYPES = new Set(["text", "tool_use", "tool_result"]);
function validMessages(messages) {
  if (!Array.isArray(messages) || messages.length === 0 || messages.length > MAX_MESSAGES) return false;
  return messages.every((m, i) => {
    if (m?.role !== (i % 2 === 0 ? "user" : "assistant")) return false;
    if (typeof m.content === "string") return m.role === "user" && m.content.length <= MAX_TEXT;
    return Array.isArray(m.content) && m.content.length > 0 && m.content.every((b) => BLOCK_TYPES.has(b?.type));
  });
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") ?? "";
    const cors = ALLOWED_ORIGINS.includes(origin)
      ? { "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Methods": "POST", "Access-Control-Allow-Headers": "Content-Type", Vary: "Origin" }
      : {};
    const json = (body, status = 200) =>
      new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json", ...cors } });

    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (request.method !== "POST") return json({ error: "Not found" }, 404);
    if (!cors["Access-Control-Allow-Origin"]) return json({ error: "This website isn't allowed to use this chat." }, 403);
    const limit = overLimit(request.headers.get("CF-Connecting-IP") ?? "unknown");
    if (limit) return json({ error: limit }, 429);

    const text = await request.text();
    let body = null;
    try {
      if (text.length <= MAX_BODY) body = JSON.parse(text);
    } catch {}
    if (!validMessages(body?.messages)) return json({ error: "That conversation is too long or not valid. Start a new one." }, 400);

    const response = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "x-api-key": env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({
        model: MODEL,
        max_tokens: MAX_REPLY_TOKENS,
        thinking: { type: "disabled" }, // short help desk replies; also keeps the cost down
        system: SYSTEM_PROMPT,
        tools: TOOLS,
        tool_choice: { type: "auto", disable_parallel_tool_use: true }, // one tool at a time
        messages: body.messages,
      }),
    }).catch(() => null);

    if (!response?.ok) {
      console.error("Anthropic API error", response?.status, await response?.text().catch(() => ""));
      if (response?.status === 429 || response?.status === 529) return json({ error: "The AI is busy right now. Try again in a moment." }, 503);
      return json({ error: "The AI isn't available right now." }, 502);
    }
    const message = await response.json();
    return json({ content: message.content, stop_reason: message.stop_reason });
  },
};
