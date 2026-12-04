// Tests for which values go on which IRS form field (slice T7 fixes). Pure: no PDF, no browser.
// They guard the mistakes a field map can hide: two lines sharing a field, a dollar amount in a count
// box, printed parentheses plus a minus sign, a made-up 0 on a line the engine did not compute.
// The PDF read-back itself runs in Chrome (scripts/verify_forms.py).
// Run: `node scripts/test_forms.js` or `jsc -m scripts/test_forms.js` from the repo root.
import { selectForms, blankLines, unmappedLines } from '../site/js/forms/select.js';
import { splitCountries } from '../site/js/forms/fill.js';
import { computeReturn } from '../site/js/tax/federal.js';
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
const maps = JSON.parse(readText('site/data/form-maps.json'));
const golden = (name) => JSON.parse(readText('scripts/golden/' + name)).input;

let failures = 0;
function check(name, cond, detail) {
  if (cond) out('PASS ' + name); else { failures++; out('FAIL ' + name + (detail ? ': ' + detail : '')); }
}
const asOption = (input) => ({ result: computeReturn({ ...input }, figures), form1116: null, form2555: null });
const forms = (option, input) => Object.fromEntries(selectForms(option, input).map((i) => [i.id, i]));

// 1. No two engine lines share a PDF field on any form.
for (const [id, m] of Object.entries(maps)) {
  if (!m || !m.file) continue;
  const used = {};
  let dup = '';
  for (const [key, names] of Object.entries({ ...(m.text || {}), ...(m.decimal || {}) })) {
    for (const n of [].concat(names)) { if (used[n] !== undefined) dup += key + ' and ' + used[n] + ' share ' + n + '; '; used[n] = key; }
  }
  check('map ' + id + ': no field used by two lines', dup === '', dup);
}

// 2. Schedule 8812 line 16b: the count and the dollar amount go to different boxes.
{
  const input = golden('f04-hoh-two-children-actc.json');
  const f = forms(asOption(input), input);
  const s8 = f.f1040s8;
  const t = maps.f1040s8.text;
  check('8812: 16b dollar amount is children x per-child figure', s8.values['16b'] === 3400, String(s8.values['16b']));
  check('8812: the children count is its own value', s8.values['16bCount'] === 2, String(s8.values['16bCount']));
  check('8812: count and amount have different fields', t['16bCount'] && t['16b'] && t['16bCount'] !== t['16b']);
  check('8812: amount goes to the "Enter the result" box (f2_4)', t['16b'] === 'f2_4[0]');
  check('8812: count goes to the count box (f2_3)', t['16bCount'] === 'f2_3[0]');
  check('8812: no non-zero line without a field', unmappedLines(maps.f1040s8, s8.values).length === 0, unmappedLines(maps.f1040s8, s8.values).join(','));
}

// 3. Schedule 1 line 8d: the form prints the parentheses, so the number is printed without a minus sign.
check('Schedule 1: line 8d is printed as a positive amount', (maps.f1040s1.printAbs || []).includes('8d'));
check('Schedule 1: only line 8d is made positive', JSON.stringify(maps.f1040s1.printAbs) === '["8d"]');

// 4. Form 1116 line 1a feeds column A and the total column, like lines 2 to 6.
{
  const a = [].concat(maps.f1116.text['1a']);
  check('1116: line 1a fills column A and the total', a.length === 2 && a.includes('f1_10[0]') && a.includes('f1_13[0]'), a.join(','));
}

// 5. Lines the engine did not compute stay blank.
{
  const b = blankLines([{ code: 'EIC_NOT_COMPUTED' }, { code: 'SCHEDULE_1A_NOT_COMPUTED' }, { code: 'ADDITIONAL_MEDICARE_TAX_NOT_COMPUTED' }, { code: 'TAX_TABLE_2026_INFERRED' }]);
  check('blank lines: 27a, 13a and 23 are blank when flagged', JSON.stringify(b.sort()) === '["13a","23","27a"]', b.join(','));
  check('blank lines: nothing blank without those flags', blankLines([{ code: 'TAX_TABLE_2026_INFERRED' }]).length === 0);
  const input = { ...golden('f03-single-no-feie.json'), mainHomeInUSMoreThanHalfYear: true };
  const f = forms(asOption(input), input);
  check('blank lines: 1040 carries 27a as blank when the earned income credit is not computed', f.f1040.blank.includes('27a'), JSON.stringify(f.f1040.blank));
}

// 6. Schedule B Part III: answered only when the question was answered.
{
  const base = { ...golden('f03-single-no-feie.json'), taxableInterest: 2000 };
  const yes = forms(asOption({ ...base, hasForeignAccount: true }), { ...base, hasForeignAccount: true }).f1040sb;
  const no = forms(asOption({ ...base, hasForeignAccount: false }), { ...base, hasForeignAccount: false }).f1040sb;
  const unanswered = forms(asOption(base), base).f1040sb;
  check('Part III: yes is passed on', yes && yes.partIII && yes.partIII.foreign === true);
  check('Part III: no is passed on', no && no.partIII === null || (no && no.partIII && no.partIII.foreign === false));
  check('Part III: unanswered question is left blank (no silent No)', !unanswered || unanswered.partIII === null);
}

// 6b. Schedule B line 8 (foreign trust) and line 7b (countries).
{
  const base = { ...golden('f03-single-no-feie.json'), taxableInterest: 2000, hasForeignAccount: true };
  const t = (v) => forms(asOption({ ...base, foreignTrust: v }), { ...base, foreignTrust: v }).f1040sb.partIII.trust;
  check('line 8: yes is passed on', t(true) === true);
  check('line 8: no is passed on', t(false) === false);
  check('line 8: unanswered stays blank (no silent No)', t(undefined) === undefined);
  const lone = { ...golden('f03-single-no-feie.json'), taxableInterest: 0, hasForeignAccount: false, foreignTrust: true };
  check('a foreign trust makes Part III required even with no accounts and little interest', !!forms(asOption(lone), lone).f1040sb);
  check('line 7b: one country', JSON.stringify(splitCountries(['Israel'])) === '["Israel",""]');
  check('line 7b: duplicates and blanks dropped', JSON.stringify(splitCountries(['Israel', ' Israel ', '', 'Cyprus'])) === '["Israel, Cyprus",""]');
  const many = splitCountries(['United Arab Emirates', 'Switzerland', 'Luxembourg', 'Netherlands']);
  check('line 7b: long list continues on the second line', many[0].length <= 40 && many[1].length > 0 && (many[0] + ', ' + many[1]).split(', ').length === 4, JSON.stringify(many));
  check('line 7b: nothing when there are no names', JSON.stringify(splitCountries([])) === '["",""]');
}

// 7. Every non-zero line of every golden return and fixture option has a field.
{
  let bad = '';
  const index = ['f01-single-feie-remote', 'f02-mfj-two-children-feie', 'f03-single-no-feie', 'f04-hoh-two-children-actc', 'f05-mfs-feie-interest',
    'f06-single-owes', 'f07-single-feie-table-both-lines', 'f08-hoh-wages-fully-excluded', 'f09-single-feie-mixed-methods', 'f10-hoh-ctc-phaseout-addback',
    'f11-hoh-actc-earned-income-cap', 'f12-mfj-three-children-part-iib', 'f13-mfj-aged-blind', 'f14-hoh-ftc-before-ctc'];
  for (const n of index) {
    const input = golden(n + '.json');
    for (const item of selectForms(asOption(input), input)) {
      const gaps = unmappedLines(maps[item.id], item.values);
      if (gaps.length) bad += n + ' ' + item.id + ': ' + gaps.join(',') + '; ';
    }
  }
  const fixture = JSON.parse(readText('scripts/fixtures/forms-cases.json'));
  for (const c of fixture.cases) {
    for (const o of optimize(c.input, figures).options.filter((x) => x.available)) {
      for (const item of selectForms(o, c.input.ret)) {
        const gaps = unmappedLines(maps[item.id], item.values);
        if (gaps.length) bad += c.id + '/' + o.id + ' ' + item.id + ': ' + gaps.join(',') + '; ';
      }
    }
  }
  check('every non-zero line on every form has a field', bad === '', bad);
}

out(failures === 0 ? 'ALL PASS' : failures + ' FAILED');
if (typeof process !== 'undefined' && failures) process.exitCode = 1;
