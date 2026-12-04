// Tests for the encrypted save (slice T8): round trip, wrong passcode, tampering, export and import,
// hostile input, migration. Fictional answers only; the passcodes below are throwaway test strings.
// Run: `node scripts/test_store.js` from the repo root. WebCrypto is needed for the encryption cases:
// plain `jsc -m` has none, so there only the pure cases run (and it says so). The same file runs in
// headless Chrome through scripts/verify_store.py, which is how it is run on this machine.
import { createVault, memoryBackend, cleanAnswers, migrate, checkPasscode, SCHEMA } from '../site/js/lib/vault.js';
import { VaultError, newSession, seal, KDF_ITERATIONS } from '../site/js/lib/crypto.js';

const isJsc = typeof read === 'function' && typeof process === 'undefined';
const out = (s) => (isJsc ? print(s) : console.log(s));
let failures = 0;
function check(name, cond, detail) {
  if (cond) out('PASS ' + name); else { failures++; out('FAIL ' + name + (detail ? ': ' + detail : '')); }
}
async function code(promise) {
  try { await promise; return 'no error'; } catch (e) { return e instanceof VaultError ? e.code : 'other:' + e; }
}
function codeSync(fn) {
  try { fn(); return 'no error'; } catch (e) { return e instanceof VaultError ? e.code : 'other:' + e; }
}

const PASS = 'correct horse 42';
const OTHER = 'wrong horse 4242';
const SECRET = 'Zed Fictional 0000';   // a marker that must never appear in stored bytes
const answers = {
  wages: 120000, wagesWithheld: 5000, filingStatus: 'single', hasChildren: false,
  usDays: ['2026-03-01', '2026-03-02'],
  banks: [{ name: SECRET, country: 'IL', maxBalance: 30000 }],
};

// ---- pure cases (no WebCrypto needed) ----
{
  const c = cleanAnswers(answers);
  check('clean: keeps typical answers', JSON.stringify(c) === JSON.stringify(answers));
  check('clean: returns a copy', c.banks !== answers.banks);
  check('clean: __proto__ key refused', codeSync(() => cleanAnswers(JSON.parse('{"__proto__":{"x":1}}'))) === 'format');
  check('clean: constructor key refused', codeSync(() => cleanAnswers({ constructor: 1 })) === 'format');
  check('clean: nested __proto__ refused', codeSync(() => cleanAnswers({ banks: [JSON.parse('{"__proto__":1}')] })) === 'format');
  check('clean: NaN refused', codeSync(() => cleanAnswers({ wages: NaN })) === 'format');
  check('clean: function refused', codeSync(() => cleanAnswers({ wages: () => 1 })) === 'format');
  check('clean: null refused', codeSync(() => cleanAnswers({ wages: null })) === 'format');
  check('clean: array refused as top level', codeSync(() => cleanAnswers([1])) === 'format');
  check('clean: huge string refused', codeSync(() => cleanAnswers({ note: 'x'.repeat(501) })) === 'format');
  check('clean: bad key name refused', codeSync(() => cleanAnswers({ 'a b': 1 })) === 'format');
  check('clean: too deep refused', codeSync(() => cleanAnswers({ a: [[[[1]]]] })) === 'format');
  check('migrate: schema 0 refused', codeSync(() => migrate({ schema: 0, answers: {} })) === 'format');
  check('migrate: missing schema refused', codeSync(() => migrate({ answers: {} })) === 'format');
  check('migrate: newer schema refused', codeSync(() => migrate({ schema: SCHEMA + 1, answers: {} })) === 'newer');
  check('migrate: current schema kept', migrate({ schema: SCHEMA, savedAt: 'x', answers: { wages: 1 } }).answers.wages === 1);
  check('passcode: short is weak', codeSync(() => checkPasscode('short')) === 'weak');
  check('passcode: mismatch caught', codeSync(() => checkPasscode(PASS, OTHER)) === 'mismatch');
  check('passcode: good passes', codeSync(() => checkPasscode(PASS, PASS)) === 'no error');
}

// ---- encryption cases ----
if (!(globalThis.crypto && globalThis.crypto.subtle)) {
  out('SKIP encryption cases: no WebCrypto in this runtime (use node 22 or scripts/verify_store.py)');
} else {
  const be = memoryBackend();
  const v = createVault(be, () => '2026-12-04T00:00:00.000Z');
  check('fresh: nothing saved', (await v.hasSaved()) === false);
  check('fresh: resave while locked writes nothing', (await v.resave(answers)) === false && (await v.hasSaved()) === false);
  check('save: weak passcode refused, nothing written', (await code(v.save('short', 'short', answers))) === 'weak' && !(await v.hasSaved()));
  check('save: mismatch refused, nothing written', (await code(v.save(PASS, OTHER, answers))) === 'mismatch' && !(await v.hasSaved()));
  await v.save(PASS, PASS, answers);
  check('save: stored and unlocked', (await v.hasSaved()) && v.isUnlocked());
  v.lock();
  check('lock: the key is forgotten', !v.isUnlocked());
  check('lock: a locked vault writes nothing', (await v.resave({ wages: 1 })) === false);
  check('lock: the saved copy is still there', await v.hasSaved());
  await v.unlock(PASS);
  check('lock: the passcode unlocks it again', v.isUnlocked());
  const dump = be._dump();
  check('stored bytes hide the answers', !dump.includes(SECRET) && !dump.includes('120000') && !dump.includes('Fictional'));
  check('stored bytes hide the passcode', !dump.includes(PASS));
  const env = JSON.parse(dump)[0][1];
  check('envelope fields', env.app === 'zimplytax' && env.v === 1 && env.kdf === 'PBKDF2-SHA256' && env.iter === KDF_ITERATIONS && !!env.salt && !!env.iv && !!env.ct);

  // Round trip on a fresh vault object (as after closing the tab).
  const v2 = createVault(be);
  check('reopened vault starts locked', !v2.isUnlocked());
  const got = await v2.unlock(PASS);
  check('round trip: answers equal', JSON.stringify(got.answers) === JSON.stringify(answers), JSON.stringify(got.answers));
  check('round trip: unlocked after', v2.isUnlocked());

  // Wrong passcode fails safely and leaves the save alone.
  const before = be._dump();
  const v3 = createVault(be);
  check('wrong passcode: bad', (await code(v3.unlock(OTHER))) === 'bad');
  check('wrong passcode: stays locked', !v3.isUnlocked());
  check('wrong passcode: save untouched', be._dump() === before);
  check('wrong passcode: empty passcode bad', (await code(v3.unlock(''))) === 'bad');

  // Fresh nonce on every save, and the saved data changes.
  const iv1 = JSON.parse(be._dump())[0][1].iv;
  await v2.resave({ ...answers, wages: 130000 });
  const e2 = JSON.parse(be._dump())[0][1];
  check('resave: new nonce', e2.iv !== iv1);
  check('resave: new content', (await createVault(be).unlock(PASS)).answers.wages === 130000);

  // Tampering: every field of the envelope is covered.
  async function tampered(mutate) {
    const b = memoryBackend();
    const tv = createVault(b);
    await tv.save(PASS, PASS, answers);
    const e = JSON.parse(JSON.stringify(JSON.parse(b._dump())[0][1]));
    mutate(e);
    await b.put('answers', e);
    return code(createVault(b).unlock(PASS));
  }
  const flip = (s) => { const c = s[10] === 'A' ? 'B' : 'A'; return s.slice(0, 10) + c + s.slice(11); };
  check('tamper: ciphertext byte -> bad', (await tampered((e) => { e.ct = flip(e.ct); })) === 'bad');
  check('tamper: nonce -> bad', (await tampered((e) => { e.iv = flip(e.iv); })) === 'bad');
  check('tamper: salt -> bad', (await tampered((e) => { e.salt = flip(e.salt); })) === 'bad');
  check('tamper: iteration count -> bad', (await tampered((e) => { e.iter = e.iter + 1; })) === 'bad');
  check('tamper: iterations too low -> format', (await tampered((e) => { e.iter = 1; })) === 'format');
  check('tamper: iterations absurd -> format (no freeze)', (await tampered((e) => { e.iter = 4000000000; })) === 'format');
  check('tamper: iterations not a number -> format', (await tampered((e) => { e.iter = '600000'; })) === 'format');
  check('tamper: short salt -> format', (await tampered((e) => { e.salt = e.salt.slice(0, 8); })) === 'format');
  check('tamper: bad base64 -> format', (await tampered((e) => { e.ct = '***'; })) === 'format');
  check('tamper: truncated ciphertext -> bad or format', ['bad', 'format'].includes(await tampered((e) => { e.ct = e.ct.slice(0, 24); })));
  check('tamper: other app -> format', (await tampered((e) => { e.app = 'other'; })) === 'format');
  check('tamper: newer format -> newer', (await tampered((e) => { e.v = 2; })) === 'newer');
  check('tamper: v 0 -> format', (await tampered((e) => { e.v = 0; })) === 'format');

  // Newer content schema inside a valid envelope is refused, not guessed at.
  {
    const b = memoryBackend();
    const sess = await newSession(PASS);
    await b.put('answers', await seal(sess, { schema: SCHEMA + 1, savedAt: 'x', answers: { wages: 1 } }));
    check('newer content schema -> newer', (await code(createVault(b).unlock(PASS))) === 'newer');
    await b.put('answers', await seal(sess, { schema: SCHEMA, savedAt: 'x', answers: JSON.parse('{"__proto__":{"polluted":1}}') }));
    check('hostile content -> format', (await code(createVault(b).unlock(PASS))) === 'format');
    check('no prototype pollution', ({}).polluted === undefined);
    await b.put('answers', await seal(sess, 'just a string'));
    check('non-object content -> format', (await code(createVault(b).unlock(PASS))) === 'format');
  }

  // Export and import on a fresh profile.
  const text = await v2.exportText(OTHER, OTHER, answers);
  check('export: is JSON text without the answers', typeof text === 'string' && !text.includes(SECRET) && !text.includes(OTHER));
  check('export: weak passcode refused', (await code(v2.exportText('short', 'short', answers))) === 'weak');
  check('export: mismatch refused', (await code(v2.exportText(OTHER, PASS, answers))) === 'mismatch');
  const fresh = createVault(memoryBackend());
  check('import: fresh profile has nothing', !(await fresh.hasSaved()));
  const imp = await fresh.importText(text, OTHER);
  check('import: answers equal', JSON.stringify(imp.answers) === JSON.stringify(answers));
  check('import: does not write a save by itself', !(await fresh.hasSaved()));
  check('import: does not unlock the vault (no autosave)', !fresh.isUnlocked());
  check('import: wrong passcode bad', (await code(createVault(memoryBackend()).importText(text, PASS))) === 'bad');
  check('import: garbage text -> format', (await code(fresh.importText('not json', OTHER))) === 'format');
  check('import: array text -> format', (await code(fresh.importText('[1,2]', OTHER))) === 'format');
  check('import: empty object -> format', (await code(fresh.importText('{}', OTHER))) === 'format');
  check('import: huge text -> format', (await code(fresh.importText('x'.repeat(2100000), OTHER))) === 'format');
  check('import: non-string -> format', (await code(fresh.importText(null, OTHER))) === 'format');


  // Writes are serialised: the last call is the stored copy, even when they overlap.
  {
    const b = memoryBackend();
    const sv = createVault(b);
    await sv.save(PASS, PASS, { wages: 1 });
    await Promise.all([sv.resave({ wages: 2 }), sv.resave({ wages: 3 }), sv.resave({ wages: 4 })]);
    check('overlapping saves: last call wins', (await createVault(b).unlock(PASS)).answers.wages === 4);
    // A failed read must not look like "nothing saved".
    const broken = { get: async () => { throw new VaultError('io', 'x'); }, put: async () => {}, wipe: async () => {} };
    check('unreadable store is an error, not "empty"', (await code(createVault(broken).hasSaved())) === 'io');
    const noIdb = { get: async () => { throw new VaultError('unsupported', 'x'); }, put: async () => {}, wipe: async () => {} };
    check('no IndexedDB means nothing saved', (await createVault(noIdb).hasSaved()) === false);
    // Delete tells other tabs, drops the key, and waits for a write in flight.
    let wiped = 0;
    const wb = memoryBackend();
    const wv = createVault(wb, undefined, () => { wiped++; });
    await wv.save(PASS, PASS, { wages: 1 });
    const pending = wv.resave({ wages: 2 });
    await wv.deleteAll(); await pending;
    check('delete: other tabs are told once', wiped === 1);
    check('delete: a write in flight cannot land after it', !(await wv.hasSaved()) && !wv.isUnlocked());
    check('delete: a locked vault cannot write', (await wv.resave({ wages: 9 })) === false && !(await wv.hasSaved()));
  }

  // Delete everything.
  await v2.deleteAll();
  check('delete: gone', !(await createVault(be).hasSaved()) && !v2.isUnlocked());
  check('delete: nothing left to unlock', (await code(createVault(be).unlock(PASS))) === 'none');
}

out(failures === 0 ? 'ALL PASS' : failures + ' FAILED');
if (typeof process !== 'undefined' && failures) process.exitCode = 1;
