// The trail above a question: the guide walks along the progress bar past five stops, one per part (ZT-JOY).
// The bar (progress element) carries the meaning; the guide and the stops are decoration and hidden from screen readers.
// Motion is CSS only (app.css, "Trail"); with reduced motion the guide simply stands at the same place.
import { h } from "./dom.js";
import { once } from "./ui.js";
import { firstUnanswered, progress } from "./interview.js";
import { t } from "./i18n.js";

let last = null;   // where the guide stood on the page before: { at, index }

export function trail(mascot, { index, total, value, max }) {
  const at = Math.round((value / max) * 1000) / 10;
  const from = last ? last.at : at;
  const walker = h("div", { class: "walker" + (from !== at ? " walk" : ""), "aria-hidden": "true" }, mascot);
  walker.style.setProperty("--at", String(at));        // not a style attribute: the CSP blocks those
  walker.style.setProperty("--from", String(from));
  const stops = h("div", { class: "stops", "aria-hidden": "true" });
  for (let i = 1; i <= total; i++) {
    const stop = h("i", { class: i < index || at === 100 ? "done" : null });
    stop.style.setProperty("--stop", String((i / total) * 100));
    stops.append(stop);
  }
  last = { at, index };
  return h("div", { class: "progress-row" },
    h("div", { class: "trail" }, walker,
      h("progress", { max: String(max), value: String(value), "aria-label": t("interview.progress"), "aria-valuetext": t("interview.progressText", { index, total }) }),
      stops),
    h("div", { class: "part" }, h("span", {}, t("interview.progressText", { index, total })), h("span", { class: "part-name" }, t("joy.part." + index))));
}

// One line of praise, once per finished part, and only when it is true: the person came from an earlier part and no
// question before this part is still open. Call it before trail(), which moves the guide. Returns "" when there is none.
export function praise(graph, answers, index) {
  if (!last || index <= last.index) return "";
  const open = firstUnanswered(graph, answers);
  if (open && progress(graph, answers, open.id).index < index) return "";
  return once("part" + index) ? t("joy.done." + (index - 1)) : "";
}
