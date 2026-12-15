// The app's one vault (IndexedDB) and its autosave. Autosave does nothing until the person has saved or
// unlocked with a passcode in this visit (the key lives only in memory), so nothing is written by default.
import { createVault } from "./vault.js";
import { idbBackend } from "./idb.js";
import { getAnswers, onAnswersChange } from "./answers.js";

// Deleting in one tab must stop every other tab from writing its copy back: they hear it here and drop their key.
const channel = typeof BroadcastChannel === "function" ? new BroadcastChannel("zimplytax-vault") : null;
export const vault = createVault(idbBackend, undefined, () => { if (channel) channel.postMessage({ type: "wiped" }); });
export const status = { lastSaved: null, failed: false, openedSavedAt: "" };   // openedSavedAt: shown on the review screen after an unlock (a render can run twice, so it is not cleared on show)

let timer = null;
if (channel) {
  channel.onmessage = (e) => {
    if (e.data && e.data.type === "wiped") { clearTimeout(timer); vault.lock(); }
  };
}
onAnswersChange(() => {
  if (!vault.isUnlocked()) return;
  clearTimeout(timer);
  timer = setTimeout(async () => {
    try { await vault.resave(getAnswers()); status.lastSaved = new Date(); status.failed = false; }
    catch (e) { status.failed = true; }
  }, 400);
});
