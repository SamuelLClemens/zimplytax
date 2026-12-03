// Words live in data/i18n/<lang>.json. A missing key shows the key itself,
// so a gap is visible in testing instead of an empty screen.
let strings = {};

export async function loadStrings(lang = "en") {
  const res = await fetch(`data/i18n/${lang}.json`);
  if (!res.ok) throw new Error(`strings ${lang}: HTTP ${res.status}`);
  strings = await res.json();
}

export function t(key) {
  return Object.prototype.hasOwnProperty.call(strings, key) ? strings[key] : key;
}
