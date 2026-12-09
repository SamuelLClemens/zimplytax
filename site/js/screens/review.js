// "Check your answers": every visible question with its answer, in groups. A whole row is the Change link.
import { h } from "../lib/dom.js";
import { loadGraph, getAnswers } from "../lib/answers.js";
import { guide, confetti, announce, take } from "../lib/ui.js";
import { t } from "../lib/i18n.js";
import { visibleQuestions, firstUnanswered, describeAnswer, isAnswered } from "../lib/interview.js";

const GROUPS = ["me", "pay", "days", "spouse", "tax", "other"];

function row(q, answers) {
  const answered = isAnswered(q, answers);
  return h("li", { class: "answer-row" },
    h("a", { href: "#/interview/" + q.id + "?edit=1", "aria-label": (answered ? "Change: " : "Answer: ") + q.title },
      h("strong", {}, q.short || q.title),
      h("span", { class: answered ? "" : "missing" }, describeAnswer(q, answers)),
      h("em", { class: "go", "aria-hidden": "true" }, "\u203A")));
}

export async function review() {
  const graph = await loadGraph();
  const answers = getAnswers();
  const open = firstUnanswered(graph, answers);
  const rows = visibleQuestions(graph, answers).filter((q) => q.type !== "info");
  if (rows.every((q) => !isAnswered(q, answers))) {
    return h("section", {}, h("h1", { tabindex: "-1" }, "Nothing to check yet"),
      h("p", { class: "lead" }, "You have not answered any question yet."),
      h("div", { class: "actions" }, h("a", { class: "btn", href: "#/interview" }, "Start the questions")));
  }
  const done = !open && take("finished");
  if (done) { confetti(); announce("All the questions are answered. Well done!"); }
  const groups = GROUPS.map((g) => ({ g, qs: rows.filter((q) => (q.group || "other") === g) })).filter((x) => x.qs.length);
  return h("section", { class: "review" },
    h("div", { class: "review-head" },
      guide(done ? "cheer" : open ? "think" : "happy", 64, done ? "pop" : ""),
      h("div", {},
        h("h1", { tabindex: "-1" }, done ? "You answered everything!" : "Let's check your answers"),
        h("p", { class: "lead" }, "Tap a row to fix that answer."))),
    done ? h("p", { class: "cheer-note" }, "Great job. Look it over, then see your result.") : null,
    groups.map(({ g, qs }) => h("section", { class: "answer-group" },
      h("h2", {}, t("review.group." + g)),
      h("ul", { class: "answers" }, qs.map((q) => row(q, answers))))),
    h("div", { class: "actions" },
      open ? h("a", { class: "btn wide", href: "#/interview/" + open.id + "?edit=1" }, "Answer the open questions")
        : h("a", { class: "btn wide", href: "#/result" }, "Show my result"),
      h("div", { class: "link-row" },
        h("a", { class: "link", href: "#/save" }, "Save my answers on this device"),
        h("a", { class: "link", href: "#/" }, "Back to the start"))));
}
