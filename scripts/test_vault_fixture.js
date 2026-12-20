// Vault migration fixture (ZT-D5). scripts/fixtures/vault-schema1.json is a saved copy frozen at content schema 1.
// It must still open with the current code, whatever SCHEMA is by then, and every schema below SCHEMA must have
// a migration step. Invented answers and a throwaway passcode only. Run: node scripts/test_vault_fixture.js
import { readFileSync } from 'node:fs';
import { createVault, memoryBackend, migrate, SCHEMA } from '../site/js/lib/vault.js';
import { KDF_ITERATIONS } from '../site/js/lib/crypto.js';

const fixture = JSON.parse(readFileSync(new URL('./fixtures/vault-schema1.json', import.meta.url), 'utf8'));
const PASS = 'fixture passcode one';
let failures = 0;
const check = (name, cond) => { if (cond) console.log('PASS ' + name); else { failures++; console.log('FAIL ' + name); } };

const be = memoryBackend();
await be.put('answers', fixture.envelope);
const v = createVault(be);
const got = await v.unlock(PASS);
check('schema 1 fixture opens with the current code', got && got.answers && got.answers.wages === 100000);
check('fixture keeps every answer', JSON.stringify(got.answers) === JSON.stringify({ wages: 100000, filingStatus: 'single', hasChildren: false, usDays: ['2026-03-01'] }));
check('fixture comes out at the current schema', got.schema === SCHEMA);
check('every older schema migrates to the current one', (() => {
  try { for (let n = 1; n <= SCHEMA; n++) migrate({ schema: n, savedAt: '', answers: {} }); return true; } catch (e) { return false; }
})());
check('fixture was made at an older iteration count than new saves use', fixture.envelope.iter < KDF_ITERATIONS);
check('opening an older save stores it again at the current count (upgrade, nothing lost)', (await be.get('answers')).iter === KDF_ITERATIONS);
const again = createVault(be);
check('the upgraded copy opens with the same passcode and holds the same answers', JSON.stringify((await again.unlock(PASS)).answers) === JSON.stringify(got.answers));
{
  // The upgrade is best effort: a store that refuses the write must not stop the old save from opening or lose it.
  const base = memoryBackend();
  await base.put('answers', fixture.envelope);
  const refusing = { get: (k) => base.get(k), put: async () => { throw new Error('disk full'); }, del: base.del, wipe: base.wipe };
  const v2 = createVault(refusing);
  const r = await v2.unlock(PASS);
  check('upgrade failure: the old save still opens', r.answers.wages === 100000 && v2.isUnlocked());
  check('upgrade failure: the old copy is untouched', (await base.get('answers')).iter === fixture.envelope.iter);
}
check('wrong passcode still refused', await v.unlock('fixture passcode two').then(() => false, (e) => e.code === 'bad'));
console.log(failures === 0 ? 'ALL PASS' : failures + ' FAILED');
if (failures) process.exitCode = 1;
