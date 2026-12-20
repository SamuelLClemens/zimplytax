// The page side of the idle lock (ZT-S2): the cover with its passcode field, and the events that feed lib/idlelock.js.
import { h } from "./dom.js";
import { t } from "./i18n.js";
import { vault, saveNow, hasUnsaved, markSaved, status } from "./saved.js";
import { isDirty } from "./dirty.js";
import { replaceAnswers } from "./answers.js";
import { createIdleLock } from "./idlelock.js";

const CODES = ["bad", "format", "newer", "none", "unsupported", "io"];

export function initIdleLock() {
  let cover = null;
  let held = [];
  const lock = createIdleLock({
    now: () => Date.now(),
    vault, saveNow, hasUnsaved, isDirty,
    dropAnswers: () => replaceAnswers({}),
    restoreAnswers: (content) => { replaceAnswers(content.answers); markSaved(); status.openedSavedAt = content.savedAt || ""; },
    redraw: () => window.dispatchEvent(new HashChangeEvent("hashchange")),
    showCover: () => show(),
    hideCover: () => hide(),
  });

  function show() {
    const input = h("input", { class: "text-in", id: "idle-pass", type: "password", autocomplete: "current-password", spellcheck: "false", autocapitalize: "off" });
    const err = h("p", { class: "field-error", role: "alert" });
    const button = h("button", { type: "submit", class: "btn", id: "idle-go" }, t("idle.btn"));
    const form = h("form", { class: "panel", novalidate: true, onsubmit: async (e) => {
      e.preventDefault();
      err.textContent = ""; button.disabled = true;
      try { await lock.unlock(input.value); input.value = ""; }
      catch (x) { err.textContent = t("save.err." + (x && CODES.includes(x.code) ? x.code : "other")); input.value = ""; }
      finally { button.disabled = false; }
    } },
      h("label", { class: "field", for: "idle-pass" }, t("idle.label"), input), err, button);
    cover = h("div", { class: "idle-cover", id: "idle-cover", role: "dialog", "aria-modal": "true", "aria-labelledby": "idle-title" },
      h("div", { class: "idle-box" }, h("h1", { id: "idle-title", tabindex: "-1" }, t("idle.title")), h("p", {}, t("idle.text")), form));
    // Everything else on the page stops being readable or reachable while the cover is up.
    held = [...document.body.children].filter((el) => !el.hasAttribute("inert"));
    for (const el of held) el.setAttribute("inert", "");
    document.body.append(cover);
    input.focus({ preventScroll: true });
  }

  function hide() {
    if (cover) cover.remove();
    cover = null;
    for (const el of held) el.removeAttribute("inert");
    held = [];
    const heading = document.querySelector("#view h1");
    if (heading) heading.focus({ preventScroll: true });
  }

  const touch = () => lock.activity();
  for (const type of ["pointerdown", "keydown", "input", "touchstart", "wheel"]) document.addEventListener(type, touch, { capture: true, passive: true });
  const check = () => { lock.check(); };
  setInterval(check, 15000);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") check(); });
  window.addEventListener("pageshow", check);
  return lock;
}
