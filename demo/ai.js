// Talks to the demo's AI backend (demo-api/worker.js), which holds the API key.
// Visitors never need a key. Claude decides which tool to call; this file runs
// the search and status tools here in the page, using the help desk's own code
// (demo/helpdesk.js), and hands the ticket tools to app.js so the visitor decides.

// After deploying demo-api/worker.js to Cloudflare, put its URL here. Opened as a
// local file, the page uses the local backend from `node demo-api/local.mjs` instead.
const DEPLOYED_API_URL = "https://helpdesk-demo-api.YOUR-SUBDOMAIN.workers.dev";
const API_URL = location.protocol === "file:" ? "http://localhost:8787" : DEPLOYED_API_URL;

const MAX_TOOL_STEPS = 4; // tool calls Claude may make before it has to answer
const PAGE_TOOLS = new Set(["create_ticket", "escalate_to_human"]); // need the visitor (app.js)

class OfflineError extends Error {}

/** One request to the backend: the conversation in, Claude's next message out. */
async function ask(messages) {
  if (API_URL.includes("YOUR-SUBDOMAIN")) throw new OfflineError("The AI backend isn't set up yet.");
  let response;
  try {
    response = await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages }),
    });
  } catch {
    throw new OfflineError("Couldn't reach the AI backend.");
  }
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error ?? `The AI backend returned an error (${response.status}).`);
  return data;
}

/** The tools that run here. Same logic as the MCP server's tools. */
function runTool(name, input) {
  const { SYSTEM_STATUS, answerQuestion, retriever } = window.Helpdesk;
  if (name === "check_system_status") {
    const services = SYSTEM_STATUS.filter((s) => s.service === input.service);
    return { services, knownIssue: services.some((s) => s.state !== "operational") };
  }
  if (name === "search_knowledge_base") {
    const result = answerQuestion(retriever, String(input.question).slice(0, 500));
    const instructions =
      result.decision === "answer"
        ? `Answer using only this article: "${result.source.title}".`
        : result.reason === "low_confidence"
          ? "No confident answer. Ask one clarifying question and search again; if still low, call create_ticket."
          : `Do not troubleshoot. Call escalate_to_human with reason "${result.reason}".`;
    return { ...result, instructions };
  }
  return { error: `Unknown tool: ${name}` };
}

/**
 * Runs Claude until it answers or needs the visitor.
 * Returns { messages, events, pending }: the updated conversation, what to show
 * (text and tool steps), and a ticket tool call for app.js to handle, if any.
 */
async function chat(messages) {
  messages = [...messages];
  const events = [];

  for (let step = 0; step <= MAX_TOOL_STEPS; step++) {
    const reply = await ask(messages);
    messages.push({ role: "assistant", content: reply.content });

    for (const block of reply.content) {
      if (block.type === "text" && block.text.trim()) events.push({ type: "text", text: block.text.trim() });
    }
    if (reply.stop_reason === "refusal") {
      events.push({ type: "text", text: "Sorry, I can't help with that one." });
      break;
    }
    if (reply.stop_reason !== "tool_use") break;

    const call = reply.content.find((b) => b.type === "tool_use");
    if (!call) break;
    if (PAGE_TOOLS.has(call.name)) return { messages, events, pending: { id: call.id, name: call.name, input: call.input } };

    const result = runTool(call.name, call.input);
    events.push({ type: "tool", name: call.name, input: call.input, result });
    messages.push({
      role: "user",
      content: [{ type: "tool_result", tool_use_id: call.id, content: JSON.stringify(result), is_error: Boolean(result.error) }],
    });
  }
  return { messages, events, pending: null };
}

window.HelpdeskAI = { chat, OfflineError };
