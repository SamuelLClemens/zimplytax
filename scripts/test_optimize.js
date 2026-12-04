// Golden tests for the Form 1116 module and the optimizer (slice T4). Fictional
// taxpayers only; every expected value is hand-calculated (derivations in comments).
// Run: `jsc -m scripts/test_optimize.js` or `node scripts/test_optimize.js` from the repo root.

import { optimize } from '../site/js/tax/optimize.js';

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

const FEIE = { taxHomeForeign: true, test: 'bfr', qualifyingDays: 365, totalWorkdays: 260, foreignWorkdays: 260 };
// Single 2026: standard deduction 16,100. Tax Computation Worksheet (taxable 100,000 or more):
// 22% band over 50,400 base 5,800; 24% band over 105,700 base 17,966.

const CASES = [
  {
    id: 'o1 no Israeli tax: exclusion wins',
    // wages 120,000, withholding 5,000. B: taxable 103,900, tax 5,800 + 22% x 53,500 = 17,570, net 5,000 - 17,570 = -12,570.
    // A: excluded 120,000, taxable 0, tax 0, net 5,000. C: same as A (no foreign tax). Tie A vs C: A first.
    input: { ret: { filingStatus: 'single', wages: 120000, federalWithholding: 5000 }, feie: FEIE, israeliTax: 0, ftcCarryover: 0 },
    expected: { winner: 'A', 'options.0.net': -12570, 'options.1.net': 5000, 'options.2.net': 5000 }
  },
  {
    id: 'o2 high Israeli tax: credit covers all US tax, tie goes to credit only',
    // B: Form 1116 line 1a 120,000; 3f 1.0000; 3g 16,100; 7 103,900; 14 40,000; 18 103,900; 19 1.0000; 20 17,570; 21 17,570;
    // 24 = min(40,000, 17,570) = 17,570. Tax 0, net 0, carryover 40,000 - 17,570 = 22,430. A and C also net 0.
    input: { ret: { filingStatus: 'single', wages: 120000, federalWithholding: 0 }, feie: FEIE, israeliTax: 40000, ftcCarryover: 0 },
    expected: { winner: 'B', 'options.0.net': 0, 'options.0.credit': 17570, 'options.0.carryoverOut': 22430, 'options.1.net': 0, 'options.2.net': 0,
      'options.0.form1116.lines.19': 1, 'options.0.form1116.lines.24': 17570 }
  },
  {
    id: 'o3 children: credit keeps the refundable child credit',
    // hoh, 2 children, wages 30,000, withholding 1,000, Israeli tax 500 (from golden f04: tax 588, ACTC 3,400).
    // B: Form 1116 credit min(500, 588) = 500; Credit Limit Worksheet A line 5 = 588 - 500 = 88 so CTC 88;
    // ACTC line 17 = 3,400 (Part II-A: 16a 4,312, 16b 3,400); net 1,000 + 3,400 = 4,400. A and C: no ACTC, tax 0, net 1,000.
    input: { ret: { filingStatus: 'hoh', wages: 30000, federalWithholding: 1000, qualifyingChildren: 2, federalPublicBenefitEligible: true }, feie: FEIE, israeliTax: 500, ftcCarryover: 0 },
    expected: { winner: 'B', 'options.0.net': 4400, 'options.0.credit': 500, 'options.1.net': 1000, 'options.2.net': 1000,
      'options.0.additionalChildTaxCreditAllowed': true, 'options.1.additionalChildTaxCreditAllowed': false }
  },
  {
    id: 'o4 wages above the cap: exclusion plus credit wins',
    // wages 200,000, withholding 0, Israeli tax 30,000. B: tax 17,966 + 24% x 78,200 = 36,734, credit 30,000, net -6,734.
    // A: FEIE 132,900; Foreign Earned Income Tax Worksheet: 36,734 - 24,494 = 12,240, net -12,240.
    // C: line 12 = 30,000 x 132,900 / 200,000 = 19,935; line 14 = 10,065; 1a 67,100; 7 = 67,100 - 16,100 = 51,000; 18 = 51,000; 19 1.0000;
    // 21 = 12,240; 24 = min(10,065, 12,240) = 10,065; net -12,240 + 10,065 = -2,175.
    input: { ret: { filingStatus: 'single', wages: 200000, federalWithholding: 0 }, feie: FEIE, israeliTax: 30000, ftcCarryover: 0 },
    expected: { winner: 'C', 'options.0.net': -6734, 'options.0.credit': 30000, 'options.1.net': -12240, 'options.2.net': -2175,
      'options.2.form1116.lines.12': 19935, 'options.2.form1116.lines.14': 10065, 'options.2.form1116.lines.7': 51000, 'options.2.credit': 10065 }
  },
  {
    id: 'o5 carryover from an earlier year is used',
    // wages 120,000, Israeli tax 10,000, carryover 5,000: line 14 = 15,000 < 17,570 -> credit 15,000, tax 2,570, net -2,570, carryover 0.
    // A: excluded 120,000, net 0, and A wins.
    input: { ret: { filingStatus: 'single', wages: 120000, federalWithholding: 0 }, feie: FEIE, israeliTax: 10000, ftcCarryover: 5000 },
    expected: { winner: 'A', 'options.0.net': -2570, 'options.0.credit': 15000, 'options.0.carryoverOut': 0, 'options.1.net': 0 }
  },
  {
    id: 'o6 US-source wages: the foreign share is a fraction, 4 decimal places',
    // wages 120,000, 100 of 120 workdays foreign: foreign wages 100,000. Israeli tax 15,000. Option B only line checks:
    // 3f = 100,000 / 120,000 = 0.8333; 3g = 16,100 x 0.8333 = 13,416.13 -> 13,416; 7 = 100,000 - 13,416 = 86,584;
    // 19 = 86,584 / 103,900 = 0.83334 -> 0.8333; 21 = 17,570 x 0.8333 = 14,641.08 -> 14,641; 24 = min(15,000, 14,641) = 14,641;
    // carryover 359; tax 17,570 - 14,641 = 2,929, net -2,929.
    input: { ret: { filingStatus: 'single', wages: 120000, federalWithholding: 0 }, feie: { ...FEIE, totalWorkdays: 120, foreignWorkdays: 100 }, israeliTax: 15000, ftcCarryover: 0 },
    expected: { 'options.0.net': -2929, 'options.0.credit': 14641, 'options.0.carryoverOut': 359, 'options.0.form1116.lines.3f': 0.8333,
      'options.0.form1116.lines.3g': 13416, 'options.0.form1116.lines.7': 86584, 'options.0.form1116.lines.19': 0.8333, 'options.0.form1116.lines.21': 14641 }
  },
  {
    id: 'o7 exclusion tests fail: only the credit is available',
    input: { ret: { filingStatus: 'single', wages: 120000, federalWithholding: 0 }, feie: { ...FEIE, test: 'ppt', periodDays: 365, fullDaysAbroad: 320 }, israeliTax: 40000, ftcCarryover: 0 },
    expected: { winner: 'B', 'options.0.available': true, 'options.1.available': false, 'options.2.available': false, 'options.0.net': 0 }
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
    const r = optimize(c.input, figures);
    for (const k of Object.keys(c.expected)) {
      const got = at(r, k);
      if (got !== c.expected[k]) problems.push(k + ': expected ' + JSON.stringify(c.expected[k]) + ', got ' + JSON.stringify(got));
    }
    if (!Array.isArray(r.explanation) || r.explanation.length === 0) problems.push('no explanation');
  } catch (e) { problems.push('threw: ' + e.message); }
  report(c.id, problems);
}

{
  const problems = [];
  const ret = { filingStatus: 'single', wages: 120000 };
  for (const bad of [{ israeliTax: -1 }, { ftcCarryover: -5 }]) {
    let threw = false;
    try { optimize({ ret, feie: FEIE, israeliTax: 0, ftcCarryover: 0, ...bad }, figures); } catch (e) { threw = true; }
    if (!threw) problems.push('did not throw for ' + JSON.stringify(bad));
  }
  report('bad input throws', problems);
}

out(failures === 0 ? 'ALL PASS' : failures + ' FAILED');
if (failures > 0) {
  if (!isJsc) process.exitCode = 1;
  throw new Error(failures + ' test(s) failed');
}
