import { h } from "../lib/dom.js";
import { t } from "../lib/i18n.js";

function card(dotClass, symbol, titleKey, textKey) {
  return h("li", { class: "card" },
    h("span", { class: `dot ${dotClass}`, "aria-hidden": "true" }, symbol),
    h("div", {}, h("strong", {}, t(titleKey)), h("span", {}, t(textKey))));
}

export function welcome() {
  return h("section", { class: "hero" },
    h("img", { class: "guide bob", src: "icons/guide.svg", alt: "", width: "200", height: "200" }),
    h("h1", { tabindex: "-1" }, t("welcome.hi")),
    h("p", { class: "lead" }, t("welcome.lead")),
    h("ul", { class: "cards" },
      card("sun", "?", "welcome.card1.title", "welcome.card1.text"),
      card("mint", "✓", "welcome.card2.title", "welcome.card2.text"),
      card("sky", "✎", "welcome.card3.title", "welcome.card3.text")),
    h("p", {}, t("welcome.who")),
    h("div", { class: "actions" },
      h("a", { class: "btn wide", href: "#/interview" }, t("welcome.start")),
      h("a", { class: "link", href: "#/save" }, "Saved before? Open or save my answers"),
      h("a", { class: "link", href: "#/privacy" }, t("welcome.privacy"))));
}
