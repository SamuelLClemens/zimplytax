// One question per screen: progress, explain bubble, example, back and next.
import { h } from "../lib/dom.js";
import { loadGraph, getAnswers, setAnswer } from "../lib/answers.js";
import { markClean } from "../lib/dirty.js";
import { neighbour, progress, validate, parseAmount, visibleQuestions, firstUnanswered, isVisible } from "../lib/interview.js";
import { buildCalendar } from "../lib/calendar.js";
import { buildAccounts } from "../lib/accounts.js";
import { guide, setMood, raise } from "../lib/ui.js";
import { t } from "../lib/i18n.js";

const YEAR = 2026;

function explainBlock(q, mascot) {
  const panel = h("div", { class: "bubble explain", id: "explain-panel", hidden: true },
    h("p", {}, q.explain), q.example ? h("p", { class: "example" }, t("interview.example", { text: q.example })) : null);
  const btn = h("button", { type: "button", class: "link-btn explain-btn", "aria-expanded": "false", "aria-controls": "explain-panel",
    onclick: () => {
      const open = panel.hidden;
      panel.hidden = !open;
      btn.setAttribute("aria-expanded", String(open));
      setMood(mascot, open ? "think" : "happy");
    } }, h("span", { class: "explain-mark", "aria-hidden": "true" }, "?"), t("interview.explain"));
  return h("div", { class: "explain-wrap" }, btn, panel);
}

function choiceOptions(q, current) {
  const opts = q.type === "yesno" ? [{ value: "yes", label: t("interview.yes") }, { value: "no", label: t("interview.no") }] : q.options;
  const cur = q.type === "yesno" ? (current === true ? "yes" : current === false ? "no" : undefined) : current;
  return h("fieldset", { class: "choices", "aria-labelledby": "q-title", "aria-describedby": "answer-error" }, opts.map((o, i) =>
    h("label", { class: "choice" },
      h("input", { type: "radio", name: "answer", value: o.value, checked: cur === o.value, "data-first": i === 0 ? "1" : null }),
      h("span", {}, o.label))));
}

// Builds the input for a question and returns { el, read }: read() gives the value to store or throws via validate.
function buildInput(q, current) {
  if (q.type === "date") {
    const input = h("input", { class: "text-in", id: "answer", name: "answer", type: "date", autocomplete: "off",
      min: (YEAR - 1) + "-01-02", max: YEAR + "-12-31", value: typeof current === "string" ? current : "", "aria-describedby": "answer-error" });
    const el = h("label", { class: "field", for: "answer" }, t("interview.firstDay"), input);
    return { el, read: () => input.value, store: (raw) => String(raw).trim() };
  }
  if (q.optional && current === undefined && q.default !== undefined) current = q.default;
  if (q.type === "choice" || q.type === "yesno") {
    const el = choiceOptions(q, current);
    return { el, read: () => { const c = el.querySelector("input:checked"); return c ? c.value : undefined; },
      store: (raw) => (q.type === "yesno" ? raw === "yes" : raw) };
  }
  if (q.type === "money" || q.type === "count") {
    const input = h("input", { class: "text-in", id: "answer", name: "answer", type: "text",
      inputmode: q.type === "money" ? "decimal" : "numeric", autocomplete: "off",
      value: current === undefined ? "" : String(current), "aria-describedby": "answer-error" });
    const box = q.type === "money" ? h("span", { class: "money-box" }, h("span", { class: "money-sign", "aria-hidden": "true" }, "$"), input) : input;
    if (q.type === "money") input.addEventListener("blur", () => {
      const n = parseAmount(input.value);
      if (n !== null) input.value = n.toLocaleString("en-US", { maximumFractionDigits: 2 });
    });
    const el = h("label", { class: "field", for: "answer" }, q.type === "money" ? t("interview.money") : t("interview.number"), box);
    return { el, read: () => input.value, store: (raw) => (q.type === "money" ? parseAmount(raw) : Number(String(raw).trim())) };
  }
  if (q.type === "calendar") {
    const selected = new Set(Array.isArray(current) ? current : []);
    return { el: buildCalendar(YEAR, selected, () => {}), read: () => [...selected].sort(), store: (raw) => raw };
  }
  if (q.type === "accounts") {
    const rows = (Array.isArray(current) ? current : []).map((a) => ({ ...a }));
    const ui = buildAccounts(rows);
    return { el: ui.el, read: () => ui.read(), store: (raw) => raw };
  }
  return { el: h("p", { class: "lead" }, q.body || ""), read: () => true, store: () => true };
}

export async function interview(params) {
  const graph = await loadGraph();
  const answers = getAnswers();
  const editing = params.query.get("edit") === "1";
  let q = graph.questions.find((x) => x.id === params.id);
  if (!q || !isVisible(q, answers)) {
    q = firstUnanswered(graph, answers) || visibleQuestions(graph, answers)[0];
  }
  const { index, total } = progress(graph, answers, q.id);
  const prev = neighbour(graph, answers, q.id, -1);
  const field = buildInput(q, answers[q.id]);
  const error = h("p", { class: "field-error", id: "answer-error", role: "alert" });

  const goNext = () => {
    const next = editing ? firstUnanswered(graph, answers) : neighbour(graph, answers, q.id, 1);
    if (!next && !editing) raise("finished");
    location.hash = next ? "#/interview/" + next.id + (editing ? "?edit=1" : "") : "#/review";
  };
  const form = h("form", { class: "question", novalidate: true, onsubmit: (e) => {
    e.preventDefault();
    if (q.type !== "info") {
      const raw = field.read();
      const msg = validate(q, raw, getAnswers(), new Date().toISOString().slice(0, 10));
      if (msg) {
        error.textContent = msg;
        const first = field.el.querySelector("input,button");
        if (first) { if (first.type === "text" || first.type === "date") first.setAttribute("aria-invalid", "true"); first.focus(); }
        return;
      }
      setAnswer(q.id, field.store(raw));
    }
    markClean();
    goNext();
  } },
    field.el, error,
    h("div", { class: "nav" },
      h("button", { type: "submit", class: "btn" }, t("interview.next")),
      editing ? h("a", { class: "link", href: "#/review" }, t("interview.cancel"))
        : prev ? h("a", { class: "link", href: "#/interview/" + prev.id }, t("interview.back"))
        : h("a", { class: "link", href: "#/" }, t("interview.backStart"))));

  const photo = q.id === "wages"
    ? h("p", { class: "photo-help" }, h("a", { class: "btn small ghost", href: "#/w2?new=1" }, t("interview.photo"))) : null;
  const mascot = guide("happy", 56, "small");
  return h("section", { class: "interview" },
    h("div", { class: "progress-row" },
      mascot,
      h("progress", { max: String(total), value: String(index), "aria-label": t("interview.progress"), "aria-valuetext": t("interview.progressText", { index, total }) }),
      h("span", {}, t("interview.progressText", { index, total }))),
    h("h1", { tabindex: "-1", id: "q-title" }, q.title),
    explainBlock(q, mascot),
    photo,
    form);
}
