// "What to bring to a professional" (slice ZT-DIV-1): one card for every kind of other income that was ticked, to read
// or to print. It names papers and forms. It holds no amount and no name, and it works nothing out.
import { h } from "../lib/dom.js";
import { loadGraph, getAnswers } from "../lib/answers.js";
import { isVisible, isAnswered, ticked } from "../lib/interview.js";
import { t, has } from "../lib/i18n.js";

const LISTS = [["otherIncomeKinds", "bring.you"], ["spouseOtherIncomeKinds", "bring.spouse"]];
const MAX_LINES = 6;

// The words bring.<kind>.<letter>1, 2, 3 ... as a list, or null when the kind has none.
function lines(kind, letter) {
  const out = [];
  for (let i = 1; i <= MAX_LINES && has("bring." + kind + "." + letter + i); i++) out.push(h("li", {}, t("bring." + kind + "." + letter + i)));
  return out.length ? h("ul", { class: "list" }, out) : null;
}

function card(kind, label) {
  const asks = lines(kind, "q");
  return h("section", { class: "panel", "data-kind": kind },
    h("h3", {}, label),
    h("p", {}, t("bring." + kind + ".what")),
    h("h4", {}, t("bring.papers")), lines(kind, "p"),
    asks ? [h("h4", {}, t("bring.ask")), asks] : null,
    h("h4", {}, t("bring.form")), h("p", {}, t("bring." + kind + ".form")),
    h("p", { class: "note" }, t("bring.notYet")));
}

export async function bring() {
  const graph = await loadGraph();
  const answers = getAnswers();
  const asked = LISTS.map(([id, title]) => ({ title, q: graph.questions.find((x) => x.id === id) })).filter((x) => isVisible(x.q, answers));
  const back = h("a", { class: "link", href: "#/review" }, t("bring.back"));
  if (!asked.length) {
    return h("section", { class: "bring" }, h("h1", { tabindex: "-1" }, t("bring.title")),
      h("p", { class: "lead" }, t("bring.none")), h("p", {}, back));
  }
  return h("section", { class: "bring" },
    h("h1", { tabindex: "-1" }, t("bring.title")),
    h("p", { class: "lead" }, t("bring.lead")),
    asked.map(({ title, q }) => h("section", { "data-list": q.id },
      h("h2", {}, t(title)),
      isAnswered(q, answers) ? ticked(q, answers).map((v) => card(v, q.options.find((o) => o.value === v).label)) : h("p", {}, t("bring.open")),
      h("p", { class: "no-print" }, h("a", { class: "link", href: "#/interview/" + q.id + "?edit=1&from=bring" }, t("review.change", { name: q.short }))))),
    h("p", {}, t("bring.usual")),
    h("div", { class: "actions no-print" },
      h("button", { type: "button", class: "btn", id: "print-page", onclick: () => window.print() }, t("bring.print")),
      h("div", { class: "link-row" }, back)));
}
