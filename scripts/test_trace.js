// ZT-TRACE: "How I got this number" must add up, line by line, for every usable way of many invented people.
// The trace reads the engine's lines; each step total is compared with the form line, never with the trace's own sum.
// Run: `node scripts/test_trace.js` or `jsc -m scripts/test_trace.js` from the repo root.
import { traceSteps } from '../site/js/lib/trace.js';
import { optimize } from '../site/js/tax/optimize.js';
import { computeReturn } from '../site/js/tax/federal.js';
import { toOptimizerInput } from '../site/js/lib/interview.js';

const isJsc = typeof read === 'function' && typeof process === 'undefined';
const fs = isJsc ? null : await import('node:fs');
const out = (s) => (isJsc ? print(s) : console.log(s));
function readText(path) {
  for (const p of ['', '../']) {
    try { return isJsc ? read(p + path) : fs.readFileSync(p + path, 'utf8'); } catch (e) { /* next */ }
  }
  throw new Error('Cannot read ' + path + ' (run from the repo root)');
}
const json = (path) => JSON.parse(readText(path));
const figures = json('site/data/tax-2026.json');
const words = { en: json('site/data/i18n/en.json'), he: json('site/data/i18n/he.json') };

let failures = 0;
function check(name, cond, detail) {
  if (cond) out('PASS ' + name); else { failures++; out('FAIL ' + name + (detail ? ': ' + detail : '')); }
}

// Every Form 1040 line the engine works out. A new one must be added here on purpose, after the trace shows it.
const LINES = '1a 1z 2b 8 9 10 11a 11b 12e 12f 13a 13b 14 15 16 17 18 19 20 21 22 23 24a 24b 24c 25a 25b 25c 25d 26 27a 28 29 30 31 32a 32b 32c 33 34 35a 36 37 38';
// Lines the trace does not show because v1 never fills them.
const ALWAYS_ZERO = ['10', '12f', '13b', '24b', '25b', '27a', '29', '30', '31', '36', '38'];
const STOPS = { taxable: true, credits: true };   // the form says "if less than zero, enter 0"

const seen = new Set();
const bad = [];
let ways = 0;

function examine(name, o) {
  ways++;
  const L = o.result.lines;
  const fail = (what) => bad.push(name + ' ' + o.id + ': ' + what);
  if (Object.keys(L).sort().join() !== LINES.split(' ').sort().join()) fail('the engine has other lines than the trace knows');
  for (const line of ALWAYS_ZERO) if (L[line] !== 0) fail('line ' + line + ' is ' + L[line] + ' and the trace does not show it');
  const steps = traceSteps(o);
  const by = Object.fromEntries(steps.map((s) => [s.id, s]));
  for (const s of steps) {
    const sum = s.parts.reduce((n, p) => n + p.amount, 0);
    const want = STOPS[s.id] ? Math.max(0, sum) : sum;
    if (s.total !== L[s.line]) fail(s.id + ' total is not line ' + s.line);
    if (want !== L[s.line]) fail(s.id + ' adds up to ' + want + ', line ' + s.line + ' is ' + L[s.line]);
    if ((sum < 0) !== s.notes.some((n) => n.key === 'stop')) fail(s.id + ' stop note');
    if (sum < 0) seen.add('stop at 0: ' + s.id);
    for (const p of s.parts) {
      const from = p.form === 1040 ? L : p.form === 8959 ? o.result.form8959 : o.result.form8960;
      if (Math.abs(p.amount) !== Math.abs(from[p.line])) fail(s.id + ' part ' + p.key + ' is not Form ' + p.form + ' line ' + p.line);
      if (p.amount !== 0) seen.add('part: ' + p.key);
      for (const lang of ['en', 'he']) if (!words[lang]['trace.part.' + p.key]) fail('no ' + lang + ' words for part ' + p.key);
    }
    for (const n of s.notes) {
      seen.add('note: ' + n.key);
      for (const lang of ['en', 'he']) if (!words[lang]['trace.note.' + n.key]) fail('no ' + lang + ' words for note ' + n.key);
    }
    for (const lang of ['en', 'he']) if (!words[lang]['trace.step.' + s.id]) fail('no ' + lang + ' words for step ' + s.id);
  }
  // The chain: these steps start from the total that was shown before them.
  if (by.taxable.parts[0].amount !== by.income.total) fail('taxable does not start from income');
  if (by.credits && by.credits.parts[0].amount !== by.tax.total) fail('credits does not start from tax');
  if (by.total && by.total.parts[0].amount !== (by.credits || by.tax).total) fail('total does not start from the tax before it');
  const last = steps[steps.length - 1];
  const taxShown = (by.total || by.credits || by.tax).total;
  const part = (key) => Math.abs((last.parts.find((p) => p.key === key) || { amount: 0 }).amount);
  // The tax in the last step has the same amount and the same name as the row above that shows it.
  const taxRow = by.total || by.credits || by.tax;
  const taxPart = last.parts.find((p) => p.line === '24c');
  if (Math.abs(taxPart ? taxPart.amount : 0) !== taxShown) fail('the last step uses a tax that no row shows, shown ' + taxShown);
  if (taxPart) for (const lang of ['en', 'he']) {
    if (words[lang]['trace.part.' + taxPart.key] !== words[lang]['trace.step.' + taxRow.id]) fail('the last step calls the tax ' + taxPart.key + ', its row is ' + taxRow.id + ' (' + lang + ')');
  }
  // Two Forms 2555, each in whole dollars, can add up to $1 more than the joint line: the trace must say so.
  const forms = o.form2555 && o.spouseForm2555 ? o.form2555.excludedForeignEarnedIncome + o.spouseForm2555.excludedForeignEarnedIncome : -L['8'];
  if ((forms + L['8'] === 1) !== by.income.notes.some((x) => x.key === 'twoForms')) fail('the $1 between two Forms 2555');
  if (part('paid') !== by.paid.total) fail('the last step uses payments that no row shows');
  if (last.total !== Math.abs(o.net)) fail('the last total is not the headline');
  if ((last.id === 'back') !== (o.net >= 0)) fail('the last step has the wrong direction');
  seen.add('way: ' + o.id); seen.add('end: ' + last.id);
}

for (const p of json('scripts/fixtures/cases.json').people) {
  for (const o of optimize(toOptimizerInput(p.answers), figures).options) if (o.available) examine(p.id, o);
}

// The grid goes straight to the engine: every mix of these answers, for the credit way and the exclusion ways.
let n = 0;
for (const filingStatus of ['single', 'mfj', 'mfs', 'hoh']) for (const wages of [0, 9000, 30000, 64000, 140000, 310000, 900000])
for (const interest of [0, 26000]) for (const kids of [0, 2]) for (const israeliTax of [0, 21000, 260000]) for (const extra of [0, 1, 2, 3]) {
  const ret = { filingStatus, wages, taxableInterest: interest, federalWithholding: extra === 1 ? 0 : 7000, qualifyingChildren: kids,
    otherDependents: extra === 2 ? 1 : 0, taxpayerAge65: extra === 1, estimatedTaxPayments: extra === 3 ? 1200 : 0,
    federalPublicBenefitEligible: extra !== 2, hasForeignAccount: true, medicareWages: wages,
    socialSecurityTaxWithheld: Math.round(Math.min(wages, 184500) * 0.062),
    medicareTaxWithheld: Math.round(wages * 0.0145 + Math.max(0, wages - 200000) * 0.009) };
  const feie = { wages, taxHomeForeign: true, test: 'bfr', qualifyingDays: 365, totalWorkdays: 250, foreignWorkdays: extra === 3 ? 200 : 250 };
  n++;
  for (const o of optimize({ ret, feie, israeliTax, ftcCarryover: 0 }, figures).options) if (o.available) examine('grid ' + [filingStatus, wages, interest, kids, israeliTax, extra], o);
}

// A couple whose pay has cents: 60,000.50 and 50,000.50 round to 60,001 and 50,001, the joint pay is 110,001.
{
  const work = { taxHomeForeign: true, test: 'bfr', qualifyingDays: 365, totalWorkdays: 250, foreignWorkdays: 250 };
  const both = optimize({ ret: { filingStatus: 'mfj', wages: 110001, federalWithholding: 0 }, youWages: 60000.5, feie: work, israeliTax: 0, ftcCarryover: 0,
    spouse: { wages: 50000.5, feie: work, israeliTax: 0 } }, figures).options.find((o) => o.id === 'YS');
  check('the couple with cents: two forms add up to $1 more than line 8', both.form2555.excludedForeignEarnedIncome + both.spouseForm2555.excludedForeignEarnedIncome + both.result.lines['8'] === 1);
  examine('couple with cents', both);
}

// Alternative minimum tax on line 17: no answer in the grid reaches it, so this is the hand-checked "tax due" return of
// test_engine.js (credit for the minimum tax lower than the regular one), given to the trace as a credit way.
{
  const result = computeReturn({ filingStatus: 'single', wages: 260000, federalWithholding: 0, foreignTaxCredit: 54504,
    amtForeignTax: { foreignWages: 260000, excluded: 0, grossIncomeAllSources: 260000, foreignTax: 10000, carryover: 0 } }, figures);
  check('the minimum tax example still has an amount on line 17', result.lines['17'] === 34174, String(result.lines['17']));
  examine('minimum tax', { id: 'B', net: result.lines['33'] - result.lines['24c'], result });
}

check('the parts add up in all ' + ways + ' ways (' + n + ' mixes)', !bad.length, bad.length + ' faults, first: ' + bad.slice(0, 4).join(' | '));

// The sums above prove nothing about a branch that never ran.
const MUST = ['wages', 'interest', 'excluded', 'income', 'standard', 'senior', 'rates', 'amt', 'tax', 'children', 'foreign', 'afterCredits', 'medicare',
  'niit', 'withheld', 'medicareWithheld', 'estimated', 'refundable', 'benefit', 'paid', 'totalTax', 'afterCreditsOnly'].map((k) => 'part: ' + k)
  .concat(['noTaxable', 'rates', 'above', 'stop', 'twoForms'].map((k) => 'note: ' + k), ['stop at 0: taxable', 'end: back', 'end: owe'],
    ['A', 'B', 'C', 'Y', 'S', 'YS'].map((k) => 'way: ' + k));
const never = MUST.filter((m) => !seen.has(m));
check('every part, note and way was reached', !never.length, 'never reached: ' + never.join(', '));

if (failures) {
  out(failures + ' FAILED');
  throw new Error(failures + ' failed');
}
out('ALL PASS');
