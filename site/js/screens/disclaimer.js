import { h } from "../lib/dom.js";
import { t } from "../lib/i18n.js";
import { guide } from "../lib/ui.js";

export function disclaimer() {
  const points = ["disclaimer.p1", "disclaimer.p2", "disclaimer.p3", "disclaimer.p4"];
  return h("section", { class: "result" },
    guide("calm", 96),
    h("h1", { tabindex: "-1" }, t("disclaimer.title")),
    h("p", { class: "practice-note" }, t("disclaimer.draft")),
    h("p", { class: "lead" }, t("disclaimer.lead")),
    h("ul", { class: "list" }, points.map((key) => h("li", {}, t(key)))),
    h("div", { class: "actions" },
      h("a", { class: "btn ghost", href: "#/" }, t("disclaimer.back"))));
}
