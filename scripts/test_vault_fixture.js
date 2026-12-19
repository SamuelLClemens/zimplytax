// Vault migration fixture (ZT-D5). scripts/fixtures/vault-schema1.json is a saved copy frozen at content schema 1.
// It must still open with the current code, whatever SCHEMA is by then, and every schema below SCHEMA must have
// a migration step. Invented answers and a throwaway passcode only. Run: node scripts/test_vault_fixture.js
import { readFileSync } from 'node:fs';
import { createVault, memoryBackend, migrate, SCHEMA } from '../site/js/lib/vault.js';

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
check('wrong passcode still refused', await v.unlock('fixture passcode two').then(() => false, (e) => e.code === 'bad'));
console.log(failures === 0 ? 'ALL PASS' : failures + ' FAILED');
if (failures) process.exitCode = 1;
