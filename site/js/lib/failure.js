// Plain-words description of a failure, with no raw error text. Pure: no DOM, no storage, no network.
// kind: "load" (a file did not arrive), "calc" (the numbers could not be worked out), "save" (storage failed),
// anything else is "other". The same three promises are always made: what failed, that the entries are kept,
// and what to do next. The raw error never reaches the person (it may hold file names or inner details).

import { t } from "./i18n.js";

export const KINDS = ["load", "calc", "save", "other"];

// The words live in the strings file under failure.<kind>.title, .what, .next1, .next2 and failure.kept.
const NEXT_COUNT = 2;

// Sorts an error into a kind. An explicit kind on the error (err.failureKind) wins; the rest is by name and message.
export function classify(err, hint) {
  if (hint && KINDS.includes(hint)) return hint;
  if (err && KINDS.includes(err.failureKind)) return err.failureKind;
  const msg = String((err && err.message) || "");
  if (err && (err.name === "TypeError" && /fetch|network|load/i.test(msg))) return "load";
  if (/HTTP \d{3}|\.json|Failed to fetch|NetworkError|Load failed/i.test(msg)) return "load";
  if (err && (err.name === "SyntaxError")) return "load";   // a data file that arrived broken
  return "other";
}

export function describeFailure(err, hint) {
  const kind = classify(err, hint);
  const next = [];
  for (let i = 1; i <= NEXT_COUNT; i++) next.push(t("failure." + kind + ".next" + i));
  return {
    kind,
    title: t("failure." + kind + ".title"),
    what: t("failure." + kind + ".what"),
    kept: t("failure.kept"),
    next,
  };
}
