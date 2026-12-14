// The result: the optimizer's pick, the three ways side by side, and what to do next.
import { h } from "../lib/dom.js";
import { loadGraph, loadFigures, getAnswers } from "../lib/answers.js";
import { firstUnanswered, toOptimizerInput, fbarSummary, isVisible } from "../lib/interview.js";
import { guide, confetti, once, announce } from "../lib/ui.js";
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
  return h("li", { class: "opt" + (isWinner ? " best" : "") + (o.available ? "" : " off") },
    h("strong", {}, optionLabel(o), isWinner ? h("span", { class: "tag" }, t("result.best")) : null),
    o.available
      ? h("span", { class: "amt" }, t(o.net >= 0 ? "result.optBack" : "result.optOwe", { amount: money(Math.abs(o.net)) }))
      : h("span", {}, optionReason(o)));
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
  if (first) { confetti(); announce(t("result.ready")); }
  return h("section", { class: "result" },
    guide(win.net >= 0 ? "cheer" : "calm", 120, first ? "pop" : "bob"),
    h("h1", { tabindex: "-1" }, t("result.title")),
    headline(win),
    h("p", { class: "lead" }, t("result.bestWay", { label: optionLabel(win) })),
    h("p", { class: "practice-note" }, t("result.practice")),
    h("h2", {}, t("result.compared")),
    h("ul", { class: "opts" }, r.options.map((o) => optionCard(o, o.id === r.winner))),
    h("h2", {}, t("result.plain")),
    h("ul", { class: "list" }, r.explanation.map((e) => h("li", {}, explainText(e)))),
    flags.length ? h("div", { class: "alert-box" }, h("h2", {}, t("result.look")),
      h("ul", { class: "list" }, flags.map((f) => h("li", {}, flagText(f))))) : null,
    estimated.length ? h("div", { class: "alert-box estimated" }, h("h2", {}, t("result.estimated")),
      h("p", {}, t("result.estimatedNote")),
      h("ul", { class: "list" }, estimated.map((f) => h("li", {}, flagText(f))))) : null,
    fbar.required ? h("div", { class: "alert-box" }, h("h2", {}, t("result.fbarTitle")),
      h("p", {}, t("result.fbarText", { amount: money(fbar.total) }))) : null,
    stateQ && isVisible(stateQ, answers) ? h("div", { class: "alert-box" }, h("p", {}, stateQ.body)) : null,
    h("div", { class: "alert-box", id: "dates-box" }, h("h2", {}, t("result.calTitle")), h("p", {}, t("result.calText")),
      h("button", { type: "button", class: "btn small", id: "dates-btn", onclick: () => downloadDates(figures) }, t("result.calBtn"))),
    h("div", { class: "actions" },
      h("a", { class: "btn wide", href: "#/forms" }, t("result.makeForms")),
      h("a", { class: "btn wide ghost", href: "#/review" }, t("result.change")),
      h("a", { class: "link", href: "#/" }, t("result.start"))));
}
