// The result: the optimizer's pick, the three ways side by side, and what to do next.
import { h } from "../lib/dom.js";
import { loadGraph, loadFigures, getAnswers } from "../lib/answers.js";
import { firstUnanswered, toOptimizerInput, fbarSummary, isVisible } from "../lib/interview.js";
import { guide, stage, once, announce } from "../lib/ui.js";
import { failed } from "./failed.js";
import { optimize } from "../tax/optimize.js";
import { t } from "../lib/i18n.js";
import { buildIcs } from "../lib/ics.js";
import { money, flagText, optionLabel, optionReason, explainText } from "../lib/engine-text.js";

function headline(winner) {
  return winner.net >= 0
    ? h("p", { class: "big good" }, t("result.back", { amount: money(winner.net) }))
    : h("p", { class: "big owe" }, t("result.owe", { amount: money(-winner.net) }));
}

function optionCard(o, isWinner) {
  return h("li", { class: "opt" + (isWinner ? " best" : "") },
    h("strong", {}, optionLabel(o), isWinner ? h("span", { class: "tag" }, t("result.best")) : null),
    h("span", { class: "amt" }, t(o.net >= 0 ? "result.optBack" : "result.optOwe", { amount: money(Math.abs(o.net)) })));
}

// Ways that are not possible for the same reason share one card, so the reason is said once. When the person can
// count another 12 months, the card links to that question (it names the question and gives no advice).
function offCard(options, graph, answers) {
  const id = options[0].reasonKey === "reason.testsNotMetSpouse" ? "sp_periodChoice" : "periodChoice";
  const q = graph.questions.find((x) => x.id === id);
  return h("li", { class: "opt off" },
    options.map((o) => h("strong", {}, optionLabel(o))),
    h("span", { class: "why" }, optionReason(options[0])),
    q && isVisible(q, answers) ? h("a", { class: "link", href: "#/interview/" + id + "?edit=1" }, t("review.change", { name: q.short || q.title })) : null);
}

function optionCards(r, graph, answers) {
  const reasons = [...new Set(r.options.filter((o) => !o.available).map((o) => o.reasonKey))];
  return [...r.options.filter((o) => o.available).map((o) => optionCard(o, o.id === r.winner)),
    ...reasons.map((key) => offCard(r.options.filter((o) => !o.available && o.reasonKey === key), graph, answers))];
}

function calendarEvents(figures) {
  const d = figures.filingDates;
  return [
    { id: "due", date: d.returnDue.value, title: t("cal.due.title"), note: t("cal.due.note") },
    { id: "abroad", date: d.abroadExtensionDate.value, title: t("cal.abroad.title"), note: t("cal.abroad.note") },
    { id: "ext", date: d.extendedDate.value, title: t("cal.ext.title"), note: t("cal.ext.note") }];
}

function downloadDates(figures) {
  const stamp = new Date().toISOString().replace(/[-:]/g, "").slice(0, 15) + "Z";
  const url = URL.createObjectURL(new Blob([buildIcs(calendarEvents(figures), stamp)], { type: "text/calendar" }));
  const a = h("a", { href: url, download: t("cal.file") });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

export async function result() {
  const graph = await loadGraph();
  const answers = getAnswers();
  if (firstUnanswered(graph, answers)) {
    return h("section", {}, h("h1", { tabindex: "-1" }, t("result.missing.title")),
      h("p", { class: "lead" }, t("result.missing.lead")),
      h("div", { class: "actions" }, h("a", { class: "btn", href: "#/review" }, t("result.check"))));
  }
  const figures = await loadFigures();
  let r;
  try {
    r = optimize(toOptimizerInput(answers), figures);
  } catch (err) {
    return failed(err, "calc", { back: { href: "#/review", text: t("result.check") } });
  }
  const win = r.options.find((o) => o.id === r.winner);
  const allFlags = [...win.result.flags, ...(win.form2555 ? win.form2555.flags : []), ...(win.spouseForm2555 ? win.spouseForm2555.flags : [])];
  const flags = allFlags.filter((f) => f.level === "review");
  const estimated = allFlags.filter((f) => f.level === "estimated");
  const fbar = fbarSummary(answers.accounts);
  const stateQ = graph.questions.find((q) => q.id === "stateNote");
  const first = once("result");
  // Money screens are calm (owner decision, register B): the guide stays, still, with no paper and no bounce.
  const band = stage(guide(win.net >= 0 ? "cheer" : "calm", 120, ""));
  if (first) announce(t("result.ready"));
  return h("section", { class: "result" },
    band,
    h("h1", { tabindex: "-1" }, t("result.title")),
    headline(win),
    h("p", { class: "lead best-way" }, t("result.bestWay", { label: optionLabel(win) })),
    h("div", { class: "cols" },
    h("div", { class: "col" },
    h("p", { class: "practice-note" }, t("result.practice")),
    h("h2", {}, t("result.compared")),
    h("ul", { class: "opts" }, optionCards(r, graph, answers))),
    h("div", { class: "col" },
    h("h2", {}, t("result.plain")),
    h("ul", { class: "list" }, r.explanation.map((e) => h("li", {}, explainText(e)))),
    flags.length ? h("div", { class: "alert-box" }, h("h2", {}, t("result.look")),
      h("ul", { class: "list" }, flags.map((f) => h("li", {}, flagText(f))))) : null,
    estimated.length ? h("div", { class: "note-box estimated" }, h("h2", {}, t("result.estimated")),
      h("p", {}, t("result.estimatedNote")),
      h("ul", { class: "list" }, estimated.map((f) => h("li", {}, flagText(f))))) : null,
    fbar.required ? h("div", { class: "alert-box" }, h("h2", {}, t("result.fbarTitle")),
      h("p", {}, t("result.fbarText", { amount: money(fbar.total) }))) : null,
    stateQ && isVisible(stateQ, answers) ? h("div", { class: "note-box" }, h("p", {}, stateQ.body)) : null,
    h("div", { class: "note-box", id: "dates-box" }, h("h2", {}, t("result.calTitle")), h("p", {}, t("result.calText")),
      h("button", { type: "button", class: "btn small", id: "dates-btn", onclick: () => downloadDates(figures) }, t("result.calBtn"))))),
    h("div", { class: "actions" },
      h("a", { class: "btn wide", href: "#/forms" }, t("result.makeForms")),
      h("a", { class: "btn wide ghost", href: "#/review" }, t("result.change")),
      h("a", { class: "link", href: "#/" }, t("result.start"))));
}
