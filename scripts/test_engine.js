// Golden tests for the federal engine.
// Runs under JavaScriptCore (`jsc -m scripts/test_engine.js`) and under node
// (`node scripts/test_engine.js`, with the root package.json "type": "module").
// Run from the repo root (or from scripts/). Only this runner reads JSON; the
// engine never does. Exits non-zero on any mismatch (jsc: an uncaught error
// exits 3; node: process.exitCode = 1 plus the same error).

import { computeReturn, taxOnIncome, checkBrackets } from '../site/js/tax/federal.js';

const FIXTURES = [
  'f01-single-feie-remote.json',
  'f02-mfj-two-children-feie.json',
  'f03-single-no-feie.json',
  'f04-hoh-two-children-actc.json',
  'f05-mfs-feie-interest.json',
  'f06-single-owes.json',
  'f07-single-feie-table-both-lines.json',
  'f08-hoh-wages-fully-excluded.json',
  'f09-single-feie-mixed-methods.json',
  'f10-hoh-ctc-phaseout-addback.json',
  'f11-hoh-actc-earned-income-cap.json',
  'f12-mfj-three-children-part-iib.json',
  'f13-mfj-aged-blind.json',
  'f14-hoh-ftc-before-ctc.json',
  'f15-single-senior-above-magi.json',
  'f16-single-additional-medicare-tax.json',
  'f17-mfj-feie-seniors-magi-addback.json',
  'f18-mfj-senior-spouse-no-ssn.json',
  'f19-mfj-additional-medicare-withheld-no-tax.json',
  'f20-single-medicare-rounding-no-form-8959.json',
  'f21-single-box5-zero-no-phantom-payment.json',
  'f22-mfj-part-iib-additional-medicare-worksheet.json',
  'f23-mfs-feie-interest-niit.json'
];

const isJsc = typeof read === 'function' && typeof process === 'undefined';
const fs = isJsc ? null : await import('node:fs');
const out = (s) => (isJsc ? print(s) : console.log(s));

let prefixes = ['', '../'];
function readText(path) {
  const errors = [];
  for (const prefix of prefixes) {
    try {
      const text = isJsc ? read(prefix + path) : fs.readFileSync(prefix + path, 'utf8');
      prefixes = [prefix];
      return text;
    } catch (e) {
      errors.push(String(e));
    }
  }
  throw new Error('Cannot read ' + path + ' (run from the repo root): ' + errors.join('; '));
}

const readJson = (path) => JSON.parse(readText(path));

function at(obj, path) {
  let cur = obj;
  for (const key of path.split('.')) {
    if (cur === null || cur === undefined) return undefined;
    cur = cur[key];
  }
  return cur;
}

let failures = 0;
function report(name, problems) {
  if (problems.length === 0) {
    out('PASS ' + name);
  } else {
    failures++;
    out('FAIL ' + name);
    for (const p of problems) out('     ' + p);
  }
}

// 1. Data integrity of the shipped 2026 figures.
const figures = readJson('site/data/tax-2026.json');
report('data: tax-2026.json bracket bases match the rates', checkBrackets(figures));

// 2. The tax function against the printed 2025 Tax Table and 2025 TCW.
const t25 = readJson('scripts/golden/table-2025.json');
report('table-2025: bracket bases match the rates', checkBrackets(t25.figures));
{
  const problems = [];
  let checks = 0;
  for (const c of t25.tableCases) {
    for (const status of Object.keys(c.expected)) {
      checks++;
      const got = taxOnIncome(c.income, status, t25.figures);
      if (got.tax !== c.expected[status]) problems.push(status + ' ' + c.income + ': expected ' + c.expected[status] + ', got ' + got.tax + ' (' + got.method + ')');
    }
  }
  for (const c of t25.tcwCases) {
    checks++;
    const got = taxOnIncome(c.income, c.status, t25.figures);
    if (got.tax !== c.expected || got.method !== 'tcw') problems.push(c.status + ' ' + c.income + ': expected ' + c.expected + ' by TCW, got ' + got.tax + ' (' + got.method + ')');
  }
  report('table-2025: ' + checks + ' printed 2025 amounts', problems);
}

// 3. Golden fictional returns.
for (const file of FIXTURES) {
  const fx = readJson('scripts/golden/' + file);
  const problems = [];
  let result;
  try {
    result = computeReturn(fx.input, figures);
  } catch (e) {
    report(fx.id, ['threw: ' + e.message]);
    continue;
  }
  for (const path of Object.keys(fx.expected)) {
    const want = fx.expected[path];
    const got = at(result, path);
    if (got !== want) problems.push(path + ': expected ' + JSON.stringify(want) + ', got ' + JSON.stringify(got));
  }
  const review = result.flags.filter((f) => f.level === 'review').map((f) => f.code).sort();
  const wantReview = fx.expectedReviewFlags.slice().sort();
  if (JSON.stringify(review) !== JSON.stringify(wantReview)) {
    problems.push('review flags: expected ' + JSON.stringify(wantReview) + ', got ' + JSON.stringify(review));
  }
  const codes = result.flags.map((f) => f.code);
  for (const code of fx.expectedInfoFlags) {
    if (!codes.includes(code)) problems.push('missing info flag ' + code);
  }
  if (result.needsReview !== fx.expectedNeedsReview) problems.push('needsReview: expected ' + fx.expectedNeedsReview + ', got ' + result.needsReview);
  report(fx.id + ' (' + Object.keys(fx.expected).length + ' values)', problems);
}

// ZT-OTHER-INCOME: the filer's own other income raises a review flag for every filing status and changes no figure.
{
  const figures = readJson('site/data/tax-2026.json');
  const base = readJson('scripts/golden/f03-single-no-feie.json').input;
  for (const filingStatus of ['single', 'mfj', 'mfs', 'hoh', 'qss']) {
    const yes = computeReturn({ ...base, filingStatus, otherIncome: true }, figures);
    const no = computeReturn({ ...base, filingStatus, otherIncome: false }, figures);
    const has = (r) => r.flags.some((f) => f.code === 'OTHER_INCOME_NOT_COMPUTED' && f.level === 'review');
    const problems = [];
    if (!has(yes)) problems.push('yes does not raise the flag');
    if (has(no)) problems.push('no raises the flag');
    if (JSON.stringify(yes.lines) !== JSON.stringify(no.lines)) problems.push('a form line changed');
    report('other income of the filer, ' + filingStatus, problems);
  }
}

// Form 8960 (Net Investment Income Tax): each threshold at, one above and below; MAGI; what cannot lower or raise it.
{
  const figures = readJson('site/data/tax-2026.json');
  const run = (input) => computeReturn({ federalWithholding: 0, ...input }, figures);
  const has = (r, code) => r.flags.some((f) => f.code === code);
  for (const [filingStatus, limit] of [['single', 200000], ['hoh', 200000], ['mfj', 250000], ['qss', 250000], ['mfs', 125000]]) {
    const problems = [];
    const interest = 50000;
    for (const magi of [limit - 1000, limit]) {
      const r = run({ filingStatus, wages: magi - interest, taxableInterest: interest });
      if (r.form8960 !== null || has(r, 'NIIT_APPLIES')) problems.push('MAGI ' + magi + ': Form 8960 must not be there');
    }
    const one = run({ filingStatus, wages: limit + 1 - interest, taxableInterest: interest });
    if (!one.form8960 || one.form8960['15'] !== 1 || one.form8960['17'] !== 0) problems.push('1 above: ' + JSON.stringify(one.form8960));
    const above = run({ filingStatus, wages: limit + 10000 - interest, taxableInterest: interest });
    if (!above.form8960 || above.form8960['17'] !== 380) problems.push('10,000 above: line 17 ' + JSON.stringify(above.form8960));
    const small = run({ filingStatus, wages: limit + 10000, taxableInterest: 1000 });
    if (!small.form8960 || small.form8960['16'] !== 1000 || small.form8960['17'] !== 38) problems.push('interest below the excess: ' + JSON.stringify(small.form8960));
    const none = run({ filingStatus, wages: limit + 10000, taxableInterest: 0 });
    const extra = none.form8959 ? none.form8959['18'] : 0;
    if (!none.form8960 || none.form8960['17'] !== 0 || none.lines['23'] !== extra || has(none, 'NIIT_APPLIES')) problems.push('no investment income: ' + JSON.stringify(none.form8960));
    report('Form 8960 thresholds, ' + filingStatus, problems);
  }
  const problems = [];
  const base = readJson('scripts/golden/f23-mfs-feie-interest-niit.json').input;
  const credit = run({ ...base, foreignTaxCredit: 90000 });
  if (credit.lines['22'] !== 0 || credit.lines['23'] !== 798) problems.push('foreign tax credit changed it: ' + credit.lines['23']);
  // Housing: line 45 (150,000 excluded) would add too much; MAGI takes the income exclusion (line 42) only.
  const housing = run({ filingStatus: 'mfs', wages: 150000, taxableInterest: 10000, excludedForeignEarnedIncome: 150000, foreignIncomeExclusionForMagi: 110000 });
  if (housing.form8960 !== null || housing.lines['23'] !== housing.form8959['18']) problems.push('MAGI 120,000 with housing: ' + JSON.stringify(housing.form8960));
  for (const k of ['otherIncome', 'spouseOtherIncome']) {
    const r = run({ filingStatus: 'mfj', wages: 300000, taxableInterest: 10000, [k]: true });
    if (r.form8960 !== null || !has(r, k === 'otherIncome' ? 'NIIT_NOT_COMPUTED' : 'NIIT_NOT_COMPUTED_SPOUSE')) problems.push(k + ': must stop without a figure');
  }
  const unclear = { filingStatus: 'mfj', wages: 140000, taxableInterest: 10000, spouseStatusUnclearForNiit: true };
  if (run(unclear).form8960 !== null || !has(run(unclear), 'NIIT_SPOUSE_STATUS_UNCLEAR')) problems.push('unclear spouse above 125,000: must stop');
  if (has(run({ ...unclear, wages: 90000 }), 'NIIT_SPOUSE_STATUS_UNCLEAR')) problems.push('unclear spouse under 125,000: no stop');
  if (has(run({ ...unclear, taxableInterest: 0 }), 'NIIT_SPOUSE_STATUS_UNCLEAR')) problems.push('unclear spouse, no interest: no stop');
  const joint = { filingStatus: 'mfj', wages: 115000, taxableInterest: 10000 };
  if (has(run(joint), 'NIIT_SPOUSE_ASSUMED_US')) problems.push('joint at 125,000: no spouse note');
  if (!has(run({ ...joint, wages: 115001 }), 'NIIT_SPOUSE_ASSUMED_US')) problems.push('joint at 125,001: spouse note missing');
  if (has(run({ ...joint, wages: 300000, taxableInterest: 0 }), 'NIIT_SPOUSE_ASSUMED_US')) problems.push('joint without interest: no spouse note');
  if (has(run({ ...joint, filingStatus: 'mfs', wages: 200000 }), 'NIIT_SPOUSE_ASSUMED_US')) problems.push('separate return: no spouse note');
  // Joint, 200,000 wages, 30,000 interest: no Form 8960 as a US couple, but 1,140 as married filing separately.
  const a = run({ ...joint, wages: 200000, taxableInterest: 30000 });
  if (a.form8960 !== null || !has(a, 'NIIT_SPOUSE_ASSUMED_US')) problems.push('joint 200,000 + 30,000: warning missing');
  if (has(run({ ...joint, wages: 200000, spouseStatusKnownUsForNiit: true }), 'NIIT_SPOUSE_ASSUMED_US')) problems.push('spouse answered US: no warning');
  const spouseOnly = run({ ...joint, spouseOtherIncome: true });
  if (!has(spouseOnly, 'NIIT_NOT_COMPUTED_SPOUSE') || has(spouseOnly, 'NIIT_NOT_COMPUTED')) problems.push('spouse-only other income: own flag');
  const both = run({ filingStatus: 'single', wages: 250000, taxableInterest: 10000, medicareTaxWithheld: 4075 });
  if (both.lines['23'] !== 450 + 380) problems.push('both taxes: line 23 ' + both.lines['23']);
  report('Form 8960: credit, housing, stops, both additional taxes', problems);
}

out(failures === 0 ? 'ALL PASS' : failures + ' FAILED');
if (failures > 0) {
  if (!isJsc) process.exitCode = 1;
  throw new Error(failures + ' golden test(s) failed');
}
