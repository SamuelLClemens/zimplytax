// Tests for the Form 8938 filing check. Fictional accounts only.
// Run: `node scripts/test_form8938.js` or `jsc -m scripts/test_form8938.js` from the repo root.
import { form8938Check, livesAbroad } from '../site/js/tax/form8938.js';

const isJsc = typeof read === 'function' && typeof process === 'undefined';
const fs = isJsc ? null : await import('node:fs');
const out = (s) => (isJsc ? print(s) : console.log(s));
function readText(path) {
  for (const p of ['', '../']) {
    try { return isJsc ? read(p + path) : fs.readFileSync(p + path, 'utf8'); } catch (e) { /* next */ }
  }
  throw new Error('Cannot read ' + path + ' (run from the repo root)');
}
const figures = JSON.parse(readText('site/data/tax-2026.json'));
let failures = 0;
function check(name, cond, detail) {
  if (cond) out('PASS ' + name); else { failures++; out('FAIL ' + name + (detail ? ': ' + detail : '')); }
}
const acc = (...v) => v.map((x, i) => ({ name: 'Bank ' + i, country: 'Israel', maxBalance: x }));
const run = (a, st, abroad) => form8938Check(a, st, abroad, figures);

// 1. Every figure has a source and the expected value (IRS instructions, 11/2021 edition).
for (const [grp, want] of [['form8938Abroad', [200000, 300000, 400000, 600000, 200000, 300000]], ['form8938US', [50000, 75000, 100000, 150000, 50000, 75000]]]) {
  const keys = ['unmarriedYearEnd', 'unmarriedAnyTime', 'mfjYearEnd', 'mfjAnyTime', 'mfsYearEnd', 'mfsAnyTime'];
  check(grp + ' values', keys.every((k, i) => figures[grp][k].value === want[i]));
  check(grp + ' sources', keys.every((k) => /^https:\/\/www\.irs\.gov\//.test(figures[grp][k].source)));
}

// 2. Abroad thresholds by status, at the boundary (the law says "more than").
check('single abroad, exactly 200000 is not needed', run(acc(200000), 'single', true).verdict === 'notNeeded');
check('single abroad, 200001 is check', run(acc(200001), 'single', true).verdict === 'check');
check('mfj abroad, 400000 not needed, 400001 check', run(acc(400000), 'mfj', true).verdict === 'notNeeded' && run(acc(400001), 'mfj', true).verdict === 'check');
check('mfs abroad uses the single limit', run(acc(200001), 'mfs', true).verdict === 'check' && run(acc(200000), 'mfs', true).verdict === 'notNeeded');
check('limits reported for mfj abroad', run(acc(1), 'mfj', true).yearEnd === 400000 && run(acc(1), 'mfj', true).anyTime === 600000);

// 3. US thresholds when the person does not live abroad.
check('single in US, 50000 not needed, 50001 check', run(acc(50000), 'single', false).verdict === 'notNeeded' && run(acc(50001), 'single', false).verdict === 'check');
check('mfj in US, 100001 check', run(acc(100001), 'mfj', false).verdict === 'check');
check('same sum is not needed abroad but check in the US', run(acc(150000), 'single', true).verdict === 'notNeeded' && run(acc(150000), 'single', false).verdict === 'check');

// 4. Sums, empty and bad input. Several accounts add up; no accounts is not needed.
check('accounts add up', run(acc(120000, 90000), 'single', true).total === 210000 && run(acc(120000, 90000), 'single', true).verdict === 'check');
check('no accounts', run([], 'single', false).verdict === 'notNeeded' && run(undefined, 'single', false).total === 0);
check('bad balances count as zero', run([{ maxBalance: NaN }, null, { maxBalance: 'x' }], 'single', false).total === 0);
check('unknown status uses the single limit', run(acc(60000), undefined, false).verdict === 'check');

// 5. Abroad means a foreign tax home and a passed test.
check('livesAbroad', livesAbroad(true, 'bfr') && livesAbroad(true, 'ppt') && !livesAbroad(true, 'none') && !livesAbroad(false, 'bfr') && !livesAbroad(undefined, 'bfr'));

out(failures === 0 ? 'ALL PASS' : failures + ' FAILED');
if (failures) { if (isJsc) throw new Error('failures'); else process.exit(1); }
