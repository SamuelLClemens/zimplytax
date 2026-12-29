// "Check your answers": every visible question with its answer, in groups. A whole row is the Change link.
import { h } from "../lib/dom.js";
import { loadGraph, loadFigures, getAnswers } from "../lib/answers.js";
import { guide, stage, announce, take } from "../lib/ui.js";
import { t, longDate } from "../lib/i18n.js";
import { status } from "../lib/saved.js";
import { visibleQuestions, firstUnanswered, describeAnswer, isAnswered, toOptimizerInput } from "../lib/interview.js";
import { optimize } from "../tax/optimize.js";
import { findingsFor, findingBoxes, openStops } from "../lib/checklist.js";
import { describeFailure } from "../lib/failure.js";

const GROUPS = ["me", "pay", "days", "spouse", "tax", "other"];

// The day on this person's own clock: a save made just after midnight in Israel is still "yesterday" in the stored UTC time.
function savedDay(stamp) {
  const d = new Date(stamp || "");
  if (Number.isNaN(d.getTime())) return "";
  return longDate([d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, "0")).join("-"));
}

function row(q, answers) {
  const answered = isAnswered(q, answers);
  return h("li", { class: "answer-row" },
    h("a", { href: "#/interview/" + q.id + "?edit=1", "aria-label": t(answered ? "review.change" : "review.answer", { name: q.title }) },
      h("strong", {}, q.short || q.title),
      h("span", { class: answered ? "" : "missing" }, describeAnswer(q, answers)),
      h("em", { class: "go", "aria-hidden": "true" }, "\u203A")));
}

// The lines that are still unanswered, each opening its question.
function missingBox(rows, answers) {
  const open = rows.filter((q) => !isAnswered(q, answers));
  if (!open.length) return null;
  return h("section", { class: "alert-box", "data-box": "missing" }, h("h2", {}, t("find.missing.title")),
    h("ul", { class: "list" }, open.map((q) => h("li", {},
      h("a", { class: "link", href: "#/interview/" + q.id + "?edit=1" }, t("review.answer", { name: q.short || q.title }))))));
}

// What is still open once every question is answered. A failure here never hides the answers below.
async function openItems(graph, answers, retry) {
  let figures = null;
  try {
    figures = await loadFigures();
    const input = toOptimizerInput(answers);
    const r = optimize(input, figures);
    return { found: findingsFor(r.options.find((o) => o.id === r.winner), input, answers, graph, figures) };
  } catch (err) {
    // With the figures in hand, the fault is in working out the numbers: trying again would not help.
    const f = describeFailure(err, figures ? "calc" : undefined);
    return { found: [], problem: h("section", { class: "alert-box", "data-failure": f.kind }, h("h2", {}, f.title),
      h("p", {}, f.what), h("p", {}, f.kept), figures ? null : h("button", { type: "button", class: "btn small", onclick: retry }, t("failed.retry"))) };
  }
}

export async function review() {
  const graph = await loadGraph();
  const answers = getAnswers();
  const open = firstUnanswered(graph, answers);
  const rows = visibleQuestions(graph, answers).filter((q) => q.type !== "info");
  if (rows.every((q) => !isAnswered(q, answers))) {
    return h("section", {}, h("h1", { tabindex: "-1" }, t("review.empty.title")),
      h("p", { class: "lead" }, t("review.empty.lead")),
      h("div", { class: "actions" }, h("a", { class: "btn", href: "#/interview" }, t("review.empty.start"))));
  }
  const { found, problem } = open ? { found: openStops(answers, graph) } : await openItems(graph, answers, () => window.dispatchEvent(new HashChangeEvent("hashchange")));
  // No cheer above a case that is not covered.
  const done = !open && take("finished") && !problem && !found.some((f) => f.box === "stop");
  if (done) announce(t("review.allDone"));
  const openedAt = savedDay(status.openedSavedAt);
  const groups = GROUPS.map((g) => ({ g, qs: rows.filter((q) => (q.group || "other") === g) })).filter((x) => x.qs.length);
  return h("section", { class: "review" },
    done ? stage(guide("cheer", 96, "")) : null,
    h("div", { class: "review-head" },
      done ? null : guide(open ? "think" : "happy", 64, ""),
      h("div", {},
        h("h1", { tabindex: "-1" }, done ? t("review.doneTitle") : t("review.checkTitle")),
        h("p", { class: "lead" }, t("review.tap")))),
    openedAt ? h("p", { class: "note", role: "status", id: "opened-note" }, t("review.opened", { date: openedAt })) : null,
    done ? h("p", { class: "cheer-note" }, t("review.great")) : null,
    missingBox(rows, answers),
    problem || null,
    !open && !problem && found.every((f) => f.box === "blank") ? h("p", { class: "note", "data-none": "" }, t("find.none")) : null,
    findingBoxes(found, graph, ["stop", "total", "look", "estimated", "fbar", "blank"]),
    h("h2", {}, t("find.answers")),
    h("div", { class: "groups" }, groups.map(({ g, qs }) => h("section", { class: "answer-group" },
      h("h2", {}, t("review.group." + g)),
      h("ul", { class: "answers" }, qs.map((q) => row(q, answers)))))),
    h("div", { class: "actions" },
      open ? h("a", { class: "btn wide", href: "#/interview/" + open.id + "?edit=1" }, t("review.open"))
        : [h("a", { class: "btn wide", href: "#/result" }, t("review.show")),
          problem ? null : h("a", { class: "btn wide ghost", href: "#/forms" }, t("result.makeForms"))],
      h("div", { class: "link-row" },
        h("a", { class: "link", href: "#/save" }, t("review.save")),
        h("a", { class: "link", href: "#/" }, t("review.start")))));
}
