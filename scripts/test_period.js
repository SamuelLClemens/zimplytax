// Tests for the chosen 12 months in a row (slice ZT-12M). Fictional taxpayers only, round figures.
// Run: `jsc -m scripts/test_period.js` or `node scripts/test_period.js` from the repo root.
import { checkPeriod, periodEnd, periodDayCount, daysInYearWithin, inPeriod } from '../site/js/tax/period.js';
import { computeForm2555 } from '../site/js/tax/feie.js';
import { applyQuestionText, visibleQuestions, firstUnanswered, toOptimizerInput, validate, describeAnswer } from '../site/js/lib/interview.js';
import { optimize } from '../site/js/tax/optimize.js';
import { rangeDays } from '../site/js/lib/calendar.js';
import { part23Texts } from '../site/js/forms/f2555-text.js';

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
const graph = applyQuestionText(JSON.parse(readText('site/data/interview.json')));
const ids = (a) => visibleQuestions(graph, a).map((q) => q.id);
const q = (id) => graph.questions.find((x) => x.id === id);
let failures = 0;
function check(name, cond, detail) {
  if (cond) out('PASS ' + name); else { failures++; out('FAIL ' + name + (detail ? ': ' + detail : '')); }
}

// 1. Date helpers.
check('period: 2025-07-01 ends 2026-06-30 and has 365 days', periodEnd('2025-07-01') === '2026-06-30' && periodDayCount('2025-07-01') === 365);
check('period: a leap year period has 366 days', periodEnd('2023-12-01') === '2024-11-30' && periodDayCount('2023-12-01') === 366);
check('period: 29 February start ends on 28 February a year later', periodEnd('2024-02-29') === '2025-02-28' && periodDayCount('2024-02-29') === 366);
check('period: days inside 2026 of a period that spans two tax years', daysInYearWithin('2025-07-01', 2026) === 181 && daysInYearWithin('2025-07-01', 2025) === 184);
check('period: a start of 2026-01-01 is exactly the year', daysInYearWithin('2026-01-01', 2026) === 365);
check('period: inPeriod is inclusive at both ends', inPeriod('2025-07-01', '2025-07-01') && inPeriod('2025-07-01', '2026-06-30') && !inPeriod('2025-07-01', '2026-07-01') && !inPeriod('2025-07-01', '2025-06-30'));
check('period: not real dates are refused', ['2025-02-30', '2025-13-01', '2025-7-1', '', 'abc', '2025-00-10'].every((d) => periodEnd(d) === null && !checkPeriod(d, 2026).ok));
check('period: ends before the tax year starts is refused', !checkPeriod('2024-12-31', 2026).ok && checkPeriod('2025-01-02', 2026).ok);
check('period: starts after the tax year ends is refused', !checkPeriod('2027-01-01', 2026).ok && checkPeriod('2026-12-31', 2026).ok);
check('period: not yet ended is refused when today is given', !checkPeriod('2026-07-01', 2026, '2026-12-08').ok && checkPeriod('2025-07-01', 2026, '2026-12-08').ok && checkPeriod('2025-12-08', 2026, '2026-12-08').ok && checkPeriod('2025-12-07', 2026, '2026-12-08').ok);

// 2. Interview graph.
const base = {
  status: 'single', taxpayerAge65: false, taxpayerBlind: false, canBeClaimedAsDependent: false,
  qualifyingChildren: 0, otherDependents: 0, wages: 120000, federalWithholding: 5000,
  socialSecurityTaxWithheld: 7440, medicareTaxWithheld: 1740, medicareWages: 120000, qualifiedTipsOrOvertime: false, taxableInterest: 0, estimatedTaxPayments: 0, otherIncome: false,
  taxHomeForeign: true, citizenship: 'citizen', test: 'ppt', usDays: rangeDays(2026, '2026-03-02', '2026-03-12'),
  travelDaysLost: 0, totalWorkdays: 250, usWorkdays: 0, claimHousing: false, israeliTax: 0, ftcCarryover: 0,
  accounts: [], foreignTrust: false, lastState: 'FL'
};
{
  check('graph: the choice shows for the days test only, and never needs an answer', ids(base).includes('periodChoice') && !ids({ ...base, test: 'bfr' }).includes('periodChoice') && !ids({ ...base, taxHomeForeign: false }).includes('periodChoice') && q('periodChoice').optional === true);
  check('graph: a green card holder on the days test also sees it', ids({ ...base, citizenship: 'greencard-other', testPpt: 'ppt' }).includes('periodChoice'));
  check('graph: the follow-ups show only for another period', !ids(base).includes('periodStart') && !ids({ ...base, periodChoice: 'calendar' }).includes('periodStart') && ['periodStart', 'periodOutsideUsDays', 'foreignWorkdaysInPeriod'].every((x) => ids({ ...base, periodChoice: 'custom' }).includes(x)));
  check('graph: usWorkdays is replaced by the in-period question for another period', ids(base).includes('usWorkdays') && !ids({ ...base, periodChoice: 'custom' }).includes('usWorkdays'));
  const done = { ...base, periodChoice: undefined, usWorkdays: 0 };
  const open = firstUnanswered(graph, done);
  check('graph: an old answer set without the choice is not asked it again', open === null || open.id !== 'periodChoice', open && open.id);
  check('graph: the review shows the default in words', describeAnswer(q('periodChoice'), {}) === 'The year 2026, January 1 to December 31');
}

// 3. Validation.
{
  const d = q('periodStart');
  check('validate: a good first day passes', validate(d, '2025-07-01', {}, '2026-12-08') === null);
  check('validate: an invalid date, a date out of range and the whole year are refused', ['2025-02-30', 'x', '2024-06-01', '2027-02-01', '2026-01-01'].every((v) => validate(d, v, {}, '2026-12-08') !== null));
  check('validate: a period that has not ended is refused', validate(d, '2026-07-01', {}, '2026-12-08') !== null);
  const o = q('periodOutsideUsDays');
  const a = { ...base, periodChoice: 'custom', periodStart: '2025-07-01' };
  check('validate: days in the US outside 2026 cannot be more than the days outside 2026', validate(o, '184', a) === null && validate(o, '185', a) !== null);
  const w = q('foreignWorkdaysInPeriod');
  check('validate: foreign workdays cannot exceed all workdays', validate(w, '250', a) === null && validate(w, '251', a) !== null);
}

// 4. Default: nothing changes.
{
  const plain = toOptimizerInput(base);
  const calendar = toOptimizerInput({ ...base, periodChoice: 'calendar', periodStart: '2025-07-01', periodOutsideUsDays: 50, foreignWorkdaysInPeriod: 1 });
  check('default: the calendar choice gives exactly the old input, even with stale custom answers', JSON.stringify(plain) === JSON.stringify(calendar));
  check('default: 365 qualifying days and 365 days abroad minus 11 US days', plain.feie.periodDays === 365 && plain.feie.qualifyingDays === 365 && plain.feie.fullDaysAbroad === 354 && !('periodStart' in plain.feie));
  const r = optimize(plain, figures);
  check('default: the exclusion is available and unchanged by the new code path', r.options.some((o) => o.id !== 'B' && o.available));
}

// 5. A person who moved in the middle of the year.
{
  // Moved abroad 1 July 2025. Period 2025-07-01 to 2026-06-30. One US trip of 10 days in Oct 2025
  // (outside 2026) and one of 5 days in 2026-03 (inside the period).
  const mover = { ...base, periodChoice: 'custom', periodStart: '2025-07-01', usDays: rangeDays(2026, '2026-03-02', '2026-03-06'),
    periodOutsideUsDays: 10, travelDaysLost: 2, totalWorkdays: 250, foreignWorkdaysInPeriod: 120 };
  const inp = toOptimizerInput(mover);
  check('mover: 365 day period, 181 days of it in 2026', inp.feie.periodDays === 365 && inp.feie.qualifyingDays === 181 && inp.feie.periodStart === '2025-07-01');
  check('mover: days abroad = 365 - 5 US days in the period - 10 outside - 2 lost', inp.feie.fullDaysAbroad === 348, String(inp.feie.fullDaysAbroad));
  check('mover: foreign workdays come from the in-period answer', inp.feie.foreignWorkdays === 120);
  const f = computeForm2555({ ...inp.feie, wages: 120000 }, figures);
  // Line 39 is 181/365 = 0.496 (three places); line 40 = 132,900 x 0.496 = 65,918 (rounded); wages 120,000 x 120/250 = 57,600.
  check('mover: the limit is prorated by 181/365 (line 39 = 0.496, line 40 = 65,918)', f.qualified && f.lines['38'] === 181 && f.lines['39'] === 0.496 && f.lines['40'] === 65918, JSON.stringify(f.lines));
  check('mover: foreign pay is only the in-period work (57,600), and is under the limit', f.lines['27'] === 57600 && f.excludedForeignEarnedIncome === 57600, String(f.excludedForeignEarnedIncome));
  check('mover: the engine flags that the 12 months were chosen', f.flags.some((x) => x.code === 'PPT_PERIOD_CHOSEN') && f.flags.some((x) => x.code === 'PARTIAL_YEAR_WORKDAYS'));
  const calendarFull = computeForm2555({ ...toOptimizerInput(base).feie, wages: 120000 }, figures);
  check('mover: never more than the calendar year result for the same pay split', f.excludedForeignEarnedIncome <= computeForm2555({ ...toOptimizerInput(base).feie, wages: 120000, foreignWorkdays: 250 }, figures).excludedForeignEarnedIncome && calendarFull.qualified);
  // 329 days abroad fails the test.
  const fail = toOptimizerInput({ ...mover, periodOutsideUsDays: 25, travelDaysLost: 3 });
  check('mover: 329 days abroad fails, 330 passes', fail.feie.fullDaysAbroad === 332 && !computeForm2555({ ...fail.feie, fullDaysAbroad: 329 }, figures).qualified && computeForm2555({ ...fail.feie, fullDaysAbroad: 330 }, figures).qualified);
}

// 6. Leap year period and the engine's own guards.
{
  const leap = computeForm2555({ taxHomeForeign: true, test: 'ppt', periodStart: '2023-12-01', periodDays: 366, qualifyingDays: 31, fullDaysAbroad: 340, wages: 100000, totalWorkdays: 250, foreignWorkdays: 250 }, figures);
  check('leap: a 366 day period is accepted', leap.qualified === true && leap.lines['38'] === 31);
  const bad1 = computeForm2555({ taxHomeForeign: true, test: 'ppt', periodDays: 364, fullDaysAbroad: 340, wages: 100000, totalWorkdays: 250, foreignWorkdays: 250 }, figures);
  const bad2 = computeForm2555({ taxHomeForeign: true, test: 'ppt', periodDays: 365, qualifyingDays: 366, fullDaysAbroad: 340, wages: 100000, totalWorkdays: 250, foreignWorkdays: 250 }, figures);
  check('engine: a period of 364 days and more qualifying days than period days are refused', !bad1.qualified && !bad2.qualified && bad2.flags.some((x) => x.code === 'PPT_PERIOD_INVALID'));
}

// 7. Period that spans two tax years: the other year's days are not claimed this year.
{
  const span = toOptimizerInput({ ...base, periodChoice: 'custom', periodStart: '2025-12-01', usDays: [], periodOutsideUsDays: 0, foreignWorkdaysInPeriod: 20 });
  check('span: qualifying days in 2026 = 334', span.feie.qualifyingDays === 334, String(span.feie.qualifyingDays));
  const early = toOptimizerInput({ ...base, periodChoice: 'custom', periodStart: '2025-01-02', usDays: [], periodOutsideUsDays: 0, foreignWorkdaysInPeriod: 1 });
  check('span: a period that ends on 2026-01-01 has one day in 2026', early.feie.qualifyingDays === 1);
}

// 8. Invalid chosen period stops the mapping instead of guessing.
{
  let threw = 0;
  for (const s of [undefined, 'abc', '2024-01-01', '2026-01-01']) {
    try { toOptimizerInput({ ...base, periodChoice: 'custom', periodStart: s }); } catch (e) { threw++; }
  }
  check('invalid: a missing or bad first day throws, never guesses', threw === 4, String(threw));
}

// 9. Forms text for line 16 and line 18.
{
  const info = toOptimizerInput({ ...base, periodChoice: 'custom', periodStart: '2025-07-01', usDays: rangeDays(2026, '2026-03-02', '2026-03-06').concat(rangeDays(2026, '2026-08-01', '2026-08-03')), periodOutsideUsDays: 4, foreignWorkdaysInPeriod: 100 }).ret.form2555Info;
  const t = part23Texts(info);
  check('forms: line 16 names the chosen 12 months', t['16.from'] === '07/01/2025' && t['16.through'] === '06/30/2026');
  check('forms: only the trips inside the period are listed on line 18', t['18.1.b'] === '03/02/2026' && t['18.1.c'] === '03/06/2026' && t['18.2.b'] === undefined);
  const none = part23Texts({ ...info, days: [] });
  check('forms: no sentence "entire 12-month period" when US days exist outside 2026', none['18.1.a'] === undefined);
  const dflt = part23Texts({ test: 'ppt', citizenship: 'citizen', days: [], year: 2026 });
  check('forms: the default still says the year 2026', dflt['16.from'] === '01/01/2026' && dflt['16.through'] === '12/31/2026' && dflt['18.1.a'] !== undefined);
}

out(failures === 0 ? 'ALL PASS' : failures + ' FAILED');
if (failures > 0) {
  if (!isJsc) process.exitCode = 1;
  throw new Error(failures + ' test(s) failed');
}
