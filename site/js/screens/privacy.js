import { h } from "../lib/dom.js";
import { t } from "../lib/i18n.js";
import { guide } from "../lib/ui.js";

export function privacy() {
  const points = ["privacy.p1", "privacy.p2", "privacy.p3", "privacy.p4", "privacy.p5"];
  return h("section", { class: "result" },
    guide("calm", 96),
    h("h1", { tabindex: "-1" }, t("privacy.title")),
    h("p", { class: "lead" }, t("privacy.lead")),
    h("ul", { class: "list" }, points.map((key) => h("li", {}, t(key)))),
    h("div", { class: "actions" },
      h("a", { class: "btn ghost", href: "#/" }, t("privacy.back"))));
}

export function notFound() {
  return h("section", { class: "hero" },
    guide("think", 120, "bob"),
    h("h1", { tabindex: "-1" }, t("notfound.title")),
    h("div", { class: "actions" },
      h("a", { class: "btn", href: "#/" }, t("notfound.back"))));
}
