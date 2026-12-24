// Tests for which values go on which IRS form field (slice T7 fixes). Pure: no PDF, no browser.
// They guard the mistakes a field map can hide: two lines sharing a field, a dollar amount in a count
// box, printed parentheses plus a minus sign, a made-up 0 on a line the engine did not compute.
// The PDF read-back itself runs in Chrome (scripts/verify_forms.py).
// Run: `node scripts/test_forms.js` or `jsc -m scripts/test_forms.js` from the repo root.
import { selectForms, blankLines, unmappedLines, schedule8812Item } from '../site/js/forms/select.js';
import { splitCountries } from '../site/js/forms/fill.js';
import { computeReturn } from '../site/js/tax/federal.js';
import { optimize } from '../site/js/tax/optimize.js';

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
  const b = blankLines([{ code: 'EIC_NOT_COMPUTED' }, { code: 'SCHEDULE_1A_NOT_COMPUTED' }, { code: 'TAX_TABLE_2026_INFERRED' }]);
  check('blank lines: 27a and 13a are blank when flagged', JSON.stringify(b.sort()) === '["13a","27a"]', b.join(','));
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
    'f11-hoh-actc-earned-income-cap', 'f12-mfj-three-children-part-iib', 'f13-mfj-aged-blind', 'f14-hoh-ftc-before-ctc',
    'f15-single-senior-above-magi', 'f16-single-additional-medicare-tax', 'f17-mfj-feie-seniors-magi-addback', 'f18-mfj-senior-spouse-no-ssn'];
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

// 7b. Schedule 1-A (senior deduction), Schedule 2 and Form 8959 are attached only when they carry something.
{
  const of = (n) => { const input = golden(n + '.json'); return forms(asOption(input), input); };
  const f15 = of('f15-single-senior-above-magi');
  check('1-A: attached for a senior, fills lines 3, 37 to 44', f15.f1040s1a && f15.f1040s1a.values['44'] === 4500 && f15.f1040s1a.values['3'] === 100000 && f15.f1040s1a.values['1'] === undefined, JSON.stringify(f15.f1040s1a && f15.f1040s1a.values));
  check('1-A: no Schedule 2 or Form 8959 without Additional Medicare Tax', !f15.f1040s2 && !f15.f8959);
  const f17 = of('f17-mfj-feie-seniors-magi-addback');
  check('1-A: with excluded income lines 1, 2b, 2e and 3 are filled', f17.f1040s1a.values['2b'] === 132900 && f17.f1040s1a.values['2e'] === 132900 && f17.f1040s1a.values['3'] === 160000);
  const f16 = of('f16-single-additional-medicare-tax');
  check('Schedule 2: 17b, 17d, 20 and 21 carry the Additional Medicare Tax', f16.f1040s2 && ['17b', '17d', '20', '21'].every((k) => f16.f1040s2.values[k] === 450), JSON.stringify(f16.f1040s2 && f16.f1040s2.values));
  check('8959: Parts I, IV and V are filled', f16.f8959 && f16.f8959.values['7'] === 450 && f16.f8959.values['18'] === 450 && f16.f8959.values['22'] === 450 && f16.f8959.values['24'] === 450, JSON.stringify(f16.f8959 && f16.f8959.values));
  check('1040: line 25c is filled from Form 8959 and left out at 0', f16.f1040.values['25c'] === 450 && !('25c' in f15.f1040.values));
  check('1-A and 8959 maps have their own fields', !!maps.f1040s1a && !!maps.f8959 && !!maps.f1040s2 && maps.f1040.text['25c'] === 'f2_22[0]');
  const f10 = of('f10-hoh-ctc-phaseout-addback');
  check('8959: attached for a withholding above 1.45% too', !!f10.f8959 && f10.f8959.values['22'] === 453);
  const tips = { ...golden('f15-single-senior-above-magi.json'), qualifiedTipsOrOvertime: true };
  check('1-A: tips or overtime leave Schedule 1-A out and 13a blank', !forms(asOption(tips), tips).f1040s1a && forms(asOption(tips), tips).f1040.blank.includes('13a'));
}

// 7c. Form 8960: Schedule 2 keeps the two taxes apart (NIIT on lines 6 and 15, Additional Medicare Tax on 17b).
{
  const of = (input) => forms(asOption(input), input);
  const only = of(golden('f23-mfs-feie-interest-niit.json'));
  check('8960: lines 1 to 17 are filled', only.f8960 && only.f8960.values['1'] === 22000 && only.f8960.values['13'] === 146000 && only.f8960.values['17'] === 798, JSON.stringify(only.f8960 && only.f8960.values));
  check('Schedule 2, NIIT only: lines 6, 15 and 21, no Medicare line', JSON.stringify(only.f1040s2.values) === JSON.stringify({ 6: 798, 15: 798, 21: 798 }), JSON.stringify(only.f1040s2.values));
  const both = of(golden('f05-mfs-feie-interest.json'));
  check('Schedule 2, both taxes: 6 = 95, 17b = 315, 21 = 410', both.f1040s2.values['6'] === 95 && both.f1040s2.values['17b'] === 315 && both.f1040s2.values['20'] === 315 && both.f1040s2.values['21'] === 410 && both.f1040.values['23'] === 410, JSON.stringify(both.f1040s2.values));
  const zero = of({ filingStatus: 'mfj', wages: 260000, taxableInterest: 0, federalWithholding: 0, medicareWages: 0 });
  check('8960: attached when MAGI is over the threshold with no investment income, Schedule 2 untouched', zero.f8960 && zero.f8960.values['17'] === 0 && !zero.f1040s2);
  check('8960: every line has a field', unmappedLines(maps.f8960, only.f8960.values).length === 0 && unmappedLines(maps.f1040s2, both.f1040s2.values).length === 0);
}

// 7d. Form 6251: attached only when required; tax it adds goes to Schedule 2 lines 2 and 3, and line 21 stays empty.
{
  const ctx = { foreignWages: 260000, excluded: 0, grossIncomeAllSources: 260000, foreignTax: 10000, carryover: 0 };
  const input = { filingStatus: 'single', wages: 260000, federalWithholding: 0, medicareWages: 0, foreignTaxCredit: 54504, amtForeignTax: ctx };
  const due = forms(asOption(input), input);
  check('6251: filled, in the map, line 11 is 34,174', due.f6251 && due.f6251.values['11'] === 34174 && unmappedLines(maps.f6251, due.f6251.values).length === 0, JSON.stringify(due.f6251 && due.f6251.values));
  check('Schedule 2, AMT only: lines 2 and 3, no line 21', JSON.stringify(due.f1040s2.values) === JSON.stringify({ 2: 34174, 3: 34174 }) && unmappedLines(maps.f1040s2, due.f1040s2.values).length === 0, JSON.stringify(due.f1040s2.values));
  const none = { filingStatus: 'single', wages: 60000, federalWithholding: 0 };
  check('6251: not attached when line 7 is not above line 10', !forms(asOption(none), none).f6251);
}

// 8. Schedule 8812 Yes/No boxes: each answer follows from the numbers printed on the form.
{
  const boxesOf = (n) => { const input = golden(n + '.json'); return forms(asOption(input), input) .f1040s8; };
  const withFig = (n) => { const input = golden(n + '.json'); return Object.fromEntries(selectForms(asOption(input), input, figures).map((i) => [i.id, i])).f1040s8; };
  const f04 = withFig('f04-hoh-two-children-actc');
  const f04s = asOption(golden('f04-hoh-two-children-actc.json')).result.schedule8812;
  check('8812: line 12 Yes when line 8 is more than line 11', f04s['8'] > f04s['11'] && f04.boxes.includes('line12Yes') && !f04.boxes.includes('line12No'), JSON.stringify(f04.boxes));
  check('8812: line 19 Yes when line 18a is more than $2,500', f04s.partIIA['18a'] > 2500 && f04.boxes.includes('line19Yes'), JSON.stringify(f04.boxes));
  check('8812: Yes boxes always come with a field name in the map', f04.boxes.every((b) => maps.f1040s8.boxes[b]));
  const f12 = withFig('f12-mfj-three-children-part-iib');
  check('8812: 16b at or over $5,100 ticks Yes', f12.values['16b'] >= 5100 && f12.boxes.includes('line16bYes') && !f12.boxes.includes('line16bNo'), JSON.stringify(f12.boxes) + ' 16b=' + f12.values['16b']);
  check('8812: 16b under $5,100 ticks No', f04.values['16b'] < 5100 && f04.boxes.includes('line16bNo') && !f04.boxes.includes('line16bYes'), JSON.stringify(f04.boxes));
  check('8812: without the figures the 16b box stays blank', !boxesOf('f04-hoh-two-children-actc').boxes.some((b) => b.startsWith('line16b')));
  // End to end, from a full return: low wages reach line 19 No (line 19 blank), very high wages reach line 12 No.
  const lowIn = { ...golden('f04-hoh-two-children-actc.json'), wages: 2000 }, highIn = { ...golden('f04-hoh-two-children-actc.json'), wages: 400000 };
  const lowItem = selectForms(asOption(lowIn), lowIn, figures).find((i) => i.id === 'f1040s8'), highItem = selectForms(asOption(highIn), highIn, figures).find((i) => i.id === 'f1040s8');
  check('8812: low wages tick line 12 Yes and line 19 No, and line 19 is blank', lowItem.boxes.includes('line12Yes') && lowItem.boxes.includes('line19No') && lowItem.blank.includes('19'), JSON.stringify(lowItem.boxes) + JSON.stringify(lowItem.blank));
  check('8812: very high wages tick line 12 No and no later question', highItem.boxes.includes('line12No') && !highItem.boxes.some((b) => b.startsWith('line19') || b.startsWith('line16b')), JSON.stringify(highItem.boxes));
  const base = { '8': 2000, '11': 0, partIIA: null };
  check('8812: line 12 No when line 8 is not more than line 11', schedule8812Item({ ...base, '8': 500, '11': 500 }, figures).boxes.join() === 'line12No');
  check('8812: no part II boxes before the engine reached them', schedule8812Item(base, figures).boxes.join() === 'line12Yes');
  const low = schedule8812Item({ ...base, partIIA: { '16a': 1000, '16b': 1700, '17': 1000, '18a': 2000, '19': 0, '20': 0 } }, figures);
  check('8812: line 19 No when 18a is not over $2,500, and line 19 stays blank', low.boxes.includes('line19No') && low.blank.includes('19'), JSON.stringify(low));
  check('8812: nothing ticked for line 19 and 16b when part II-A stopped early', schedule8812Item({ ...base, partIIA: { '16a': 0 } }, figures).boxes.join() === 'line12Yes');
  check('8812: map has Yes and No for each of the three questions', ['line12', 'line19', 'line16b'].every((q) => maps.f1040s8.boxes[q + 'Yes'] && maps.f1040s8.boxes[q + 'No']));
}

// 9. Form 1116: general category box, and the foreign tax in Part II column (t) as well as the total (u).
{
  check('1116: the general category box is in the map', typeof (maps.f1116.boxes || {}).generalCategory === 'string' && /c1_1\[1\]$/.test(maps.f1116.boxes.generalCategory));
  const l8 = [].concat(maps.f1116.text['8']);
  check('1116: line 8 fills column (t), column (u) of row A and the total line', l8.includes('f1_60[0]') && l8.includes('f1_61[0]') && l8.includes('f1_82[0]'), l8.join(','));
  const fx = JSON.parse(readText('scripts/fixtures/forms-cases.json')).cases.find((c) => c.id === 'o2-credit-covers-tax');
  const o = optimize(fx.input, figures).options.find((x) => x.id === 'B');
  const item = selectForms(o, fx.input.ret, figures).find((i) => i.id === 'f1116');
  check('1116: the item asks for the general category box', item && item.boxes.join() === 'generalCategory');
}

// 10. Form 1116 left out when it would say nothing (credit 0 and no taxes available for credit on line 14); kept when it carries tax forward.
{
  const cases = JSON.parse(readText('scripts/fixtures/forms-cases.json')).cases;
  const pick = (id, opt) => { const c = cases.find((x) => x.id === id); return selectForms(optimize(c.input, figures).options.find((x) => x.id === opt), c.input.ret, figures).some((i) => i.id === 'f1116'); };
  const o2c = optimize(cases.find((x) => x.id === 'o2-credit-covers-tax').input, figures).options.find((x) => x.id === 'C').form1116;
  check('1116 zero credit: test case has credit 0 and line 14 of 0', o2c.credit === 0 && o2c.lines['14'] === 0);
  check('1116 zero credit, line 14 of 0: left out', pick('o2-credit-covers-tax', 'C') === false);
  check('1116 zero credit, line 14 of 0 (another case): left out', pick('o6-us-workdays', 'C') === false);
  const o7c = optimize(cases.find((x) => x.id === 'o7-mfj-spouse-flags').input, figures).options.find((x) => x.id === 'C');
  check('1116 zero credit but 3,280 carried forward: kept', o7c.credit === 0 && o7c.form1116.lines['14'] > 0 && pick('o7-mfj-spouse-flags', 'C') === true);
  check('1116 with a credit: kept', pick('o2-credit-covers-tax', 'B') === true);
}

// 11. Form 2555 line 25 (meals and lodging, section 119) is not computed by the engine, so it stays blank.
{
  const fx = JSON.parse(readText('scripts/fixtures/forms-cases.json')).cases[0];
  const o = optimize(fx.input, figures).options.find((x) => x.form2555 && x.form2555.lines);
  const item = selectForms(o, fx.input.ret, figures).find((i) => i.id === 'f2555');
  check('2555: line 25 is blank (flag MEALS_LODGING_NOT_COMPUTED)', item && item.blank.join() === '25', item && item.blank.join());
  check('2555: line 26 is still printed', item && maps.f2555.text['26'] && typeof item.values['26'] === 'number');
  check('blank rule: the flag names line 25', JSON.stringify(blankLines([{ code: 'MEALS_LODGING_NOT_COMPUTED' }])) === '["25"]');
}

// 12. unmappedLines no longer ignores zero lines, except those a map lists as blank when zero.
{
  const m = { text: { a: 'x' }, blankWhenZero: ['z'] };
  check('unmappedLines: a non-zero line without a field is reported', unmappedLines(m, { a: 1, b: 5 }).join() === 'b');
  check('unmappedLines: a zero line without a field is reported', unmappedLines(m, { a: 1, b: 0 }).join() === 'b');
  check('unmappedLines: a listed zero line is allowed', unmappedLines(m, { a: 1, z: 0 }).length === 0);
  check('unmappedLines: a listed line that is not zero is reported', unmappedLines(m, { z: 3 }).join() === 'z');
  check('unmappedLines: mapped lines are fine at zero', unmappedLines(m, { a: 0 }).length === 0);
}

// 13. ZT-SPOUSE: a joint return where both spouses exclude pay gets two Forms 2555 (one each), one Form 1116, and one 1040.
{
  const c = JSON.parse(readText('scripts/fixtures/forms-cases.json')).cases.find((x) => x.id === 'c1-couple-both-abroad');
  const both = optimize(c.input, figures).options.find((x) => x.id === 'YS');
  const items = selectForms(both, c.input.ret, figures);
  const f2555 = items.filter((i) => i.id === 'f2555');
  check('couple: two Forms 2555, yours first and the spouse form keyed apart', f2555.length === 2 && f2555[0].key === undefined && f2555[1].key === 'f2555-spouse' && f2555[1].who === 'spouse');
  check('couple: the two forms carry their own exclusion (132,900 and 60,000), one 1040 and one Form 1116', f2555[0].values['45'] === 132900 && f2555[1].values['45'] === 60000 && items.filter((i) => i.id === 'f1040').length === 1 && items.filter((i) => i.id === 'f1116').length <= 1);
  const only = optimize(c.input, figures).options.find((x) => x.id === 'Y');
  check('couple: when only you exclude there is one Form 2555', selectForms(only, c.input.ret, figures).filter((i) => i.id === 'f2555').length === 1);
  check('couple: the screen lists the blank items of the second Form 2555', /form: "f2555-spouse", key: "forms\.blank\.4"/.test(readText('site/js/lib/findings.js')) && JSON.parse(readText('site/data/i18n/en.json'))['forms.blank.4'].startsWith('On the second Form 2555'));
}

out(failures === 0 ? 'ALL PASS' : failures + ' FAILED');
if (typeof process !== 'undefined' && failures) process.exitCode = 1;
