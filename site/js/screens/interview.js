// One question per screen: progress, explain bubble, example, back and next.
import { h } from "../lib/dom.js";
import { loadGraph, getAnswers, setAnswer } from "../lib/answers.js";
import { markClean, markDirty } from "../lib/dirty.js";
import { neighbour, progress, validate, parseAmount, visibleQuestions, isVisible, pageOf, isAnswered, describeAnswer } from "../lib/interview.js";
import { buildCalendar } from "../lib/calendar.js";
import { buildAccounts } from "../lib/accounts.js";
import { guide, setMood, raise, announce } from "../lib/ui.js";
import { trail, praise } from "../lib/trail.js";
import { t } from "../lib/i18n.js";

const YEAR = 2026;

function explainBlock(q, onToggle, sfx = "") {
  const panel = h("div", { class: "bubble explain", id: "explain-panel" + sfx, hidden: true },
    h("p", {}, q.explain), q.example ? h("p", { class: "example" }, t("interview.example", { text: q.example })) : null);
  const btn = h("button", { type: "button", class: "link-btn explain-btn", "aria-expanded": "false", "aria-controls": "explain-panel" + sfx,
    onclick: () => {
      const open = panel.hidden;
      panel.hidden = !open;
      btn.setAttribute("aria-expanded", String(open));
      onToggle(open);
    } }, h("span", { class: "explain-mark", "aria-hidden": "true" }, "?"), t("interview.explain"));
  return h("div", { class: "explain-wrap" }, btn, panel);
}

// "W-2" must not break at its hyphen at the end of a line.
const keepWhole = (text) => text.split("W-2").flatMap((part, i) => (i ? [h("span", { class: "keep" }, "W-2"), part] : [part]));

// A picked answer settles once. Only after a tap or a key, never when the page is drawn with an old answer.
function settle(card) {
  card.classList.remove("settle");
  void card.offsetWidth;      // restarts the animation when the same answer is picked again
  card.classList.add("settle");
}

function choiceOptions(q, current, sfx = "") {
  const opts = q.type === "yesno" ? [{ value: "yes", label: t("interview.yes") }, { value: "no", label: t("interview.no") }] : q.options;
  const cur = q.type === "yesno" ? (current === true ? "yes" : current === false ? "no" : undefined) : current;
  const many = q.type === "checks";
  const on = (v) => (many ? Array.isArray(cur) && cur.includes(v) : cur === v);
  return h("fieldset", { class: "choices", "aria-labelledby": "q-title" + sfx, "aria-describedby": "answer-error" + sfx }, opts.map((o, i) =>
    h("label", { class: "choice" },
      h("input", { type: many ? "checkbox" : "radio", name: "answer" + sfx, value: o.value, checked: on(o.value), "data-first": i === 0 ? "1" : null,
        onchange: (e) => settle(e.target.closest(".choice")) }),
      h("span", {}, o.label))));
}

// Builds the input for a question and returns { el, read }: read() gives the value to store or throws via validate.
// sfx is "" for the question the page is named after and "-<id>" for the other members of a shared page, so the
// first field keeps the ids "answer" and "answer-error".
function buildInput(q, current, sfx = "", shared = false) {
  const desc = (id) => id + (shared ? " q-title" + sfx : "");   // on a shared page the question title also describes its field
  if (q.type === "date") {
    const input = h("input", { class: "text-in", id: "answer" + sfx, name: "answer" + sfx, type: "date", autocomplete: "off",
      min: (YEAR - 1) + "-01-02", max: YEAR + "-12-31", value: typeof current === "string" ? current : "", "aria-describedby": desc("answer-error" + sfx) });
    const el = h("label", { class: "field", for: "answer" + sfx }, t("interview.firstDay"), input);
    return { el, read: () => input.value, store: (raw) => String(raw).trim() };
  }
  if (q.optional && current === undefined && q.default !== undefined) current = q.default;
  if (current === undefined && q.prefill !== undefined) current = q.prefill;   // the usual answer, shown filled in (0 or no)
  if (q.type === "choice" || q.type === "yesno") {
    const el = choiceOptions(q, current, sfx);
    return { el, read: () => { const c = el.querySelector("input:checked"); return c ? c.value : undefined; },
      store: (raw) => (q.type === "yesno" ? raw === "yes" : raw) };
  }
  if (q.type === "checks") {
    const el = choiceOptions(q, current, sfx);
    return { el, read: () => [...el.querySelectorAll("input:checked")].map((x) => x.value), store: (raw) => raw };
  }
  if (q.type === "money" || q.type === "count") {
    const input = h("input", { class: "text-in", id: "answer" + sfx, name: "answer" + sfx, type: "text",
      inputmode: q.type === "money" ? "decimal" : "numeric", autocomplete: "off", spellcheck: "false",
      value: current === undefined ? "" : String(current), "aria-describedby": desc("answer-error" + sfx) });
    const box = q.type === "money" ? h("span", { class: "money-box" }, h("span", { class: "money-sign", "aria-hidden": "true" }, "$"), input) : input;
    if (q.type === "money") input.addEventListener("blur", () => {
      const n = parseAmount(input.value);
      if (n !== null) input.value = n.toLocaleString("en-US", { maximumFractionDigits: 2 });
    });
    const el = h("label", { class: "field", for: "answer" + sfx }, q.type === "money" ? t("interview.money") : t("interview.number"), box);
    return { el, read: () => input.value, store: (raw) => (q.type === "money" ? parseAmount(raw) : Number(String(raw).trim())) };
  }
  if (q.type === "calendar") {
    const selected = new Set(Array.isArray(current) ? current : []);
    return { el: buildCalendar(YEAR, selected, markDirty), read: () => [...selected].sort(), store: (raw) => raw };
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
  // "&from=bring": the change was opened on the page of papers, so it ends there and not on the check screen.
  const toPage = editing && params.query.get("from") === "bring";
  const home = toPage ? "#/bring" : "#/review";
  // Every open question, the lists that no figure needs included.
  const nextOpen = () => visibleQuestions(graph, answers).find((x) => !isAnswered(x, answers));
  let q = graph.questions.find((x) => x.id === params.id);
  if (!q || !isVisible(q, answers)) {
    q = nextOpen() || visibleQuestions(graph, answers)[0];
  }
  const page = pageOf(graph, answers, q.id);
  const members = page.members;
  q = members[0];                      // a shared page is named after its first member
  const shared = members.length > 1;
  const where = progress(graph, answers, q.id);
  const prev = neighbour(graph, answers, q.id, -1);
  // one entry per question on this page: its input, its error line and its title
  const rows = members.map((m, i) => {
    const sfx = i === 0 ? "" : "-" + m.id;
    const field = buildInput(m, answers[m.id], sfx, members.length > 1);
    const error = h("p", { class: "field-error", id: "answer-error" + sfx, role: "alert" });
    if (m.type === "checks") field.el.addEventListener("change", () => { error.textContent = ""; });   // a tick answers "tick at least one box"
    return { m, sfx, field, error };
  });
  // What the guide says: praise for a finished part, and a hand on the pages that are hard to understand.
  const hard = members.some((m) => m.hard);
  const rest = hard ? "calm" : "happy";
  const mascot = guide(rest, 56, "small");
  const praised = editing ? "" : praise(graph, answers, where.index);
  const help = hard ? h("span", {}, t("joy.hard")) : null;
  const says = praised || hard ? h("p", { class: "says" }, praised ? h("b", {}, praised + " ") : null, help) : null;
  if (praised) announce(praised);
  const onToggle = (open) => {
    setMood(mascot, open ? "think" : rest);
    if (help) help.textContent = t(open ? "joy.hardOpen" : "joy.hard");
  };

  const goNext = () => {
    const next = editing ? nextOpen() : neighbour(graph, answers, q.id, 1);
    if (!next && !editing) raise("finished");
    location.hash = next ? "#/interview/" + next.id + (editing ? "?edit=1" + (toPage ? "&from=bring" : "") : "") : home;
  };
  const asShown = rows.map((r) => JSON.stringify(r.field.read()));   // what each field held when the page was drawn
  // Stores what is on the page. Returns false, with the errors shown, when something is not valid.
  // onlyTyped: leave out a usual answer the person has not touched, and a field they emptied.
  const store = (onlyTyped) => {
    // check every question of the page; a later one may depend on an earlier one typed on the same page
    const pending = {};
    const values = [];
    let firstBad = null;
    for (const r of rows) {
      r.error.textContent = "";
      if (r.m.type === "info") continue;
      const raw = r.field.read();
      if (onlyTyped && (raw === "" || JSON.stringify(raw) === asShown[rows.indexOf(r)])) continue;
      if (onlyTyped && r.m.type === "checks" && !raw.length) { values.push([r.m.id, []]); continue; }   // all ticks taken away: the list is open again
      const msg = validate(r.m, raw, { ...getAnswers(), ...pending }, new Date().toISOString().slice(0, 10));
      if (msg) {
        r.error.textContent = msg;
        const first = r.field.el.querySelector("input,button");
        if (first && (first.type === "text" || first.type === "date")) first.setAttribute("aria-invalid", "true");
        if (!firstBad) firstBad = first;
        continue;
      }
      const stored = r.field.store(raw);
      pending[r.m.id] = stored;
      values.push([r.m.id, stored]);
    }
    if (firstBad) { firstBad.focus(); return false; }
    for (const [id, v] of values) setAnswer(id, v);
    markClean();
    return true;
  };
  const onsubmit = (e) => { e.preventDefault(); if (store(false)) goNext(); };
  const saveLater = h("a", { class: "link", id: "save-later", href: "#/save?back=" + q.id + (editing ? "&edit=1" : "") + (toPage ? "&from=bring" : ""),
    onclick: (e) => { if (!store(true)) e.preventDefault(); } }, t("interview.saveLater"));
  // ZT-ONE: each amount has its own page, so going back must not drop what was just typed or ticked. A value that does not
  // read as money is left out and never holds the person on the page. The side list links do the same.
  const keepTyped = !shared && (q.type === "money" || q.type === "checks") ? () => { store(true); } : null;
  const body = shared
    ? rows.map((r) => h("div", { class: "member" },
        h("h2", { class: "member-title", id: "q-title" + r.sfx }, r.m.title),
        explainBlock(r.m, onToggle, r.sfx), r.field.el, r.error))
    : [rows[0].field.el, rows[0].error];
  const form = h("form", { class: "question", novalidate: true, onsubmit },
    ...body,
    h("div", { class: "nav" },
      h("button", { type: "submit", class: "btn" }, t("interview.next")),
      h("div", { class: "link-row" },
        editing ? h("a", { class: "link", href: home }, t(toPage ? "interview.cancelPage" : "interview.cancel"))
          : prev ? h("a", { class: "link", href: "#/interview/" + prev.id, onclick: keepTyped }, t("interview.back"))
          : h("a", { class: "link", href: "#/" }, t("interview.backStart")),
        saveLater)));

  const photo = members.some((m) => m.id === "wages")
    ? h("p", { class: "photo-help" }, h("a", { class: "btn small ghost", href: "#/w2?new=1" }, t("interview.photo"))) : null;
  return h("section", { class: "interview" },
    h("div", { class: "q-main" },
      trail(mascot, where),
      says,
      h("h1", { tabindex: "-1", id: shared ? "page-title" : "q-title" }, shared ? t("page." + page.name + ".title") : keepWhole(q.title)),
      shared ? h("p", { class: "lead small" }, t("page." + page.name + ".lead")) : explainBlock(q, onToggle),
      photo,
      form),
    sideNotes(graph, answers, members, keepTyped));
}

// Wide screens only (css/app.css hides it below 1100 px): what the person has answered so far, each a link to change it,
// and the keys that work. It changes nothing itself; onLeave is what the page does before it is left by one of these links.
function sideNotes(graph, answers, members, onLeave) {
  const here = new Set(members.map((m) => m.id));
  const done = visibleQuestions(graph, answers).filter((x) => x.type !== "info" && !here.has(x.id) && isAnswered(x, answers));
  return h("aside", { class: "sofar", "aria-labelledby": "sofar-title" },
    h("h2", { id: "sofar-title" }, t("interview.sofar.title")),
    done.length
      ? h("ul", { class: "sofar-list" }, done.map((x) => h("li", {},
          h("a", { href: "#/interview/" + x.id + "?edit=1", onclick: onLeave, "aria-label": t("review.change", { name: x.title }) },
            h("strong", {}, x.short || x.title), h("span", {}, describeAnswer(x, answers))))))
      : h("p", { class: "note" }, t("interview.sofar.none")),
    h("p", { class: "keys note" }, t("interview.keys")));
}
