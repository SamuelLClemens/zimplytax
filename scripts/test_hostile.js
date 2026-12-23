// ZT-M6: hostile values. A saved file, an imported backup or an old save can hold any JSON value in any answer.
// Property: for every answer id, every odd value (wrong type, negative, huge, fraction, odd string, nested) either
// makes the optimizer throw a normal Error (the page then shows the "something went wrong" screen) or gives a result
// whose numbers are all finite. A hang, a prototype change or an Infinity or NaN shown as money is a failure.
// Fictional taxpayer only. Run: `jsc -m scripts/test_hostile.js` or `node scripts/test_hostile.js` from the repo root.
import { applyQuestionText, toOptimizerInput, visibleQuestions, parseAmount, validate } from '../site/js/lib/interview.js';
import { optimize } from '../site/js/tax/optimize.js';
import { rangeDays } from '../site/js/lib/calendar.js';
import { cleanAnswers } from '../site/js/lib/vault.js';
import { setStrings } from '../site/js/lib/i18n.js';

const isJsc = typeof read === 'function' && typeof process === 'undefined';
const out = (s) => (isJsc ? print(s) : console.log(s));
const fs = isJsc ? null : await import('node:fs');
function readText(path) {
  for (const p of ['', '../']) {
    try { return isJsc ? read(p + path) : fs.readFileSync(p + path, 'utf8'); } catch (e) { /* next */ }
  }
  throw new Error('Cannot read ' + path + ' (run from the repo root)');
}
setStrings(JSON.parse(readText('site/data/i18n/en.json')));
const figures = JSON.parse(readText('site/data/tax-2026.json'));
const graph = applyQuestionText(JSON.parse(readText('site/data/interview.json')));

let failures = 0;
function check(name, cond, detail) {
  if (cond) out('PASS ' + name); else { failures++; out('FAIL ' + name + (detail ? ': ' + detail : '')); }
}
const base = {
  status: 'single', taxpayerAge65: false, taxpayerBlind: false, canBeClaimedAsDependent: false,
  qualifyingChildren: 0, otherDependents: 0, wages: 120000, federalWithholding: 5000,
  socialSecurityTaxWithheld: 7440, medicareTaxWithheld: 1740, medicareWages: 120000, qualifiedTipsOrOvertime: false, taxableInterest: 0, estimatedTaxPayments: 0, otherIncome: false,
  taxHomeForeign: true, citizenship: 'citizen', test: 'bfr', usDays: rangeDays(2026, '2026-03-02', '2026-03-12'), qualifyingDays: 365,
  travelDaysLost: 0, totalWorkdays: 250, usWorkdays: 0, claimHousing: false, israeliTax: 0, ftcCarryover: 0,
  accounts: [{ name: 'Example Bank', country: 'Israel', maxBalance: 18000 }], foreignTrust: false, lastState: 'FL',
};
const ODD = [null, undefined, true, false, '', 'abc', '1e999', '<img src=x onerror=1>', -1, -1e15, 0.5, 1e15, 1e308, -1e308, [], [1, 2], {}, { a: 1 }, 'constructor', 'toString'];
function nonFinite(v, seen = 0) {
  if (seen > 6) return false;
  if (typeof v === 'number') return !Number.isFinite(v);
  if (v && typeof v === 'object') return Object.values(v).some((x) => nonFinite(x, seen + 1));
  return false;
}
const ids = [...new Set([...graph.questions.map((q) => q.id), ...Object.keys(base)])];
let runs = 0, threw = 0, refused = 0, bad = [];
const protoBefore = Object.keys(Object.prototype).length;
for (const id of ids) {
  for (const odd of ODD) {
    const a = { ...base, status: base.status, spouseHasW2: true, spouseOtherIncome: false };
    a[id] = odd;
    runs++;
    let a2;
    try { a2 = cleanAnswers(JSON.parse(JSON.stringify(a))); } catch (e) { refused++; continue; }   // the import gate says no: nothing runs
    try {
      const r = optimize(toOptimizerInput(a2), figures);
      if (nonFinite(r)) bad.push(id + ' = ' + JSON.stringify(odd) + ' gives a non-finite number');
    } catch (e) {
      threw++;
      if (!(e instanceof Error)) bad.push(id + ' threw a non-Error');
    }
    try { visibleQuestions(graph, a2); } catch (e) { bad.push(id + ' = ' + JSON.stringify(odd) + ' breaks visibleQuestions: ' + e.message); }
  }
}
check(`${runs} hostile runs (${ids.length} answers x ${ODD.length} values, each through the import gate; ${refused} refused by it): no non-finite result, no odd throw, ${threw} clean errors`, bad.length === 0, bad.slice(0, 8).join('; '));
check('hostile runs left Object.prototype alone', Object.keys(Object.prototype).length === protoBefore);

// the import gate
const bads = [
  { __proto__: { x: 1 } }, JSON.parse('{"__proto__": {"polluted": 1}}'), JSON.parse('{"a":{"constructor":{"prototype":{"x":1}}}}'),
  { 'bad key!': 1 }, { wages: () => 1 }, { wages: new Date() }, { wages: Symbol.iterator === 0 ? 1 : 'x'.repeat(300000) },
  [1, 2], 'text', null, 7,
];
let accepted = [];
for (let i = 0; i < bads.length; i++) {
  try { cleanAnswers(bads[i]); accepted.push(i); } catch (e) { /* refused, as wanted */ }
}
check('import gate refuses prototype keys, odd keys, functions, dates, giant strings and non-objects', accepted.length === 0 || (accepted.length === 1 && accepted[0] === 0), 'accepted indexes ' + accepted);
check('after the import gate runs Object.prototype is still clean', ({}).polluted === undefined && ({}).x === undefined);
check('a good file passes the gate and survives unchanged', JSON.stringify(cleanAnswers(base)) === JSON.stringify(base));
const money = graph.questions.find((q) => q.type === 'money');
const cnt = graph.questions.find((q) => q.id === 'qualifyingChildren');
check('typed amounts: a 300-digit number is refused, 100 billion is the ceiling', parseAmount('1' + '0'.repeat(300)) === null && parseAmount('100000000000') === 100000000000 && parseAmount('100000000001') === null && validate(money, '1' + '0'.repeat(300)) !== null);
check('typed counts: a 300-digit number is refused', validate(cnt, '1' + '0'.repeat(300)) !== null && validate(cnt, '2') === null);
out(failures === 0 ? 'ALL OK' : failures + ' FAILED');
if (failures && !isJsc) process.exit(1);
