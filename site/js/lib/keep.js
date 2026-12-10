// Keeping saved answers from being deleted by the browser. Pure helpers plus one small async call.
// No DOM, no storage of our own, no network: it only asks the browser's own storage API.
// Safari may delete a website's saved data after 7 days of Safari use without a visit (ESTIMATED,
// docs/unlock-design.md F10). navigator.storage.persist() asks the browser not to evict the data under
// storage pressure (F11); whether it also lifts the 7-day rule in Safari is unknown, so the page never
// promises it. The backup file is the real protection.

import { t } from "./i18n.js";

// "safari-tab": Safari in a tab (iPhone, iPad or Mac). "installed": added to the Home Screen or installed.
// "other": any other browser. UA sniffing is only used to choose advice text, never to switch behaviour on or off.
export function browserKind(nav, standalone) {
  const ua = String((nav && nav.userAgent) || "");
  if (standalone || (nav && nav.standalone === true)) return "installed";
  const safari = /Safari\//.test(ua) && !/(Chrome|Chromium|CriOS|FxiOS|EdgiOS|EdgA|Edg\/|OPR|OPiOS|SamsungBrowser|Android)/.test(ua);
  return safari ? "safari-tab" : "other";
}

// Asks the browser to keep this site's data. Returns "granted", "denied", "unsupported" or "error". Never throws.
export async function requestPersist(storage) {
  try {
    if (!storage || typeof storage.persist !== "function") return "unsupported";
    if (typeof storage.persisted === "function" && (await storage.persisted())) return "granted";
    return (await storage.persist()) ? "granted" : "denied";
  } catch (e) { return "error"; }
}


// The words live in the strings file (keep.*). Functions, so they follow the page language.
export const keepTitle = () => t("keep.title");
export const keepSafari = () => t("keep.safari");
export const keepFormsIntro = () => t("keep.forms_intro");
export const keepFormsButton = () => t("keep.forms_button");

export function keepAdvice(kind) {
  return { title: keepTitle(), intro: t("keep.intro"), extra: kind === "safari-tab" ? keepSafari() : "" };
}

// The forms screen offers the same backup file (slice ZT-PY1). No new storage: the button only opens the save screen.
