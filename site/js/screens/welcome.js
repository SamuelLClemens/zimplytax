import { h } from "../lib/dom.js";
import { t } from "../lib/i18n.js";
import { guide } from "../lib/ui.js";
import { vault } from "../lib/saved.js";

// A drawn sample form: invented example only, no real data. Bars stand for fields; the tick is an inline SVG (currentColor, decorative).
function svg(tag, attrs, ...kids) {
  const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  for (const kid of kids) el.append(kid);
  return el;
}
function tick() {
  return svg("svg", { class: "sheet-tick", viewBox: "0 0 24 24", "aria-hidden": "true", focusable: "false" },
    svg("path", { d: "M3 13.5 L9 19 L21 5", fill: "none", stroke: "currentColor", "stroke-width": "3", "stroke-linecap": "round", "stroke-linejoin": "round" }));
}
function row(wide) {
  return h("div", { class: "sheet-row" }, h("span", { class: "bar short" }), h("span", { class: "bar" + (wide ? " wide" : "") }));
}
function sheet() {
  return h("figure", { class: "sheet-wrap" },
    h("div", { class: "sheet", "aria-hidden": "true" },
      h("span", { class: "sheet-title" }),
      row(true), row(false), row(true),
      h("div", { class: "sheet-row sheet-check" }, h("span", { class: "box" }, tick()), h("span", { class: "bar wide" })),
      h("div", { class: "sheet-sign" }, h("span", { class: "bar short" }))));
}

// One fact: a small drawn check mark (decorative) and the words.
function fact(key) {
  const mark = svg("svg", { class: "fact-tick", viewBox: "0 0 24 24", "aria-hidden": "true", focusable: "false" },
    svg("path", { d: "M4 12.5 L9.5 18 L20 6", fill: "none", stroke: "currentColor", "stroke-width": "3", "stroke-linecap": "round", "stroke-linejoin": "round" }));
  return h("span", { class: "fact" }, mark, t(key));
}

// The three facts: a check mark each (the lead already says the questions are easy), stacked on a phone and in one row from 600 px.
function facts() {
  return h("p", { class: "facts" },
    fact("welcome.fact2"), fact("welcome.fact3"), fact("welcome.fact4"));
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
      h("div", { class: "hero-text" },
        h("p", { class: "hello" }, t("welcome.hi")),
        h("h1", { tabindex: "-1" }, t("welcome.title")),
        h("p", { class: "lead" }, t("welcome.lead")),
        slot,
        h("div", { class: "actions" },
          h("a", { class: "btn wide", href: "#/interview" }, t("welcome.start")),
          facts(),
          h("a", { class: "link", href: "#/save" }, t("welcome.saved")))),
      h("div", { class: "hero-art" }, guide("happy", 200, "bob"), sheet())),
    h("p", { class: "who" }, t("welcome.who")),
    h("div", { class: "actions" },
      h("a", { class: "link", href: "#/privacy" }, t("welcome.privacy"))));
}
