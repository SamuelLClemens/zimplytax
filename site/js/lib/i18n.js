// Words live in data/i18n/<lang>.json. A missing key shows the key itself,
// so a gap is visible in testing instead of an empty screen.
// English is always the default. Hebrew is used only when the address carries ?lang=he (a machine draft that
// no human tax reviewer has read yet, docs/hebrew.md). The browser language is never read.
let strings = {};
let lang = "en";

export const RTL_LANGS = ["he"];
export const LANGS = ["en", "he"];

// The language the address asks for: "he" only for an explicit ?lang=he, otherwise "en".
export function pickLang(search) {
  const v = new URLSearchParams(search || "").get("lang");
  return LANGS.includes(v) ? v : "en";
}

export function getLang() { return lang; }
export function isRtl() { return RTL_LANGS.includes(lang); }

export async function loadStrings(want = "en") {
  const res = await fetch(`data/i18n/${want}.json`);
  if (!res.ok) throw new Error(`strings ${want}: HTTP ${res.status}`);
  strings = await res.json();
  lang = want;
}

// For tests and tools that read the file themselves.
export function setStrings(obj, want = "en") { strings = obj; lang = want; }

// t("key") or t("key", { n: 3 }): every {n} in the text is replaced. A missing key shows the key.
export function t(key, params) {
  if (!Object.prototype.hasOwnProperty.call(strings, key)) return key;
  const text = strings[key];
  if (!params) return text;
  return text.replace(/\{(\w+)\}/g, (m, name) => (Object.prototype.hasOwnProperty.call(params, name) ? String(params[name]) : m));
}

// Whether a key exists (for optional texts).
export function has(key) { return Object.prototype.hasOwnProperty.call(strings, key); }
