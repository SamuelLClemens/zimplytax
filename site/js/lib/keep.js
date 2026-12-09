// Keeping saved answers from being deleted by the browser. Pure helpers plus one small async call.
// No DOM, no storage of our own, no network: it only asks the browser's own storage API.
// Safari may delete a website's saved data after 7 days of Safari use without a visit (ESTIMATED,
// docs/unlock-design.md F10). navigator.storage.persist() asks the browser not to evict the data under
// storage pressure (F11); whether it also lifts the 7-day rule in Safari is unknown, so the page never
// promises it. The backup file is the real protection.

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

export const KEEP_TITLE = "Keep this file for next year";
export const KEEP_INTRO = "The copy on this device can be lost, for example if you clear your browser data or change phones. A backup file is the safe way to keep your answers for next year. Download it, then keep it somewhere you trust. Only your passcode opens it.";
export const KEEP_SAFARI = "In a Safari tab, Safari may delete this saved copy if you do not visit this page for about 7 days. Adding this page to your Home Screen avoids that. A backup file is safer still.";

export function keepAdvice(kind) {
  return { title: KEEP_TITLE, intro: KEEP_INTRO, extra: kind === "safari-tab" ? KEEP_SAFARI : "" };
}

// The forms screen offers the same backup file (slice ZT-PY1). No new storage: the button only opens the save screen.
export const KEEP_FORMS_INTRO = "When you are done, keep a backup file of your answers for next year. It is locked with your passcode, it stays on your own device, and nothing is sent anywhere. You choose what to keep next year. Remember your passcode: I cannot reset it, and without it the file cannot be opened.";
export const KEEP_FORMS_BUTTON = "Download my backup file";
