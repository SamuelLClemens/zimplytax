import { h } from "../lib/dom.js";
import { t } from "../lib/i18n.js";
import { guide } from "../lib/ui.js";
import { vault } from "../lib/saved.js";

function card(dotClass, symbol, titleKey, textKey) {
  return h("li", { class: "card" },
    h("span", { class: `dot ${dotClass}`, "aria-hidden": "true" }, symbol),
    h("div", {}, h("strong", {}, t(titleKey)), h("span", {}, t(textKey))));
}

// A saved return exists on this device (locked): offer to go on where the person stopped. Reading only whether a save
// exists opens nothing and needs no passcode; a storage error just hides the card.
function savedCard() {
  return h("div", { class: "note-box back-card", id: "back-card" },
    h("h2", {}, t("welcome.back.title")), h("p", {}, t("welcome.back.text")),
    h("a", { class: "btn wide", href: "#/save" }, t("welcome.back.btn")));
}

// The screen draws at once; the card is added a moment later, only when a save exists (the storage check never delays the first paint).
export function welcome() {
  const slot = h("div", { class: "back-slot" });
  vault.hasSaved().then((saved) => { if (saved) slot.append(savedCard()); }, () => {});
  return h("section", { class: "hero" },
    h("div", { class: "hero-top" },
      guide("happy", 200, "bob"),
      h("div", { class: "hero-text" },
        h("h1", { tabindex: "-1" }, t("welcome.hi")),
        h("p", { class: "lead" }, t("welcome.lead")),
        slot,
        h("p", {}, t("welcome.steps")),
        h("div", { class: "actions" },
          h("a", { class: "btn wide", href: "#/interview" }, t("welcome.start")),
          h("a", { class: "link", href: "#/save" }, t("welcome.saved"))))),
    h("ul", { class: "cards" },
      card("sun", "?", "welcome.card1.title", "welcome.card1.text"),
      card("mint", "✓", "welcome.card2.title", "welcome.card2.text"),
      card("sky", "✎", "welcome.card3.title", "welcome.card3.text")),
    h("p", {}, t("welcome.who")),
    h("div", { class: "actions" },
      h("a", { class: "link", href: "#/privacy" }, t("welcome.privacy"))));
}
