// ZT-KEEP: the browser asks before a reload or a closed tab while something would be lost, and the next start can say
// that answers were not kept. Safari on a phone may skip the question, so the sentence after the reload matters there.
import { isDirty, onDirtyChange } from "./dirty.js";
import { hasUnsaved, onSavedChange } from "./saved.js";

// The only trace of unsaved answers is one yes or no in this tab's own history entry (never an answer, no storage).
// It is read once, before this page writes its own.
const KEY = "ztUnsaved";
const readMark = () => Boolean(history.state && history.state[KEY]);
export const lostAnswers = readMark();

let onPurpose = false;
const atRisk = () => hasUnsaved() || isDirty();
function ask(e) {
  if (onPurpose || !atRisk()) return;
  e.preventDefault();
  e.returnValue = "";   // older browsers show the question only with this
}

// The listener is attached only while it is needed: a page that always has one is kept out of the fast back button.
export function syncLeave() {
  const risk = atRisk();
  if (risk) window.addEventListener("beforeunload", ask); else window.removeEventListener("beforeunload", ask);
  const lost = hasUnsaved();   // answers only: a passcode typed and dropped is not "your earlier answers"
  if (readMark() !== lost) history.replaceState({ ...history.state, [KEY]: lost }, "");
}

// The person already said yes in the app (Update now, change language): do not ask the same thing twice.
export function leaveOnPurpose() {
  onPurpose = true;
  setTimeout(() => { onPurpose = false; }, 5000);   // the page is still here, so the load did not happen: ask again next time
}

export function watchLeave() {
  onDirtyChange(syncLeave);
  onSavedChange(syncLeave);
  syncLeave();
}
