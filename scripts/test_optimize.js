// Golden tests for the Form 1116 module and the optimizer (slice T4). Fictional
// taxpayers only; every expected value is hand-calculated (derivations in comments).
// Run: `jsc -m scripts/test_optimize.js` or `node scripts/test_optimize.js` from the repo root.

import { optimize, lacksAmt } from '../site/js/tax/optimize.js';
import { computeReturn } from '../site/js/tax/federal.js';

const isJsc = typeof read === 'function' && typeof process === 'undefined';
const fs = isJsc ? null : await import('node:fs');
const out = (s) => (isJsc ? print(s) : console.log(s));
import { setStrings } from '../site/js/lib/i18n.js';
// The page words live in the strings file; the tests read the English copy the same way the page does.
const __fs = isJsc ? null : await import('node:fs');
for (const pre of ['', '../']) {
  try { setStrings(JSON.parse(isJsc ? read(pre + 'site/data/i18n/en.json') : __fs.readFileSync(pre + 'site/data/i18n/en.json', 'utf8'))); break; } catch (e) { /* next */ }
}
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
  },
  {
    id: 'c1 couple: one spouse above the exclusion maximum, one joint credit, line 12 per spouse',
    // MFJ 2026 (standard deduction 32,200), you 140,000 and spouse 60,000 of pay, all earned abroad, Israeli tax 20,000 and 5,000.
    // B (nobody excludes): taxable 167,800, tax 11,600 + 22% x 67,000 = 26,340; joint Form 1116: 7 = 200,000 - 32,200 = 167,800,
    // 19 = 1.0000, 24 = min(25,000, 26,340) = 25,000; tax 1,340, net -1,340.
    // Y (you exclude 132,900, the maximum): taxable 34,900; Foreign Earned Income Tax Worksheet 26,340 - (11,600 + 22% x 32,100 = 18,662) = 7,678.
    // Form 1116: line 12 = 20,000 x 132,900 / 140,000 = 18,985.7 -> 18,986 (a single pool 25,000 x 132,900 / 200,000 would give 16,613),
    // 14 = 25,000 - 18,986 = 6,014, 7 = 67,100 - 32,200 = 34,900, 19 = 1.0000, 21 = 7,678, 24 = 6,014; tax 1,664, net -1,664.
    // S (spouse excludes 60,000): taxable 107,800; worksheet 26,340 - 6,707 (Tax Table row 60,000 to 60,050, midpoint 60,025: 2,480 + 12% x 35,225) = 19,633.
    // Form 1116: line 12 = 5,000, 14 = 20,000, 7 = 107,800, 21 = 19,633, 24 = 19,633; tax 0, net 0, carryover 367.
    // YS: excluded 192,900, taxable 0, tax 0, net 0; line 12 = 18,986 + 5,000, 14 = 1,014 carried forward, credit 0.
    // S and YS tie at 0: the one with fewer elections (S) wins.
    input: { ret: { filingStatus: 'mfj', wages: 200000, federalWithholding: 0 }, youWages: 140000, feie: FEIE, israeliTax: 20000, ftcCarryover: 0,
      spouse: { feie: FEIE, wages: 60000, israeliTax: 5000 } },
    expected: { winner: 'S', 'options.0.net': -1340, 'options.0.credit': 25000, 'options.1.net': -1664, 'options.1.form1116.lines.12': 18986,
      'options.1.form1116.lines.14': 6014, 'options.1.form2555.excludedForeignEarnedIncome': 132900, 'options.1.spouseForm2555': null,
      'options.2.net': 0, 'options.2.credit': 19633, 'options.2.carryoverOut': 367, 'options.2.form1116.lines.12': 5000, 'options.2.form2555': null,
      'options.2.spouseForm2555.excludedForeignEarnedIncome': 60000, 'options.3.net': 0, 'options.3.credit': 0, 'options.3.carryoverOut': 1014,
      'options.3.form1116.lines.12': 23986 }
  },
  {
    id: 'c2 couple: your spouse fails the tests, only you can exclude',
    // Spouse 320 full days abroad (under 330): S and YS unavailable. Same figures as c1, so B -1,340 and Y -1,664 stand.
    input: { ret: { filingStatus: 'mfj', wages: 200000, federalWithholding: 0 }, youWages: 140000, feie: FEIE, israeliTax: 20000, ftcCarryover: 0,
      spouse: { feie: { ...FEIE, test: 'ppt', periodDays: 365, fullDaysAbroad: 320 }, wages: 60000, israeliTax: 5000 } },
    expected: { winner: 'B', 'options.0.net': -1340, 'options.1.net': -1664, 'options.2.available': false, 'options.3.available': false }
  },
  {
    id: 'c3 couple: nobody qualifies, only the credit, and an unclear spouse is flagged',
    input: { ret: { filingStatus: 'mfj', wages: 200000, federalWithholding: 0 }, youWages: 140000, feie: { ...FEIE, test: 'none' }, israeliTax: 20000, ftcCarryover: 0,
      spouse: { feie: { ...FEIE, test: 'none' }, wages: 60000, israeliTax: 5000, residencyUnclear: true } },
    expected: { winner: 'B', 'options.0.net': -1340, 'options.1.available': false, 'options.2.available': false, 'options.3.available': false,
      'options.0.result.needsReview': true }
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

// Form 8959 on a joint return: the box 5 total decides the tax, but the "did an employer start withholding"
// test looks at the largest single W-2 (an employer withholds the extra tax by its own W-2 only).
{
  const problems = [];
  const mfj = (extra) => computeReturn({ filingStatus: 'mfj', wages: 220000, medicareWages: 220000, federalWithholding: 0,
    socialSecurityTaxWithheld: 13640, medicareTaxWithheld: 3500, ...extra }, figures);
  // Two W-2s of 110,000 each: 1.45% x 220,000 = 3,190; box 6 of 3,500 is 310 too much, and no employer could have withheld extra.
  const two = mfj({ largestMedicareWages: 110000 });
  if (!two.flags.some((f) => f.code === 'MEDICARE_WITHHOLDING_MISMATCH')) problems.push('two W-2s: mismatch not flagged');
  if (two.lines['25c'] !== undefined && two.lines['25c'] !== 0) problems.push('two W-2s: 25c should stay 0, got ' + two.lines['25c']);
  // One W-2 of 220,000: the employer withheld 0.9% x 20,000 = 180 extra, so box 6 of 3,370 is right and 180 comes back on line 25c.
  const one = mfj({ largestMedicareWages: 220000, medicareTaxWithheld: 3370 });
  if (one.flags.some((f) => f.code === 'MEDICARE_WITHHOLDING_MISMATCH')) problems.push('one W-2: mismatch flagged by mistake');
  if (one.lines['25c'] !== 180) problems.push('one W-2: 25c expected 180, got ' + one.lines['25c']);
  // Without the new field the answer is the old one (the single total is the one W-2).
  const old = mfj({ medicareTaxWithheld: 3370 });
  if (old.lines['25c'] !== 180) problems.push('old behaviour changed: 25c ' + old.lines['25c']);
  // Both W-2s under 200,000 but a total over 250,000: tax 0.9% x 50,000 = 450, nothing withheld extra, no mismatch.
  const tax = computeReturn({ filingStatus: 'mfj', wages: 300000, medicareWages: 300000, largestMedicareWages: 150000, federalWithholding: 0,
    socialSecurityTaxWithheld: 18600, medicareTaxWithheld: 4350 }, figures);
  if (tax.lines['23'] !== 450 || tax.lines['25c'] !== 0 || tax.flags.some((f) => f.code === 'MEDICARE_WITHHOLDING_MISMATCH')) problems.push('combined over 250,000: line 23 ' + tax.lines['23'] + ', 25c ' + tax.lines['25c']);
  report('couple: Form 8959 uses the total for the tax and the largest W-2 for the withholding test', problems);
}

// Form 8960 through the optimizer: the exclusion options add back Form 2555 line 42 (not line 45), the couple adds
// both spouses, and a spouse with unclear status stops the figure.
{
  const problems = [];
  const housing = { ...FEIE, claimHousing: true, housingExpenses: 40000, housingLocation: 'other' };
  const one = optimize({ ret: { filingStatus: 'mfs', wages: 160000, taxableInterest: 20000, federalWithholding: 0 }, feie: housing, israeliTax: 0 }, figures);
  const a = one.options.find((o) => o.id === 'A');
  const line = a.form2555.lines;
  if (!(line['45'] > line['42'])) problems.push('case has no housing exclusion: ' + line['42'] + '/' + line['45']);
  const magi = a.result.lines['11b'] + line['42'];
  if (!a.result.form8960 || a.result.form8960['13'] !== magi) problems.push('one person: line 13 ' + JSON.stringify(a.result.form8960) + ', expected ' + magi);
  const b = one.options.find((o) => o.id === 'B');
  if (b.result.form8960['13'] !== 180000) problems.push('no exclusion: line 13 ' + b.result.form8960['13']);
  const couple = (extra) => optimize({ ret: { filingStatus: 'mfj', wages: 260000, taxableInterest: 10000, federalWithholding: 0 }, youWages: 130000,
    feie: FEIE, israeliTax: 0, spouse: { feie: FEIE, wages: 130000, israeliTax: 0, ...extra } }, figures);
  const both = couple({}).options.find((o) => o.id === 'YS');
  if (!both.result.form8960 || both.result.form8960['13'] !== 270000 || both.result.form8960['17'] !== 380) problems.push('couple: ' + JSON.stringify(both.result.form8960));
  const unclear = couple({ residencyUnclear: true }).options.find((o) => o.id === 'YS');
  if (unclear.result.form8960 !== null || !unclear.result.flags.some((f) => f.code === 'NIIT_SPOUSE_STATUS_UNCLEAR')) problems.push('unclear spouse: must stop');
  report('Form 8960 through the optimizer', problems);
}

// Form 6251 through the optimizer: line 8 takes the same Form 1116 inputs as the regular credit.
{
  const problems = [];
  const want = (name, f, lines) => { for (const [k, v] of Object.entries(lines)) if (!f || f[k] !== v) problems.push(name + ' line ' + k + ': ' + (f && f[k]) + ' not ' + v); };
  // Exclusion plus credit, single, wages 400,000, Israeli tax 100,000. Line 4 = 400,000 - 132,900 = 267,100;
  // line 6 = 267,100 - 90,100 = 177,000; line 7 = (309,900 x 28% - 4,890) - 132,900 x 26% = 81,882 - 34,554 = 47,328.
  const one = optimize({ ret: { filingStatus: 'single', wages: 400000, federalWithholding: 0 }, feie: FEIE, israeliTax: 100000 }, figures);
  const c = one.options.find((o) => o.id === 'C');
  want('single C', c.result.form6251, { '4': 267100, '6': 177000, '7': 47328, '8': 47328, '11': 0 });
  // Couple, both exclude, wages 400,000 and tax 60,000 each. Line 4 = 800,000 - 265,800 = 534,200; line 6 = 394,000;
  // line 7 = (659,800 x 28% - 4,890) - (265,800 x 28% - 4,890) = 110,320. Tax on excluded pay is not creditable:
  // 60,000 x 132,900 / 400,000 = 19,935 each, so line 8 = 120,000 - 39,870 = 80,130.
  const two = optimize({ ret: { filingStatus: 'mfj', wages: 800000, federalWithholding: 0 }, youWages: 400000,
    feie: FEIE, israeliTax: 60000, spouse: { feie: FEIE, wages: 400000, israeliTax: 60000 } }, figures);
  const both = two.options.find((o) => o.id === 'YS');
  want('couple YS', both.result.form6251, { '4': 534200, '5': 140200, '6': 394000, '7': 110320, '8': 80130, '9': 30190, '11': 0 });
  report('Form 6251 through the optimizer', problems);
}

// ZT-1116: the senior deduction (Schedule 1-A line 43) stays out of Form 1116 lines 3a and 18 (26 U.S.C. 904(b)(1) and
// 151(d)(5)(C); Form 1116 instructions, lines 3b and 18). Standard deduction at 65: single 18,150, joint 33,850 (one person).
{
  const problems = [];
  const run = (status, wages, interest, tax, foreignWorkdays = 260) => optimize({ ret: { filingStatus: status, wages, taxableInterest: interest,
    federalWithholding: 0, taxpayerAge65: true }, feie: { ...FEIE, foreignWorkdays }, israeliTax: tax, ftcCarryover: 0 }, figures);
  const way = (r, id) => r.options.find((o) => o.id === id);
  const want = (name, got, lines) => { for (const [k, v] of Object.entries(lines)) if (!got || got[k] !== v) problems.push(name + ' ' + k + ': ' + (got && got[k]) + ' not ' + v); };
  // s1 single, 160,000 and interest 10,000, Israeli tax 20,000. Senior 6,000 - 6% x (170,000 - 75,000) = 300. Way C: 11b 37,100, 14 18,450,
  // 16 4,476. 1a 27,100; 3a 18,150; 3f 0.9412; 3g 17,083; 7 10,017; 12 16,613; 14 3,387; 18 = 37,100 - 18,150 = 18,950; 19 0.5286; 21 2,366.
  const s1 = run('single', 160000, 10000, 20000);
  want('s1', s1, { winner: 'C' });
  want('s1 C', way(s1, 'C'), { credit: 2366, net: -2110 });
  want('s1 C 1116', way(s1, 'C').form1116.lines, { '3a': 18150, '3b': 0, '3g': 17083, '7': 10017, '12': 16613, '14': 3387, '18': 18950, '19': 0.5286, '21': 2366 });
  want('s1 C 1040', way(s1, 'C').result.lines, { '13a': 300, '14': 18450, '15': 18650, '16': 4476 });
  // s2 single, 150,000 and 10,000, tax 5,000: the best way changes from A to C. Senior 900. 7 = 17,100 - 17,016 = 84; 18 = 27,100 - 18,150 = 8,950;
  // 19 0.0094; 21 = 1,932 x 0.0094 = 18. With 900 left in, line 7 was below zero and the credit 0.
  const s2 = run('single', 150000, 10000, 5000);
  want('s2', s2, { winner: 'C' });
  want('s2 A', way(s2, 'A'), { net: -1932 });
  want('s2 C', way(s2, 'C'), { credit: 18, net: -1914 });
  want('s2 C 1116', way(s2, 'C').form1116.lines, { '3a': 18150, '7': 84, '18': 8950, '19': 0.0094 });
  // s3 joint, one person 65, 180,000 with 26 of 260 days in the US, interest 20,000, tax 5,000: A to C again. Senior 6,000 - 6% x 50,000 = 3,000.
  // 1a = 162,000 - 132,900 = 29,100; 3g = 33,850 x 0.81 = 27,419; 7 1,681; 18 = 67,100 - 33,850 = 33,250; 19 0.0506; 21 = 6,655 x 0.0506 = 337.
  const s3 = run('mfj', 180000, 20000, 5000, 234);
  want('s3', s3, { winner: 'C' });
  want('s3 A', way(s3, 'A'), { net: -6655 });
  want('s3 C', way(s3, 'C'), { credit: 337, net: -6318 });
  want('s3 C 1116', way(s3, 'C').form1116.lines, { '3a': 33850, '3g': 27419, '7': 1681, '14': 898, '18': 33250 });
  // s4 single, 120,000 and 30,000, tax 40,000, way B: Form 6251 works out its own credit beside a senior deduction of 1,500. Line 4 = 150,000
  // never held that deduction, so nothing is added back: line 7 = 59,900 x 26% = 15,574; line 8 = 15,574 x 120,000 / 150,000 = 12,459.
  const s4 = run('single', 120000, 30000, 40000);
  want('s4 B 1116', way(s4, 'B').form1116.lines, { '3a': 18150, '3g': 14520, '7': 105480, '18': 131850, '19': 0.8, '21': 19106 });
  want('s4 B 6251', way(s4, 'B').result.form6251, { '4': 150000, '7': 15574, '8': 12459, '10': 4776, '11': 0 });
  want('s4 B 1040', way(s4, 'B').result.lines, { '13a': 1500, '16': 23882, '24c': 4776 });
  // s5 joint, both 65, 160,000 with 200 of 260 days abroad, interest 40,000, tax 40,000, 60 qualifying days, way C: the case that shows a second
  // add-back in Form 6251 (without an exclusion it cancels out). Excluded 132,900 x 0.164 = 21,796; senior 2 x (6,000 - 6% x 50,000) = 6,000.
  // Line 4 = 200,000 - 21,796 = 178,204; line 7 = (178,204 - 140,200) x 26% = 9,881; ratio (123,077 - 21,796) / 178,204 = 0.5683;
  // line 8 = 5,615 (5,631 with the 6,000 added a second time).
  const s5 = optimize({ ret: { filingStatus: 'mfj', wages: 160000, taxableInterest: 40000, federalWithholding: 0, taxpayerAge65: true, spouseAge65: true,
    spouseValidSsn: true }, feie: { ...FEIE, qualifyingDays: 60, foreignWorkdays: 200 }, israeliTax: 40000, ftcCarryover: 0 }, figures);
  want('s5 C 1040', way(s5, 'C').result.lines, { '11b': 178204, '13a': 6000 });
  want('s5 C 6251', way(s5, 'C').result.form6251, { '4': 178204, '7': 9881, '8': 5615, '11': 0 });
  report('age 65: the senior deduction stays out of Form 1116, and out of the credit in Form 6251', problems);
}

// Checker finding 2: two ways give the same total, one of them without the alternative minimum tax figure
// (a carryover the app cannot work for Form 6251). The complete one is recommended.
{
  const problems = [];
  const r = optimize({ ret: { filingStatus: 'single', wages: 150000, federalWithholding: 30000 }, feie: FEIE, israeliTax: 7500, ftcCarryover: 60000 }, figures);
  const win = r.options.find((o) => o.id === r.winner);
  const b = r.options.find((o) => o.id === 'B');
  // The option cards use the same rule to say what an option leaves out.
  if (!lacksAmt(b)) problems.push('option B should lack the minimum tax figure');
  if (lacksAmt(win)) problems.push('recommended ' + r.winner + ' lacks the minimum tax figure');
  if (win.net !== b.net || win.net !== 30000) problems.push('net ' + win.net + ' and ' + b.net);
  report('an equal complete way beats one missing Form 6251', problems);
}

// Checker finding 1: the app asks about no stock options, so every return with pay says so beside the total.
{
  const problems = [];
  const r = optimize({ ret: { filingStatus: 'single', wages: 150000, federalWithholding: 30000 }, feie: FEIE, israeliTax: 0 }, figures);
  for (const o of r.options) if (!o.result.flags.some((f) => f.code === 'AMT_OPTIONS_NOT_ASKED')) problems.push('no options warning on ' + o.id);
  report('every total with pay carries the stock option warning', problems);
}

// PR 136 recheck: zero pay is a total too, so it carries the same warning. No figure moves.
{
  const problems = [];
  const r = optimize({ ret: { filingStatus: 'single', wages: 0, federalWithholding: 0 }, feie: FEIE, israeliTax: 0 }, figures);
  for (const o of r.options.filter((x) => x.available)) {
    if (!o.result.flags.some((f) => f.code === 'AMT_OPTIONS_NOT_ASKED')) problems.push('no options warning on ' + o.id);
    if (o.net !== 0) problems.push('net ' + o.net + ' on ' + o.id);
  }
  report('a total with zero pay carries the stock option warning', problems);
}

// A couple's pay with cents (ZT-CENTS). Line 1z and line 8 each add the amounts of both spouses: cents are kept while
// adding and only the total is rounded (Form 1040 instructions, "Rounding Off to Whole Dollars", docs/tax-rules-2026.md 4.1a).
{
  const problems = [];
  const full = (wages) => ({ wages, taxHomeForeign: true, test: 'bfr', qualifyingDays: 365, totalWorkdays: 250, foreignWorkdays: 250 });
  const pair = (a, b, israeliTax) => optimize({ ret: { filingStatus: 'mfj', wages: a + b, hasForeignAccount: true }, feie: full(a), youWages: a,
    israeliTax, ftcCarryover: 0, spouse: { feie: full(b), wages: b, israeliTax } }, figures);
  // 60,000.50 + 60,000.50 = 120,001; 0.50 + 32,416.74 = 32,417.24, so 32,417; whole dollars stay as they are.
  for (const [a, b, total] of [[60000.5, 60000.5, 120001], [0.5, 32416.74, 32417], [60000, 50000, 110000]]) {
    for (const tax of [0, 9000]) {
      const o = pair(a, b, tax).options.find((x) => x.id === 'YS');
      const l = o.result.lines;
      const got = [l['1z'], l['8'], l['11b'], o.result.schedule1['8d']];
      if (got.join() !== [total, -total, 0, -total].join()) problems.push([a, b, tax] + ': ' + got);
      if (o.result.flags.some((f) => f.code === 'INPUT_INVALID')) problems.push([a, b, tax] + ': INPUT_INVALID');
      if (o.form1116 && (o.form1116.lines['1a'] !== 0 || o.form1116.lines['3d'] !== total)) problems.push([a, b, tax] + ': Form 1116 ' + o.form1116.lines['1a'] + ', ' + o.form1116.lines['3d']);
    }
  }
  // Pay that truly does not match is still flagged, not hidden.
  const wrong = optimize({ ret: { filingStatus: 'mfj', wages: 100000, hasForeignAccount: true }, feie: full(60000), youWages: 60000,
    israeliTax: 0, ftcCarryover: 0, spouse: { feie: full(50000), wages: 50000, israeliTax: 0 } }, figures).options.find((x) => x.id === 'YS');
  if (!wrong.result.flags.some((f) => f.code === 'INPUT_INVALID')) problems.push('pay that does not match lost its warning');
  report('a couple with cents: the joint exclusion is never more than the joint pay', problems);
}

out(failures === 0 ? 'ALL PASS' : failures + ' FAILED');
if (failures > 0) {
  if (!isJsc) process.exitCode = 1;
  throw new Error(failures + ' test(s) failed');
}
