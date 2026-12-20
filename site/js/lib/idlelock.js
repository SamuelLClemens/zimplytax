// Idle lock (ZT-S2, owner decision 2026-12-20). A saved file that was opened in this visit locks by itself after
// 10 minutes without a tap, key or typing, or after the tab was hidden that long. Order of events, so nothing typed is lost:
//   1. the screen is covered at once (nothing is readable, the page behind it is inert);
//   2. the latest answers are written to the saved copy (saveNow);
//   3. only when that worked: the key is forgotten and, when no typed text is waiting, the answers are dropped from memory;
//   4. the passcode on the cover brings the answers back and the same screen is drawn again.
// If the write fails, the key and the answers stay (behind the cover) and the write is tried again on the next tick.
// The core takes its dependencies as arguments, so a test can run it with a fake clock and no page.
export const IDLE_MS = 10 * 60 * 1000;
const TICK_MS = 15000;

export function createIdleLock(d) {
  const idleMs = d.idleMs || IDLE_MS;
  let last = d.now();
  let covered = false;      // the cover is up
  let wiped = false;        // the key and the answers were dropped; the saved copy holds them
  let busy = null;

  const state = () => ({ covered, wiped });

  function activity() { if (!covered) last = d.now(); }

  // Writes, then forgets. Safe to call again and again: one run at a time, and it does nothing once the key is gone.
  function settle() {
    if (busy) return busy;
    busy = (async () => {
      try {
        if (!d.vault.isUnlocked()) return;
        await d.saveNow();
        if (d.hasUnsaved()) return;           // the write failed: keep everything, try again on the next tick
        const typed = d.isDirty();            // text typed on the screen that is not an answer yet cannot be dropped
        d.vault.lock();
        if (!typed) { d.dropAnswers(); wiped = true; }
      } catch (e) { /* keep the key and the answers; the next tick tries again */ }
      finally { busy = null; }
    })();
    return busy;
  }

  function cover() {
    if (!covered) { covered = true; d.showCover(); }
    return settle();
  }

  // Called on a timer, when the tab becomes visible, and after a page restore.
  function check() {
    if (covered) return settle();
    if (!d.vault.isUnlocked()) return Promise.resolve();
    if (d.now() - last >= idleMs) return cover();
    return Promise.resolve();
  }

  // Opens the saved copy again from the cover. Throws the vault's error for a wrong passcode.
  async function unlock(passcode) {
    if (busy) await busy;
    let content;
    try { content = await d.vault.unlock(passcode); }
    catch (e) {
      if (e && e.code === "none") { finish(false); }   // the saved copy was deleted elsewhere: nothing to open, go on
      throw e;
    }
    if (wiped) d.restoreAnswers(content);
    finish(wiped);
  }

  function finish(redraw) {
    const was = wiped;
    covered = false; wiped = false; last = d.now();
    d.hideCover();
    if (redraw || was) d.redraw();
    else d.saveNow();                       // answers stayed in memory: store any newer ones now the key is back
  }

  return { activity, check, cover, unlock, state, _settle: settle };
}
