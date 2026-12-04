// "Check your answers": every visible question with its answer and a Change link.
import { h } from "../lib/dom.js";
import { loadGraph, getAnswers } from "../lib/answers.js";
import { guide, confetti, announce, take } from "../lib/ui.js";
import { visibleQuestions, firstUnanswered, describeAnswer, isAnswered } from "../lib/interview.js";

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
  return h("section", { class: "review" },
    guide(done ? "cheer" : open ? "think" : "happy", 96, done ? "pop" : ""),
    h("h1", { tabindex: "-1" }, done ? "You answered everything!" : "Let's check your answers"),
    done ? h("p", { class: "cheer-note" }, "Great job. Look it over, then see your result.") : null,
    h("p", { class: "lead" }, "Tap Change to fix any answer."),
    h("ul", { class: "answers" }, rows.map((q) =>
      h("li", { class: "answer-row" },
        h("div", {}, h("strong", {}, q.title), h("span", { class: isAnswered(q, answers) ? "" : "missing" }, describeAnswer(q, answers))),
        h("a", { class: "btn small ghost", href: "#/interview/" + q.id + "?edit=1", "aria-label": "Change: " + q.title }, isAnswered(q, answers) ? "Change" : "Answer")))),
    h("div", { class: "actions" },
      open ? h("a", { class: "btn wide", href: "#/interview/" + open.id + "?edit=1" }, "Answer the open questions")
        : h("a", { class: "btn wide", href: "#/result" }, "Show my result"),
      h("a", { class: "link", href: "#/save" }, "Save my answers on this device"),
      h("a", { class: "link", href: "#/" }, "Back to the start")));
}
