// Golden tests for the Form 2555 module (slice T3). Fictional taxpayers only.
// Every expected value is hand-calculated from the 2026 Form 2555 and its
// instructions (derivations in the comments).
// Run: `jsc -m scripts/test_feie.js` or `node scripts/test_feie.js` from the repo root.

import { computeForm2555 } from '../site/js/tax/feie.js';
import { computeReturn } from '../site/js/tax/federal.js';

const isJsc = typeof read === 'function' && typeof process === 'undefined';
const fs = isJsc ? null : await import('node:fs');
const out = (s) => (isJsc ? print(s) : console.log(s));
let prefix = '';
function readText(path) {
  for (const p of ['', '../']) {
    try {
      const t = isJsc ? read(p + path) : fs.readFileSync(p + path, 'utf8');
      prefix = p;
      return t;
    } catch (e) { /* try next */ }
  }
  throw new Error('Cannot read ' + path + ' (run from the repo root)');
}
const figures = JSON.parse(readText('site/data/tax-2026.json'));

const BASE = { taxHomeForeign: true, test: 'bfr', qualifyingDays: 365, totalWorkdays: 260, foreignWorkdays: 260 };

const CASES = [
  {
    id: 'g1 remote all year, no housing',
    // wages 120,000 all foreign: 27 = 120,000; 40 = 132,900 x 1.000; 41 = 120,000; 42 = 120,000; 45 = 120,000.
    input: { ...BASE, wages: 120000 },
    expected: { qualified: true, foreignEarnedIncome: 120000, usSourceWages: 0, 'lines.40': 132900, 'lines.42': 120000, 'lines.45': 120000, excludedForeignEarnedIncome: 120000 }
  },
  {
    id: 'g2 partly in the US (50 of 250 days)',
    // 150,000 x 200/250 = 120,000 foreign; 30,000 US-source stays taxable. 42 = min(132,900, 120,000).
    input: { ...BASE, wages: 150000, totalWorkdays: 250, foreignWorkdays: 200 },
    expected: { qualified: true, foreignEarnedIncome: 120000, usSourceWages: 30000, 'lines.42': 120000, excludedForeignEarnedIncome: 120000 }
  },
  {
    id: 'g3 failed physical presence test (320 days)',
    // 320 < 330 full days: not qualified, nothing excluded.
    input: { ...BASE, test: 'ppt', periodDays: 365, fullDaysAbroad: 320, wages: 100000 },
    expected: { qualified: false, excludedForeignEarnedIncome: 0, lines: null }
  },
  {
    id: 'g3b physical presence test met at exactly 330',
    input: { ...BASE, test: 'ppt', periodDays: 365, fullDaysAbroad: 330, wages: 100000 },
    expected: { qualified: true, excludedForeignEarnedIncome: 100000 }
  },
  {
    id: 'g3c no foreign tax home',
    input: { ...BASE, taxHomeForeign: false, wages: 100000 },
    expected: { qualified: false, excludedForeignEarnedIncome: 0 }
  },
  {
    id: 'g4 housing exclusion, Tel Aviv, full year',
    // wages 140,000. 28 = 60,000; 29b = 50,800; 30 = 50,800; 31 = 365; 32 = 21,264; 33 = 29,536;
    // 34 = 140,000 (employer-provided amounts: all pay from the employer, Form 2555 instructions line 34,
    // Pub. 54, 26 CFR 1.911-4(d)(2)); 35 = 140,000 / 140,000 = 1.000; 36 = 29,536 x 1.000 = 29,536 (< 34);
    // 40 = 132,900; 41 = 140,000 - 29,536 = 110,464; 42 = 110,464; 43 = 29,536 + 110,464 = 140,000; 45 = 140,000.
    input: { ...BASE, wages: 140000, claimHousing: true, housingExpenses: 60000, housingLocation: 'telAviv' },
    expected: { 'lines.29b': 50800, 'lines.32': 21264, 'lines.33': 29536, 'lines.34': 140000, 'lines.35': 1, 'lines.36': 29536, 'lines.41': 110464, 'lines.42': 110464, 'lines.43': 140000, excludedForeignEarnedIncome: 140000 }
  },
  {
    id: 'g5 partial year (140 days), no housing',
    // 38 = 140; 39 = 140 / 365 = 0.3836 -> 0.384; 40 = 132,900 x 0.384 = 51,033.6 -> 51,034; 41 = 60,000; 42 = 51,034.
    input: { ...BASE, qualifyingDays: 140, wages: 60000, totalWorkdays: 100, foreignWorkdays: 100 },
    expected: { 'lines.38': 140, 'lines.39': 0.384, 'lines.40': 51034, 'lines.42': 51034, excludedForeignEarnedIncome: 51034 }
  },
  {
    id: 'g6 partial year, Beer Sheva, housing exclusion on top of the prorated limit',
    // 29b = 169.32 x 140 = 23,704.8 -> 23,705; 30 = min(30,000, 23,705); 32 = 58.26 x 140 = 8,156.4 -> 8,156;
    // 33 = 15,549; 34 = 60,000; 35 = 1.000; 36 = 15,549. 40 = 51,034; 41 = 60,000 - 15,549 = 44,451;
    // 42 = min(51,034, 44,451) = 44,451; 43 = 15,549 + 44,451 = 60,000; 45 = 60,000.
    input: { ...BASE, qualifyingDays: 140, wages: 60000, totalWorkdays: 100, foreignWorkdays: 100, claimHousing: true, housingExpenses: 30000, housingLocation: 'beerSheva' },
    expected: { 'lines.29b': 23705, 'lines.30': 23705, 'lines.32': 8156, 'lines.33': 15549, 'lines.34': 60000, 'lines.35': 1, 'lines.36': 15549, 'lines.41': 44451, 'lines.42': 44451, 'lines.43': 60000, excludedForeignEarnedIncome: 60000 }
  },
  {
    id: 'g7 housing limit other city, full year (default 39,870), below base',
    // 28 = 20,000; 29b = 39,870; 30 = 20,000; 32 = 21,264; 33 = 20,000 - 21,264 < 0 -> 0, no exclusion. 42 = min(132,900, 100,000).
    input: { ...BASE, wages: 100000, claimHousing: true, housingExpenses: 20000, housingLocation: 'other' },
    expected: { 'lines.29b': 39870, 'lines.33': 0, 'lines.36': 0, 'lines.42': 100000, excludedForeignEarnedIncome: 100000 }
  },
  {
    id: 'g8 pay above the limit: the housing exclusion comes on top of 132,900 (audit finding B)',
    // wages 180,000, all foreign. 28 = 45,000; 29b = 50,800; 30 = 45,000; 32 = 21,264; 33 = 23,736;
    // 34 = 180,000; 35 = 1.000; 36 = 23,736; 40 = 132,900; 41 = 180,000 - 23,736 = 156,264;
    // 42 = min(132,900, 156,264) = 132,900; 43 = 23,736 + 132,900 = 156,636; 45 = 156,636.
    input: { ...BASE, wages: 180000, claimHousing: true, housingExpenses: 45000, housingLocation: 'telAviv' },
    expected: { 'lines.30': 45000, 'lines.33': 23736, 'lines.34': 180000, 'lines.35': 1, 'lines.36': 23736, 'lines.41': 156264, 'lines.42': 132900, 'lines.43': 156636, excludedForeignEarnedIncome: 156636 }
  }
];

function at(obj, path) {
  let cur = obj;
  for (const k of path.split('.')) {
    if (cur === null || cur === undefined) return undefined;
    cur = cur[k];
  }
  return cur;
}

let failures = 0;
function report(name, problems) {
  if (problems.length === 0) out('PASS ' + name);
  else { failures++; out('FAIL ' + name); problems.forEach((p) => out('     ' + p)); }
}

for (const c of CASES) {
  const problems = [];
  try {
    const r = computeForm2555(c.input, figures);
    for (const k of Object.keys(c.expected)) {
      const got = k === 'lines' ? r.lines : at(r, k);
      if (got !== c.expected[k]) problems.push(k + ': expected ' + JSON.stringify(c.expected[k]) + ', got ' + JSON.stringify(got));
    }
  } catch (e) { problems.push('threw: ' + e.message); }
  report(c.id, problems);
}

// Chain: the Form 2555 result feeds the 1040 engine. Same return as golden f01 (single, wages 150,000,
// W-2 box 2 8,000, line 45 = 132,900): 1040 line 15 = 1,000 and line 16 = 240 (hand-derived in f01).
{
  const f = computeForm2555({ ...BASE, wages: 150000 }, figures);
  const r = computeReturn({ filingStatus: 'single', wages: 150000, federalWithholding: 8000, excludedForeignEarnedIncome: f.excludedForeignEarnedIncome }, figures);
  const problems = [];
  if (f.excludedForeignEarnedIncome !== 132900) problems.push('line 45: expected 132900, got ' + f.excludedForeignEarnedIncome);
  if (r.lines['15'] !== 1000) problems.push('1040 line 15: expected 1000, got ' + r.lines['15']);
  if (r.lines['16'] !== 240) problems.push('1040 line 16: expected 240, got ' + r.lines['16']);
  report('g8 chain into the 1040 engine (f01)', problems);
}

// Input checks.
{
  const problems = [];
  for (const bad of [{ wages: -1 }, { totalWorkdays: 10, foreignWorkdays: 11 }, { qualifyingDays: 366 }, { claimHousing: true, housingLocation: 'mars' }]) {
    let threw = false;
    try { computeForm2555({ ...BASE, wages: 1000, ...bad }, figures); } catch (e) { threw = true; }
    if (!threw) problems.push('did not throw for ' + JSON.stringify(bad));
  }
  report('bad input throws', problems);
}

out(failures === 0 ? 'ALL PASS' : failures + ' FAILED');
if (failures > 0) {
  if (!isJsc) process.exitCode = 1;
  throw new Error(failures + ' test(s) failed');
}
