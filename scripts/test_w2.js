// Tests for the W-2 reader logic (slice T6): the real OCR words of the fictional sample picture,
// money words, and synthetic layouts. Fictional data only.
// Run: `jsc -m scripts/test_w2.js` or `node scripts/test_w2.js` from the repo root.
import { parseW2, moneyWord, sumW2s } from '../site/js/lib/w2.js';

const isJsc = typeof read === 'function' && typeof process === 'undefined';
const fs = isJsc ? null : await import('node:fs');
const out = (s) => (isJsc ? print(s) : console.log(s));
function readText(path) {
  for (const p of ['', '../']) {
    try { return isJsc ? read(p + path) : fs.readFileSync(p + path, 'utf8'); } catch (e) { /* next */ }
  }
  throw new Error('Cannot read ' + path + ' (run from the repo root)');
}
let failures = 0;
function check(name, cond, detail) {
  if (cond) out('PASS ' + name); else { failures++; out('FAIL ' + name + (detail ? ': ' + detail : '')); }
}
const vals = (r) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, v && v.value]));

// 1. The reader output for the sample picture (captured by scripts/verify_w2.py's browser run).
{
  const words = JSON.parse(readText('scripts/fixtures/w2-sample-words.json'));
  const r = vals(parseW2(words));
  check('sample picture: wages 120000', r.wages === 120000, JSON.stringify(r));
  check('sample picture: withholding 5000', r.federalWithholding === 5000);
  check('sample picture: social security tax 7440', r.socialSecurityTaxWithheld === 7440);
  check('sample picture: medicare wages 120000', r.medicareWages === 120000);
  check('sample picture: medicare tax 1740', r.medicareTaxWithheld === 1740);
}

// 2. Money words.
check('money: 120,000.00', moneyWord('120,000.00') === 120000);
check('money: $5000.00', moneyWord('$5000.00') === 5000);
check('money: comma as decimal 1740,00', moneyWord('1740,00') === 1740);
check('money: trailing dot', moneyWord('7440.00.') === 7440);
check('money: SSN is not money', moneyWord('000-00-0000') === null);
check('money: whole number is not money', moneyWord('2026') === null);
check('money: word is not money', moneyWord('Wages') === null);

// 3. Layouts: a missing number gives null for that box only; numbers are not reused; values right-aligned.
{
  const W = (text, x0, y0, w = 60, h = 14) => ({ text, x0, y0, x1: x0 + w, y1: y0 + h });
  const label = (parts, x0, y0) => parts.map((t, i) => W(t, x0 + i * 70, y0));
  const words = [
    ...label(['Wages,', 'tips,', 'other'], 500, 100), ...label(['Federal', 'income', 'tax', 'withheld'], 900, 100),
    W('90000.00', 700, 140, 120, 22),            // right-aligned value in the box 1 cell
    ...label(['Social', 'security', 'tax', 'withheld'], 900, 200),   // box 4 label, value missing
    ...label(['Medicare', 'wages', 'and', 'tips'], 500, 300), W('98000.00', 520, 340, 90, 22),
    ...label(['Medicare', 'tax', 'withheld'], 900, 300), W('1305.00', 1000, 340, 90, 22),
  ];
  const r = vals(parseW2(words));
  check('layout: right-aligned wages found', r.wages === 90000, JSON.stringify(r));
  check('layout: box 2 not given the wages number', r.federalWithholding === null);
  check('layout: box 4 with no number is null', r.socialSecurityTaxWithheld === null);
  check('layout: medicare found', r.medicareTaxWithheld === 1305);
  check('layout: box 5 medicare wages found, not mixed with box 6', r.medicareWages === 98000, JSON.stringify(r));
  check('empty page gives five nulls', Object.values(parseW2([])).every((v) => v === null));
}

// 4. Adding W-2s.
{
  const t = sumW2s([{ wages: 100000.1, federalWithholding: 1 }, { wages: 20000.2, federalWithholding: 2, medicareTaxWithheld: 5, medicareWages: 20000.2 }, { medicareWages: 100000.1 }]);
  check('sum of two W-2s', t.wages === 120000.3 && t.federalWithholding === 3 && t.medicareTaxWithheld === 5 && t.medicareWages === 120000.3 && t.socialSecurityTaxWithheld === 0, JSON.stringify(t));
}

out(failures ? failures + ' FAILED' : 'ALL PASS');
if (failures) throw new Error('tests failed');
