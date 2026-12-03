import { h } from "../lib/dom.js";
import { t } from "../lib/i18n.js";

export function start() {
  return h("section", { class: "hero" },
    h("img", { class: "guide bob", src: "icons/guide.svg", alt: "", width: "200", height: "200" }),
    h("h1", { tabindex: "-1" }, t("start.title")),
    h("p", { class: "lead" }, t("start.lead")),
    h("p", { class: "bubble" }, t("start.bubble")),
    h("div", { class: "actions" },
      h("a", { class: "btn ghost", href: "#/" }, t("start.back"))));
}
