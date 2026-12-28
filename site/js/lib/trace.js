// "How I got this number" (ZT-TRACE): the running sum of the chosen way, one step per total on Form 1040.
// traceSteps is pure: it only reads the lines the engine worked out and never works out tax itself. Every part
// carries the form line it came from. scripts/test_trace.js proves that the parts add up to each total.
import { h } from "./dom.js";
import { t } from "./i18n.js";
import { money } from "./engine-text.js";

const part = (key, amount, line, form = 1040) => ({ key, amount, line, form });

// option: a usable way from optimize(). Returns [{ id, parts: [{ key, amount, line, form }], total, line, notes }].
// An amount that is taken away is negative. notes: [{ key, params }], amounts in params are numbers.
export function traceSteps(option) {
  const { lines: L, form8959, form8960, feiWorksheet } = option.result;
  const steps = [];
  const step = (id, line, parts, notes = [], total = L[line]) =>
    steps.push({ id, line, total, parts: parts.filter((p, i) => i === 0 || p.amount !== 0), notes });
  const stop = (sum) => (sum < 0 ? [{ key: "stop" }] : []);

  // Two Forms 2555 are each in whole dollars, so together they can say $1 more than line 8 (docs/engine.md).
  const { form2555: you, spouseForm2555: spouse } = option;
  const twoForms = you && spouse ? you.excludedForeignEarnedIncome + spouse.excludedForeignEarnedIncome + L["8"] : 0;
  step("income", "11b", [part("wages", L["1z"], "1z"), part("interest", L["2b"], "2b"), part("excluded", L["8"], "8")],
    twoForms === 1 ? [{ key: "twoForms", params: { amount: twoForms } }] : []);
  step("taxable", "15", [part("income", L["11b"], "11b"), part("standard", -L["12e"], "12e"), part("senior", -L["13a"], "13a")],
    stop(L["11b"] - L["12e"] - L["13a"]));
  step("tax", "18", [part("rates", L["16"], "16"), part("amt", L["17"], "17")],
    [L["15"] === 0 ? { key: "noTaxable" } : { key: feiWorksheet ? "above" : "rates", params: { amount: L["15"] } }]);
  if (L["19"] || L["20"]) {
    step("credits", "22", [part("tax", L["18"], "18"), part("children", -L["19"], "19"), part("foreign", -L["20"], "20")],
      stop(L["18"] - L["19"] - L["20"]));
  }
  if (L["23"]) {
    step("total", "24c", [part("afterCredits", L["22"], "22"),
      part("medicare", form8959 ? form8959["18"] : 0, "18", 8959), part("niit", form8960 ? form8960["17"] : 0, "17", 8960)]);
  }
  step("paid", "33", [part("withheld", L["25a"], "25a"), part("medicareWithheld", L["25c"], "25c"), part("estimated", L["26"], "26"),
    part("refundable", L["28"], "28"), part("benefit", -L["32b"], "32b")]);
  // The tax keeps the name of the last row that shows it: without extra taxes there is no "All the tax" row.
  const tax = L["23"] ? "totalTax" : L["19"] || L["20"] ? "afterCreditsOnly" : "tax";
  // As on the form: the smaller of tax and payments is taken from the larger one.
  if (option.net >= 0) step("back", "35a", [part("paid", L["33"], "33"), part(tax, -L["24c"], "24c")]);
  else step("owe", "37", [part(tax, L["24c"], "24c"), part("paid", -L["33"], "33")]);
  return steps;
}

const amount = (n) => h("bdi", { dir: "ltr", class: "trace-amt" }, money(n));
const source = (form, line) => h("span", { class: "trace-line" }, t("trace.line", { form, line }));

function stepRow(s) {
  return h("li", {},
    h("details", { class: "trace-step", "data-step": s.id },
      h("summary", {}, h("span", { class: "trace-name" }, t("trace.step." + s.id)), amount(s.total)),
      h("ul", { class: "trace-parts" }, s.parts.map((p) => h("li", {},
        h("span", { class: "trace-name" }, t("trace.part." + p.key), " ", source(p.form, p.line)), amount(p.amount)))),
      s.notes.map((n) => h("p", {}, t("trace.note." + n.key, n.params ? { amount: money(n.params.amount) } : undefined))),
      h("p", {}, t("trace.lands", { form: 1040, line: s.line }))));
}

// warned: the screen shows a warning about what this total does not cover, so the sum must point back to it.
export function traceBox(option, warned) {
  return h("details", { class: "trace" },
    h("summary", {}, h("span", { class: "trace-name" }, t("trace.title"))),
    h("p", {}, t("trace.lead")),
    warned ? h("p", { class: "trace-warned" }, t("trace.warned")) : null,
    h("ol", { class: "trace-steps" }, traceSteps(option).map(stepRow)));
}
