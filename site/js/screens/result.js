// The result: the optimizer's pick, the three ways side by side, and what to do next.
import { h } from "../lib/dom.js";
import { loadGraph, loadFigures, getAnswers } from "../lib/answers.js";
import { firstUnanswered, toOptimizerInput, fbarSummary, isVisible } from "../lib/interview.js";
import { guide, confetti, once, announce } from "../lib/ui.js";
import { failed } from "./failed.js";
import { optimize } from "../tax/optimize.js";

const money = (n) => (n < 0 ? "-$" : "$") + Math.abs(n).toLocaleString("en-US");

function headline(winner) {
  return winner.net >= 0
    ? h("p", { class: "big good" }, "About " + money(winner.net) + " back to you")
    : h("p", { class: "big owe" }, "About " + money(-winner.net) + " to pay");
}

function optionCard(o, isWinner) {
  return h("li", { class: "opt" + (isWinner ? " best" : "") + (o.available ? "" : " off") },
    h("strong", {}, o.label, isWinner ? h("span", { class: "tag" }, "Best for you") : null),
    o.available
      ? h("span", { class: "amt" }, (o.net >= 0 ? "Back to you: " : "To pay: ") + money(Math.abs(o.net)))
      : h("span", {}, o.reason));
}

export async function result() {
  const graph = await loadGraph();
  const answers = getAnswers();
  if (firstUnanswered(graph, answers)) {
    return h("section", {}, h("h1", { tabindex: "-1" }, "A few answers are still missing"),
      h("p", { class: "lead" }, "I need them before I can work out your tax."),
      h("div", { class: "actions" }, h("a", { class: "btn", href: "#/review" }, "Check my answers")));
  }
  const figures = await loadFigures();
  let r;
  try {
    r = optimize(toOptimizerInput(answers), figures);
  } catch (err) {
    return failed(err, "calc", { back: { href: "#/review", text: "Check my answers" } });
  }
  const win = r.options.find((o) => o.id === r.winner);
  const allFlags = [...win.result.flags, ...(win.form2555 ? win.form2555.flags : []), ...(win.spouseForm2555 ? win.spouseForm2555.flags : [])];
  const flags = allFlags.filter((f) => f.level === "review");
  const estimated = allFlags.filter((f) => f.level === "estimated");
  const fbar = fbarSummary(answers.accounts);
  const stateQ = graph.questions.find((q) => q.id === "stateNote");
  const first = once("result");
  if (first) { confetti(); announce("Your result is ready."); }
  return h("section", { class: "result" },
    guide(win.net >= 0 ? "cheer" : "calm", 120, first ? "pop" : "bob"),
    h("h1", { tabindex: "-1" }, "Here is what I found"),
    headline(win),
    h("p", { class: "lead" }, "Best way for you: " + win.label + "."),
    h("p", { class: "practice-note" }, "This is a practice number. It is not tax advice and not ready for filing."),
    h("h2", {}, "The ways I compared"),
    h("ul", { class: "opts" }, r.options.map((o) => optionCard(o, o.id === r.winner))),
    h("h2", {}, "In plain words"),
    h("ul", { class: "list" }, r.explanation.map((s) => h("li", {}, s))),
    flags.length ? h("div", { class: "alert-box" }, h("h2", {}, "Please look at these"),
      h("ul", { class: "list" }, flags.map((f) => h("li", {}, f.message)))) : null,
    estimated.length ? h("div", { class: "alert-box estimated" }, h("h2", {}, "Marked ESTIMATED"),
      h("p", {}, "Fewer than three independent sources agree on these figures."),
      h("ul", { class: "list" }, estimated.map((f) => h("li", {}, f.message)))) : null,
    fbar.required ? h("div", { class: "alert-box" }, h("h2", {}, "You also need an FBAR"),
      h("p", {}, "Your accounts outside the US held up to " + money(fbar.total) + ". That is more than $10,000, so you must fill in the FBAR online at FinCEN. It is due April 15, 2027, and FinCEN extends it by itself to October 15, 2027.")) : null,
    stateQ && isVisible(stateQ, answers) ? h("div", { class: "alert-box" }, h("p", {}, stateQ.body)) : null,
    h("div", { class: "actions" },
      h("a", { class: "btn wide", href: "#/forms" }, "Make my forms"),
      h("a", { class: "btn wide ghost", href: "#/review" }, "Change an answer"),
      h("a", { class: "link", href: "#/" }, "Back to the start")));
}
