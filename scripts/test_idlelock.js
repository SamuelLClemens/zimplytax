// ZT-S2: the idle lock core (site/js/lib/idlelock.js) with a fake clock, an in-memory vault and invented answers.
// Proves: it locks only after 10 idle minutes and only an opened save; the latest answers are written before the key is
// forgotten; answers leave memory only when stored; a failed write keeps everything; typed text is never dropped;
// a wrong passcode keeps the cover; the right one restores everything. Run: node scripts/test_idlelock.js
import { createVault, memoryBackend } from '../site/js/lib/vault.js';
import { createIdleLock, IDLE_MS } from '../site/js/lib/idlelock.js';

let failures = 0;
const check = (name, cond) => { if (cond) console.log('PASS ' + name); else { failures++; console.log('FAIL ' + name); } };
const PASS = 'idle test passcode one';
const MIN = 60 * 1000;
check('the idle time is 10 minutes', IDLE_MS === 10 * MIN);

async function rig(opts = {}) {
  const base = memoryBackend();
  let failPut = false;
  const be = { get: (k) => base.get(k), put: async (k, v) => { if (failPut) throw new Error('disk'); return base.put(k, v); }, del: base.del, wipe: base.wipe };
  const vault = createVault(be);
  const answers = { wages: 100000, filingStatus: 'single' };
  await vault.save(PASS, PASS, answers);
  let clock = 0, rev = 0, savedRev = 0, dirty = false, covered = 0, uncovered = 0, redraws = 0;
  const api = {
    answers, vault, be, base,
    advance: (ms) => { clock += ms; },
    setAnswer: (k, v) => { answers[k] = v; rev++; },
    typed: (b) => { dirty = b; },
    failWrites: (b) => { failPut = b; },
    counts: () => ({ covered, uncovered, redraws }),
  };
  const lock = createIdleLock({
    now: () => clock, vault,
    saveNow: async () => { if (rev === savedRev) return; const at = rev; try { if (await vault.resave(answers)) savedRev = at; } catch (e) { /* failed */ } },
    hasUnsaved: () => rev !== savedRev && Object.keys(answers).length > 0,
    isDirty: () => dirty,
    dropAnswers: () => { for (const k of Object.keys(answers)) delete answers[k]; rev++; },
    restoreAnswers: (c) => { for (const k of Object.keys(answers)) delete answers[k]; Object.assign(answers, c.answers); rev++; savedRev = rev; },
    redraw: () => { redraws++; },
    showCover: () => { covered++; }, hideCover: () => { uncovered++; },
  });
  api.lock = lock;
  vault.lock();
  if (opts.unlocked !== false) { await vault.unlock(PASS); }
  return api;
}

{ // a locked or never-opened save is not touched
  const r = await rig({ unlocked: false });
  r.advance(60 * MIN); await r.lock.check();
  check('no cover when no saved file is open', r.counts().covered === 0);
}
{ // activity moves the deadline
  const r = await rig();
  r.advance(9 * MIN); await r.lock.check(); check('9 idle minutes: still open', r.counts().covered === 0 && r.vault.isUnlocked());
  r.lock.activity(); r.advance(9 * MIN); await r.lock.check(); check('activity resets the clock: 9 more minutes still open', r.counts().covered === 0);
  r.advance(1 * MIN); await r.lock.check();
  check('10 idle minutes: covered at once, key forgotten, answers dropped from memory', r.counts().covered === 1 && !r.vault.isUnlocked() && Object.keys(r.answers).length === 0);
  const text = await r.base.get('answers');
  check('the saved copy still holds the answers (it is encrypted, not read here)', !!text && !JSON.stringify(text).includes('wages'));
  r.lock.activity(); r.advance(1); await r.lock.check();
  check('activity does not uncover: only the passcode does', r.counts().covered === 1 && r.counts().uncovered === 0);
  const bad = await r.lock.unlock('not the passcode abc').then(() => 'opened', (e) => e.code);
  check('wrong passcode: refused, still covered, answers still out of memory', bad === 'bad' && r.counts().uncovered === 0 && Object.keys(r.answers).length === 0);
  await r.lock.unlock(PASS);
  check('right passcode: covered no more, answers back, screen drawn again', r.counts().uncovered === 1 && r.answers.wages === 100000 && r.answers.filingStatus === 'single' && r.counts().redraws === 1 && r.vault.isUnlocked());
}
{ // hidden for a long time: same clock, one check when the tab shows again
  const r = await rig();
  r.advance(45 * MIN); await r.lock.check();
  check('tab hidden 45 minutes then shown: covered before anything is readable', r.counts().covered === 1 && !r.vault.isUnlocked());
}
{ // the newest change is written first
  const r = await rig();
  r.setAnswer('wages', 123456);          // changed, autosave not yet run
  r.advance(11 * MIN); await r.lock.check();
  await r.lock.unlock(PASS);
  check('a change waiting for autosave is stored before locking', r.answers.wages === 123456);
}
{ // a failed write keeps the key and the answers, and it is tried again
  const r = await rig();
  r.setAnswer('wages', 222222); r.failWrites(true);
  r.advance(11 * MIN); await r.lock.check();
  check('write failed: covered, but key and answers are kept', r.counts().covered === 1 && r.vault.isUnlocked() && r.answers.wages === 222222);
  r.failWrites(false); await r.lock.check();
  check('write works again: the next check stores, locks and drops', !r.vault.isUnlocked() && Object.keys(r.answers).length === 0);
  await r.lock.unlock(PASS);
  check('nothing was lost across the failed write', r.answers.wages === 222222);
}
{ // text typed and not an answer yet: the key is forgotten, the screen content stays, nothing is lost
  const r = await rig();
  r.setAnswer('wages', 333333); r.typed(true);
  r.advance(11 * MIN); await r.lock.check();
  check('typed text waiting: key forgotten, answers kept in memory', !r.vault.isUnlocked() && r.answers.wages === 333333 && r.counts().covered === 1);
  await r.lock.unlock(PASS);
  check('after unlock the in-memory answers win (no redraw, nothing replaced)', r.answers.wages === 333333 && r.counts().redraws === 0);
  const again = createVault(r.be); const c = await again.unlock(PASS);
  check('and they are stored again once the key is back', c.answers.wages === 333333);
}
console.log(failures === 0 ? 'ALL PASS' : failures + ' FAILED');
if (failures) process.exitCode = 1;
