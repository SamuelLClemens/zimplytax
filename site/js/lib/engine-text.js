// Turns what the tax engine returns (codes, keys and numbers) into words in the page language.
// The engine itself holds no words and imports nothing from here. Amounts stay in US format in every language.
import { t } from "./i18n.js";

export const money = (n) => (n < 0 ? "-$" : "$") + Math.abs(n).toLocaleString("en-US");

export const flagText = (f) => t("flag." + f.code);
export const optionLabel = (o) => t(o.labelKey);
export const optionReason = (o) => t(o.reasonKey);

// explanation entries are { key, params }: params.label is an option key (translated here), params.amount a number.
export function explainText(e) {
  const params = {};
  for (const [name, value] of Object.entries(e.params || {})) {
    params[name] = name === "label" ? t(value) : name === "amount" ? money(value) : value;
  }
  return t(e.key, params);
}
