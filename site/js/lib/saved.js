// The app's one vault (IndexedDB) and its autosave. Autosave does nothing until the person has saved or
// unlocked with a passcode in this visit (the key lives only in memory), so nothing is written by default.
import { createVault } from "./vault.js";
import { idbBackend } from "./idb.js";
import { getAnswers, onAnswersChange } from "./answers.js";

// Deleting in one tab must stop every other tab from writing its copy back: they hear it here and drop their key.
const channel = typeof BroadcastChannel === "function" ? new BroadcastChannel("zimplytax-vault") : null;
export const vault = createVault(idbBackend, undefined, () => { if (channel) channel.postMessage({ type: "wiped" }); });
export const status = { lastSaved: null, failed: false, openedSavedAt: "" };   // openedSavedAt: shown on the review screen after an unlock (a render can run twice, so it is not cleared on show)

// Every change of an answer raises `rev`; a finished save records the rev it stored. The two differ while something
// on screen is not in the saved copy: nothing saved yet, autosave still waiting or failed, or a backup file opened.
let rev = 0;
let savedRev = 0;
const listeners = [];
const tell = () => { for (const fn of listeners) fn(); };
export function onSavedChange(fn) { listeners.push(fn); }
export const revision = () => rev;
export function markSaved(at = rev) { savedRev = at; status.lastSaved = new Date(); status.failed = false; tell(); }
export const hasUnsaved = () => rev !== savedRev && Object.keys(getAnswers()).length > 0;

let timer = null;
if (channel) {
  channel.onmessage = (e) => {
    if (e.data && e.data.type === "wiped") { clearTimeout(timer); vault.lock(); savedRev = -1; tell(); }   // the saved copy is gone, so these answers are unsaved again
  };
}

// Writes the newest answers now. Used by the autosave timer and before a lock, so the last change is never left behind.
export async function saveNow() {
  clearTimeout(timer);
  if (rev === savedRev) return;   // the saved copy is already the newest one
  const at = rev;
  try { if (await vault.resave(getAnswers())) markSaved(at); }
  catch (e) { status.failed = true; }
}

onAnswersChange(() => {
  rev++;
  tell();
  if (!vault.isUnlocked()) return;
  clearTimeout(timer);
  timer = setTimeout(saveNow, 400);
});
