// The demo page. With the AI backend (demo/ai.js -> demo-api/worker.js), Claude runs the
// conversation and calls the help desk's tools; each tool call is shown with its results.
// Without it, the page runs the same search code locally (demo/helpdesk.js).

const { ARTICLES, SYSTEM_STATUS, CONFIDENCE_THRESHOLD, answerQuestion, retriever } = window.Helpdesk;
const articleById = Object.fromEntries(ARTICLES.map((a) => [a.id, a]));

// Which status-page service a question is about (local mode only; with AI, Claude decides).
const SERVICE_WORDS = {
  vpn: /\b(vpn|globalconnect)\b/,
  email: /\b(e-?mail|emails|outlook|inbox)\b/,
  wifi: /\b(wi-?fi|wireless|internet)\b/,
  printers: /\b(print|printer|printers|printing)\b/,
};

const REASONS = {
  security_incident: { label: "Security incident", title: "Sent to the IT security team", priority: "urgent", advice: "Don't use the affected account or device until they contact you." },
  access_request: { label: "Access request", title: "Sent for approval", priority: "high" },
  human_requested: { label: "Asked for a person", title: "Sent to a person", priority: "high" },
};

const RESPONSE_TIME = {
  urgent: "A technician will contact you within 15 minutes.",
  high: "The IT team will follow up within one business day.",
  normal: "The IT team will follow up within two business days.",
};

const form = document.getElementById("ask");
const problem = document.getElementById("problem");
const sendButton = document.getElementById("send");
const newChat = document.getElementById("new-chat");
const thread = document.getElementById("thread");

let messages = []; // the conversation sent to the AI backend
let aiAvailable = true; // turns false if the backend can't be reached
let busy = false;

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const text = problem.value.trim();
  if (text) send(text);
});

// Enter sends; Shift+Enter adds a new line.
problem.addEventListener("keydown", (event) => {
  if (event.key === "Enter" && !event.shiftKey) {
    event.preventDefault();
    form.requestSubmit();
  }
});

for (const button of document.querySelectorAll(".chips button")) {
  button.addEventListener("click", () => {
    startOver();
    send(button.textContent);
  });
}

newChat.addEventListener("click", () => {
  startOver();
  problem.focus();
});

function startOver() {
  messages = [];
  thread.replaceChildren();
  newChat.hidden = true;
}

async function send(text) {
  if (busy) return;
  problem.value = "";
  newChat.hidden = false;
  add(bubble("user", text));

  if (!aiAvailable) return showLocal(text);
  messages.push({ role: "user", content: text });
  await askAi(text);
}

/** Sends the conversation to Claude and shows what comes back. */
async function askAi(lastQuestion) {
  setBusy(true);
  const typing = add(h("div", { class: "typing" }, "Assistant is working…"));
  try {
    const reply = await window.HelpdeskAI.chat(messages);
    typing.remove();
    messages = reply.messages;
    for (const event of reply.events) {
      if (event.type === "text") add(bubble("assistant", event.text));
      else add(toolStep(event));
    }
    if (reply.pending) handlePageTool(reply.pending);
  } catch (error) {
    typing.remove();
    const offline = error instanceof window.HelpdeskAI.OfflineError;
    if (offline) aiAvailable = false; // no backend: stay in local mode from now on
    if (lastQuestion) {
      // Show the help desk's own search results instead, so the visitor still gets an answer.
      messages.pop();
      add(h("p", { class: "note" }, offline ? "AI chat is offline, so here are the help desk's search results." : `${error.message} Here are the help desk's search results.`));
      showLocal(lastQuestion);
    } else {
      add(h("p", { class: "note error" }, error.message));
    }
  } finally {
    setBusy(false);
  }
}

/** Claude asked for a ticket tool. Tickets live in this browser, so the page runs these. */
function handlePageTool(call) {
  const finish = (result) => {
    messages.push({ role: "user", content: [{ type: "tool_result", tool_use_id: call.id, content: JSON.stringify(result) }] });
    askAi();
  };

  if (call.name === "escalate_to_human") {
    const reason = REASONS[call.input.reason] ?? REASONS.human_requested;
    const ticket = createTicket(call.input.summary, reason.priority, call.input.reason);
    add(escalationCard(reason, ticket, call.input.summary));
    return finish({ ticket: { id: ticket.id, priority: ticket.priority }, responseTime: RESPONSE_TIME[ticket.priority] });
  }

  // create_ticket: only the visitor's click sends it.
  const card = h("article", { class: "card ask-ticket" },
    h("div", { class: "card-head" }, h("span", { class: "label" }, "Ticket"), h("span", { class: "priority" }, `${capitalize(call.input.priority)} priority`)),
    h("h2", {}, "Send this ticket to the IT team?"),
    h("p", { class: "ticket-preview" }, h("strong", {}, call.input.title), h("br"), call.input.description),
  );
  const actions = h("div", { class: "card-actions" },
    button("Yes, send it", "primary", () => {
      const ticket = createTicket(call.input.title, call.input.priority, "requested");
      actions.replaceWith(ticketConfirmation(ticket));
      finish({ sent: true, ticket: { id: ticket.id, priority: ticket.priority }, responseTime: RESPONSE_TIME[ticket.priority] });
    }),
    button("No, don't send", "secondary", () => {
      actions.replaceWith(h("p", { class: "muted" }, "Not sent."));
      finish({ sent: false, note: "The employee chose not to send the ticket." });
    }),
  );
  card.append(actions);
  add(card);
}

/** One tool call Claude made, with its result shown as cards. */
function toolStep(event) {
  const step = h("div", { class: "tool-step" },
    h("div", { class: "tool-name" }, "Tool call · ", h("code", {}, event.name), h("span", {}, ` ${describeInput(event.input)}`)),
  );
  if (event.name === "check_system_status") {
    step.append(...(event.result.services ?? []).map(statusCard));
  } else if (event.name === "search_knowledge_base" && event.result.decision) {
    const d = event.result;
    if (d.decision === "answer") step.append(answerCard(d));
    else if (d.reason === "low_confidence") step.append(noMatchCard(d, true));
    else step.append(flaggedCard(d));
    step.append(...otherArticles(d));
  }
  return step;
}

function describeInput(input) {
  const value = input.question ?? input.service ?? "";
  return value ? `“${value}”` : "";
}

// ---- Local mode: the same search, without AI ----

function showLocal(question) {
  const d = answerQuestion(retriever, question);
  const lower = question.toLowerCase();
  for (const s of SYSTEM_STATUS.filter((s) => SERVICE_WORDS[s.service]?.test(lower))) add(statusCard(s));

  if (d.decision === "answer") {
    const card = answerCard(d);
    const footer = h("div", { class: "card-actions" },
      h("span", {}, "Didn't fix it?"),
      button("Open a ticket", "secondary", () => footer.replaceWith(ticketConfirmation(createTicket(question, "normal", "not_fixed")))),
    );
    card.append(footer);
    add(card);
  } else if (d.reason === "low_confidence") {
    const card = noMatchCard(d, false);
    const actions = h("div", { class: "card-actions" },
      button("Yes, send a ticket", "primary", () => actions.replaceWith(ticketConfirmation(createTicket(question, "high", "low_confidence")))),
      button("No thanks", "secondary", () => actions.replaceWith(h("p", { class: "muted" }, "No ticket sent. Try describing the problem another way, for example with the app or device name."))),
    );
    card.append(actions);
    add(card);
  } else {
    const reason = REASONS[d.reason];
    add(escalationCard(reason, createTicket(question, reason.priority, d.reason), null, d));
  }
  for (const el of otherArticles(d)) add(el);
}

// ---- Cards ----

function statusCard(s) {
  const ok = s.state === "operational";
  return h("div", { class: `status ${ok ? "ok" : "warn"}` },
    h("span", { class: "dot" }),
    h("div", {},
      h("strong", {}, ok ? `${s.name}: no known issues` : `Known issue: ${s.name}`),
      ok ? null : h("span", {}, ` (${s.state.replace("_", " ")}). ${s.message}`),
    ),
  );
}

function answerCard(d) {
  return h("article", { class: "card answer" },
    h("div", { class: "card-head" }, h("span", { class: "label" }, "Most likely solution"), meter(d.confidence)),
    h("h2", {}, d.source.title),
    steps(articleById[d.source.id].body),
    why(`No safety rule matched. This article covers ${pct(d.confidence)} of the question (needs ${pct(CONFIDENCE_THRESHOLD)}).`),
  );
}

function noMatchCard(d, withAi) {
  return h("article", { class: "card ask-ticket" },
    h("div", { class: "card-head" }, h("span", { class: "label" }, "No confident match"), meter(d.confidence)),
    h("h2", {}, withAi ? "Not sure yet" : "Send this to the IT team?"),
    h("p", {}, withAi
      ? "None of the help articles is a confident match, so the assistant asks for more detail instead of guessing."
      : "None of the help articles is a confident match for your problem, so rather than guess, a technician can look at it."),
    why(d.confidence > 0
      ? `The best article covers only ${pct(d.confidence)} of the question (needs ${pct(CONFIDENCE_THRESHOLD)}).`
      : "No help article matched the question."),
  );
}

/** A search result the safety rules sent to a person (AI mode; the ticket follows). */
function flaggedCard(d) {
  const reason = REASONS[d.reason];
  return h("article", { class: `card escalate ${reason.priority === "urgent" ? "urgent" : ""}` },
    h("div", { class: "card-head" }, h("span", { class: "label" }, reason.label), h("span", { class: "priority" }, "Needs a person")),
    h("h2", {}, "Flagged by the safety rules"),
    why(capitalize(d.detail).replace(/\.?$/, ".")),
  );
}

function escalationCard(reason, ticket, summary, d) {
  return h("article", { class: `card escalate ${ticket.priority === "urgent" ? "urgent" : ""}` },
    h("div", { class: "card-head" }, h("span", { class: "label" }, reason.label), h("span", { class: "priority" }, `${capitalize(ticket.priority)} priority`)),
    h("h2", {}, reason.title),
    summary ? h("p", {}, summary) : null,
    ticketConfirmation(ticket),
    reason.advice ? h("p", { class: "advice" }, reason.advice) : null,
    d ? why(capitalize(d.detail).replace(/\.?$/, ".")) : null,
  );
}

/** The other articles the search found, highest confidence first, each with its own steps. */
function otherArticles(d) {
  const list = (d.decision === "answer" ? d.related : d.closest)
    .filter((a) => a.confidence > 0)
    .sort((a, b) => b.confidence - a.confidence);
  if (!list.length) return [];
  return [
    h("section", { class: "others" },
      h("h3", {}, d.decision === "answer" ? "Other possible solutions" : "Closest articles"),
      ...list.map((a) =>
        h("details", {},
          h("summary", {}, h("span", {}, a.title), meter(a.confidence)),
          steps(articleById[a.id].body),
        ),
      ),
    ),
  ];
}

function ticketConfirmation(ticket) {
  return h("div", { class: "ticket-confirm" },
    h("span", { class: "check", "aria-hidden": "true" }, "✓"),
    h("div", {},
      h("strong", {}, `Ticket ${ticket.id} sent`),
      h("span", {}, ` · ${capitalize(ticket.priority)} priority. ${RESPONSE_TIME[ticket.priority]}`),
    ),
  );
}

function bubble(who, text) {
  if (who === "user") return h("div", { class: "bubble user" }, text);
  return h("div", { class: "bubble assistant" }, h("span", { class: "avatar", "aria-hidden": "true" }, "AI"), h("p", {}, text));
}

// ---- Tickets (saved in this browser only) ----

const STORAGE_KEY = "helpdesk-demo-tickets";
let tickets = loadTickets();
renderTickets();

function loadTickets() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) ?? [];
  } catch {
    return [];
  }
}

function createTicket(title, priority, reason) {
  const lastNumber = tickets.reduce((max, t) => Math.max(max, Number(t.id.slice(3))), 1041);
  const ticket = {
    id: `HD-${lastNumber + 1}`,
    title: title.length > 80 ? `${title.slice(0, 77)}…` : title,
    priority,
    reason,
    createdAt: new Date().toISOString(),
  };
  tickets = [ticket, ...tickets];
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tickets));
  } catch {
    // Storage blocked (private window): the ticket still shows until the page closes.
  }
  renderTickets();
  return ticket;
}

function renderTickets() {
  document.getElementById("tickets").hidden = tickets.length === 0;
  document.getElementById("ticket-list").replaceChildren(
    ...tickets.map((t) =>
      h("li", {},
        h("span", { class: "ticket-id" }, t.id),
        h("span", { class: "ticket-title" }, t.title),
        h("span", { class: `pill ${t.priority}` }, capitalize(t.priority)),
        h("span", { class: "ticket-time" }, new Date(t.createdAt).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })),
      ),
    ),
  );
}

// ---- Small helpers ----

function add(el) {
  thread.append(el);
  el.scrollIntoView({ behavior: "smooth", block: "nearest" });
  return el;
}

function setBusy(value) {
  busy = value;
  sendButton.disabled = value;
  for (const b of document.querySelectorAll(".chips button")) b.disabled = value;
}

/** Turns an article body into paragraphs and a numbered list. */
function steps(body) {
  const wrap = h("div", { class: "steps" });
  let list = null;
  for (const line of body.split("\n")) {
    const item = line.match(/^\d+\.\s+(.*)$/);
    if (item) {
      list ??= wrap.appendChild(h("ol"));
      list.append(h("li", {}, item[1]));
    } else if (line.trim()) {
      list = null;
      wrap.append(h("p", {}, line));
    }
  }
  return wrap;
}

function why(text) {
  return h("p", { class: "why" }, h("strong", {}, "Why: "), text);
}

function meter(confidence) {
  const bar = h("span", { class: "bar" });
  bar.style.setProperty("--value", pct(confidence));
  return h("span", { class: "meter", title: "How much of the question this article covers" }, bar, `${pct(confidence)} confidence`);
}

function button(label, kind, onClick) {
  const el = h("button", { type: "button", class: `btn ${kind}` }, label);
  el.addEventListener("click", onClick);
  return el;
}

const pct = (n) => `${Math.round(n * 100)}%`;
const capitalize = (s) => s.charAt(0).toUpperCase() + s.slice(1);

/** Creates an element. Text children are added as text, never as HTML. */
function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
  for (const child of children) if (child != null) el.append(child);
  return el;
}
