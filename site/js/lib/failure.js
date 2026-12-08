// Plain-words description of a failure, with no raw error text. Pure: no DOM, no storage, no network.
// kind: "load" (a file did not arrive), "calc" (the numbers could not be worked out), "save" (storage failed),
// anything else is "other". The same three promises are always made: what failed, that the entries are kept,
// and what to do next. The raw error never reaches the person (it may hold file names or inner details).

export const KINDS = ["load", "calc", "save", "other"];

const TEXT = {
  load: {
    title: "I could not load this page",
    what: "A file this page needs did not arrive. This often happens when the connection drops.",
    next: ["Check your connection, then tap Try again.", "If it keeps happening, reload the page in a minute."],
  },
  calc: {
    title: "I could not work out your tax",
    what: "One of your answers does not fit what I expected, so the numbers did not come out.",
    next: ["Tap Check my answers and look for anything that seems odd.", "Then come back to the result."],
  },
  save: {
    title: "I could not save on this device",
    what: "This browser would not let me write or read the saved copy.",
    next: ["Try again, or download a backup file instead.", "A backup file does not need this browser storage."],
  },
  other: {
    title: "Something went wrong",
    what: "This page did not open the way it should.",
    next: ["Tap Try again.", "If it still fails, go back to the start. Your answers stay on this screen."],
  },
};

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
  const t = TEXT[kind];
  return {
    kind,
    title: t.title,
    what: t.what,
    kept: "Your answers are kept. Nothing you typed was lost or sent anywhere.",
    next: t.next.slice(),
  };
}
