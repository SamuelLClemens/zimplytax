// Draws the findings list: one framed group per box, one line per finding, each with the question that changes it.
import { h } from "./dom.js";
import { t } from "./i18n.js";
import { money } from "./engine-text.js";
import { listFindings, LEVELS } from "./findings.js";
import { fbarSummary, effectiveTest } from "./interview.js";
import { form8938Check, livesAbroad } from "../tax/form8938.js";
import { selectForms } from "../forms/select.js";

// The findings of the chosen way, from the answers alone. input is toOptimizerInput(answers).
export function findingsFor(option, input, answers, graph, figures) {
  return listFindings({
    option, answers, graph,
    fbar: fbarSummary(answers.accounts),
    f8938: form8938Check(answers.accounts, answers.status, livesAbroad(answers.taxHomeForeign, effectiveTest(answers)), figures),
    formIds: selectForms(option, input.ret, figures).map((item) => item.key || item.id)
  });
}

// The two stops that have a page of papers to bring (slice ZT-DIV-1), each with the question whose yes makes it.
const HAS_PAGE = { OTHER_INCOME_NOT_COMPUTED: "otherIncome", MFJ_SPOUSE_OTHER_INCOME_NOT_COMPUTED: "spouseOtherIncome" };

export const blocksPrint = (items) => items.some((f) => LEVELS[f.level].blocksPrint);

function line(f, graph) {
  const params = Object.fromEntries(Object.entries(f.params).map(([k, v]) => [k, typeof v === "number" ? money(v) : v]));
  const q = f.fix && graph.questions.find((x) => x.id === f.fix);
  return h("li", { "data-finding": f.id },
    f.who ? h("strong", {}, t("find.who." + f.who) + " ") : null,
    t(f.key, params),
    q ? [" ", h("a", { class: "link", href: "#/interview/" + q.id + "?edit=1" }, t("review.change", { name: q.short || q.title }))] : null);
}

const BOX = {
  stop: { cls: "note-box stop-box", title: "find.stop.title" },
  total: { cls: "note-box", title: "find.total.title" },
  look: { cls: "alert-box", title: "result.look" },
  estimated: { cls: "note-box estimated", title: "result.estimated", lead: "result.estimatedNote" },
  fbar: { cls: "alert-box", title: "result.fbarTitle" },
  blank: { cls: "note-box blank-box", title: "forms.blankTitle" }
};

// only: which boxes to draw, in that order.
export function findingBoxes(items, graph, only) {
  return only.map((name) => {
    const list = items.filter((f) => f.box === name);
    if (!list.length) return null;
    const box = BOX[name];
    return h("section", { class: box.cls, "data-box": name },
      h("h2", {}, t(box.title)),
      box.lead ? h("p", {}, t(box.lead)) : null,
      h("ul", { class: "list" }, list.map((f) => line(f, graph))),
      name === "stop" ? [h("p", {}, t("failure.kept")), h("p", {}, t("find.stop.next")),
        list.some((f) => HAS_PAGE[f.id]) ? h("p", {}, h("a", { class: "link", href: "#/bring", "data-bring": "" }, t("bring.link"))) : null] : null);
  });
}
