// Tests for the interview logic (slice T5): showIf, answer to optimizer input, validation, and a
// full fictional run through the real optimizer. Fictional taxpayer only.
// Run: `jsc -m scripts/test_interview.js` or `node scripts/test_interview.js` from the repo root.
import { visibleQuestions, firstUnanswered, toOptimizerInput, validate, parseAmount, fbarSummary, usDayCount, neighbour, effectiveTest } from '../site/js/lib/interview.js';
import { optimize } from '../site/js/tax/optimize.js';
import { rangeDays } from '../site/js/lib/calendar.js';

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
const graph = JSON.parse(readText('site/data/interview.json'));
const ids = (a) => visibleQuestions(graph, a).map((q) => q.id);

let failures = 0;
function check(name, cond, detail) {
  if (cond) out('PASS ' + name); else { failures++; out('FAIL ' + name + (detail ? ': ' + detail : '')); }
}

// 1. The graph itself is sound.
{
  const seen = new Set(); let bad = '';
  for (const q of graph.questions) {
    if (seen.has(q.id)) bad += 'duplicate ' + q.id + '; ';
    seen.add(q.id);
    if (!q.title || !q.explain || q.example === undefined) bad += q.id + ' lacks title, explain or example; ';
    for (const c of q.showIf || []) if (c.q !== undefined && !graph.questions.some((x) => x.id === c.q)) bad += q.id + ' showIf points at unknown ' + c.q + '; ';
  }
  check('graph: unique ids, explain and example on every question, showIf targets exist', bad === '', bad);
}

// 2. showIf behaviour.
{
  const base = ids({});
  check('showIf: spouse questions hidden by default', !base.includes('spouseAge65') && !base.includes('housingExpenses') && !base.includes('usDays'));
  check('showIf: spouse questions appear for mfj', ids({ status: 'mfj' }).includes('spouseAge65'));
  const abroad = ids({ taxHomeForeign: true, test: 'ppt' });
  check('showIf: abroad shows calendar and workdays, ppt hides qualifyingDays', abroad.includes('usDays') && abroad.includes('usWorkdays') && !abroad.includes('qualifyingDays'));
  check('showIf: bfr shows qualifyingDays', ids({ taxHomeForeign: true, citizenship: 'citizen', test: 'bfr' }).includes('qualifyingDays'));
  check('showIf: housing follow-ups only when claimed', ids({ taxHomeForeign: true, claimHousing: true }).includes('housingLocation') && !ids({ taxHomeForeign: true, claimHousing: false }).includes('housingLocation'));
  check('showIf: state note only for another state', ids({ lastState: 'other' }).includes('stateNote') && !ids({ lastState: 'FL' }).includes('stateNote'));
  check('navigation: back from wages is the previous visible question', neighbour(graph, {}, 'wages', -1).id === 'otherDependents' && neighbour(graph, {}, 'status', -1) === null);
}

// F15: the shekel help quotes the IRS yearly average page (2025 row, no 2026 row yet); keep both questions in step.
{
  const texts = ['israeliTax', 'housingExpenses'].map((id) => graph.questions.find((q) => q.id === id).explain);
  check('F15: both shekel questions quote the 2025 IRS average of 3.451 and say there is no 2026 rate yet', texts.every((t) => t.includes('3.451') && t.includes('no 2026 rate')));
  check('F15: the worked example divides by the same rate (40,000 / 3.451 = about 11,591)', Math.round(40000 / 3.451) === 11591 && graph.questions.find((q) => q.id === 'israeliTax').example.includes('11591'));
}

// 3. Validation.
{
  check('parseAmount: commas and dollar sign', parseAmount('$85,000.50') === 85000.5 && parseAmount('12a') === null && parseAmount('') === null && parseAmount('-5') === null);
  const count = graph.questions.find((q) => q.id === 'totalWorkdays');
  check('validate: count bounds', validate(count, '0') !== null && validate(count, '250') === null && validate(count, '400') !== null && validate(count, '2.5') !== null);
  check('validate: accounts need a name and a balance', validate({ type: 'accounts' }, [{ name: '', maxBalance: 5 }]) !== null && validate({ type: 'accounts' }, [{ name: 'B', maxBalance: NaN }]) !== null && validate({ type: 'accounts' }, [{ name: 'B', maxBalance: 5 }]) === null);
  const usw = graph.questions.find((q) => q.id === 'usWorkdays');
  check('validate: US workdays cannot exceed all workdays', validate(usw, '300', { totalWorkdays: 250 }) !== null && validate(usw, '250', { totalWorkdays: 250 }) === null && validate(usw, '10', {}) === null && validate(usw, '10') === null);
  check('housing: the employer housing question is gone (Form 2555 line 34 is the employer pay, audit finding B)', !graph.questions.some((q) => q.id === 'employerProvidedHousing') && !('employerProvidedHousing' in toOptimizerInput({ wages: 100000, taxHomeForeign: true, claimHousing: true, housingExpenses: 30000, housingLocation: 'telAviv', employerProvidedHousing: 5000 }).feie));
  const june = rangeDays(2026, '2026-03-02', '2026-03-12');
  check('calendar: a trip of 11 days', june.length === 11 && rangeDays(2026, '2026-03-12', '2026-03-02').length === 0 && usDayCount([...june, june[0]]) === 11);
  check('fbar: threshold is more than 10,000', !fbarSummary([{ maxBalance: 10000 }]).required && fbarSummary([{ maxBalance: 10001 }]).required);
}

// 4. A fictional person answers everything; the optimizer runs on the mapped input.
{
  const answers = {
    status: 'single', taxpayerAge65: false, taxpayerBlind: false, canBeClaimedAsDependent: false,
    qualifyingChildren: 0, otherDependents: 0, wages: 120000, federalWithholding: 5000,
    socialSecurityTaxWithheld: 7440, medicareTaxWithheld: 1740, medicareWages: 120000, qualifiedTipsOrOvertime: false, taxableInterest: 0, estimatedTaxPayments: 0,
    taxHomeForeign: true, citizenship: 'citizen', test: 'bfr', usDays: rangeDays(2026, '2026-03-02', '2026-03-12'), qualifyingDays: 365,
    travelDaysLost: 0, totalWorkdays: 250, usWorkdays: 0, claimHousing: false, israeliTax: 0, ftcCarryover: 0,
    accounts: [{ name: 'Example Bank', country: 'Israel', maxBalance: 18000 }], foreignTrust: false, lastState: 'FL'
  };
  // F1: green card holders. The residence-abroad proof (bfr) is hidden unless a citizen or a treaty-country national.
  {
    const abroad = { taxHomeForeign: true };
    check('F1: a citizen sees the test question and not the days-only one', ids({ ...abroad, citizenship: 'citizen' }).includes('test') && !ids({ ...abroad, citizenship: 'citizen' }).includes('testPpt'));
    check('F1: a treaty-country green card holder sees the test question', ids({ ...abroad, citizenship: 'greencard-treaty' }).includes('test'));
    check('F1: another green card holder sees only the days-only question', ids({ ...abroad, citizenship: 'greencard-other' }).includes('testPpt') && !ids({ ...abroad, citizenship: 'greencard-other' }).includes('test') && !ids({ ...abroad, citizenship: 'greencard-other', test: 'bfr' }).includes('qualifyingDays'));
    check('F1: citizenship is asked only when the tax home is abroad', !ids({ taxHomeForeign: false }).includes('citizenship') && ids(abroad).includes('citizenship'));
    check('F1: an old saved bfr answer is ignored for a green card holder without treaty', effectiveTest({ ...abroad, citizenship: 'greencard-other', test: 'bfr', testPpt: 'ppt' }) === 'ppt' && effectiveTest({ ...abroad, citizenship: 'greencard-other', test: 'bfr' }) === undefined);
    check('F1: mapping passes the eligibility and the right test', toOptimizerInput({ ...answers, citizenship: 'greencard-other', testPpt: 'ppt' }).feie.test === 'ppt' && toOptimizerInput({ ...answers, citizenship: 'greencard-other', testPpt: 'ppt' }).feie.bfrEligible === false && toOptimizerInput(answers).feie.bfrEligible === true);
    check('F1: a missing citizenship answer keeps the interview open', firstUnanswered(graph, { ...answers, citizenship: undefined }).id === 'citizenship');
    const gc = toOptimizerInput({ ...answers, citizenship: 'greencard-other', testPpt: 'none' });
    const opts = optimize(gc, figures).options;
    check('F1: with no test met, the exclusion options are unavailable', opts.filter((o) => o.id !== 'B').every((o) => o.available === false) && opts.some((o) => o.id === 'B' && o.available), opts.map((o) => o.id + ':' + o.available).join(' '));
    const forced = optimize({ ...toOptimizerInput(answers), feie: { ...toOptimizerInput(answers).feie, bfrEligible: false } }, figures).options;
    check('F1: the engine itself refuses bfr when the person is not eligible', forced.filter((o) => o.id !== 'B').every((o) => o.available === false), forced.map((o) => o.id + ':' + o.available).join(' '));
  }
  // F6: travel days that are not full days abroad reduce the physical presence count.
  {
    const ppt = { ...answers, test: 'ppt', usDays: rangeDays(2026, '2026-03-01', '2026-03-31') };
    const full = (a) => toOptimizerInput(a).feie.fullDaysAbroad;
    check('F6: no travel days lost leaves 365 minus the US days', full(ppt) === 365 - 31, String(full(ppt)));
    check('F6: travel days lost are taken off the days abroad', full({ ...ppt, travelDaysLost: 4 }) === 365 - 31 - 4, String(full({ ...ppt, travelDaysLost: 4 })));
    const jan = { ...ppt, usDays: rangeDays(2026, '2026-01-01', '2026-01-31') };
    const feieOf = (a) => optimize(toOptimizerInput(a), figures).options.filter((o) => o.id !== 'B').some((o) => o.available);
    check('F6: 330 days abroad passes the test and 329 fails it', full({ ...jan, travelDaysLost: 4 }) === 330 && full({ ...jan, travelDaysLost: 5 }) === 329 && feieOf({ ...jan, travelDaysLost: 4 }) && !feieOf({ ...jan, travelDaysLost: 5 }));
    check('F6: the question shows only when the tax home is abroad, and caps at 60', ids({ taxHomeForeign: true }).includes('travelDaysLost') && !ids({ taxHomeForeign: false }).includes('travelDaysLost') && validate(graph.questions.find((q) => q.id === 'travelDaysLost'), '61') !== null);
  }
  // F4 and T15: the senior deduction and Additional Medicare Tax are computed from the interview answers.
  {
    const resOf = (a) => optimize(toOptimizerInput(a), figures).options.find((x) => x.id === 'B').result;
    const flagsOf = (a) => resOf(a).flags.map((f) => f.code);
    check('F4: no flag for a plain W-2 return', !flagsOf(answers).includes('SCHEDULE_1A_NOT_COMPUTED') && resOf(answers).lines['23'] === 0);
    check('T15: box 5 over the threshold gives Additional Medicare Tax even when box 1 is under it', resOf({ ...answers, wages: 150000, medicareWages: 210000 }).lines['23'] === 90);
    check('T15: box 1 over but box 5 under the threshold gives none', resOf({ ...answers, wages: 210000, medicareWages: 150000 }).lines['23'] === 0);
    check('F4: tips or overtime reach the Schedule 1-A flag and leave line 13a at 0', flagsOf({ ...answers, qualifiedTipsOrOvertime: true }).includes('SCHEDULE_1A_NOT_COMPUTED') && resOf({ ...answers, qualifiedTipsOrOvertime: true }).lines['13a'] === 0);
    check('T15: age 65 gives the senior deduction, reduced by the MAGI rule (120,000: 6,000 - 6% x 45,000 = 3,300)', resOf({ ...answers, taxpayerAge65: true }).lines['13a'] === 3300, String(resOf({ ...answers, taxpayerAge65: true }).lines['13a']));
    check('T15: the spouse question is asked only for a spouse of 65 or older', !ids({ status: 'mfj' }).includes('spouseValidSsn') && ids({ status: 'mfj', spouseAge65: true }).includes('spouseValidSsn') && !ids({ status: 'single', spouseAge65: true }).includes('spouseValidSsn'));
    const mfj = { ...answers, status: 'mfj', spouseAge65: true, taxpayerAge65: false, wages: 60000, medicareWages: 60000, medicareTaxWithheld: 870 };
    check('T15: a spouse with a valid SSN gets the 6,000, one without gets nothing', resOf({ ...mfj, spouseValidSsn: true }).lines['13a'] === 6000 && resOf({ ...mfj, spouseValidSsn: false }).lines['13a'] === 0);
    check('F8: a joint return with spouse pay is flagged', flagsOf({ ...answers, status: 'mfj', spouseHasPay: true }).includes('MFJ_SPOUSE_INCOME_NOT_COMPUTED'));
    check('F8: a joint return without spouse pay, and a single return, are not flagged', !flagsOf({ ...answers, status: 'mfj', spouseHasPay: false }).includes('MFJ_SPOUSE_INCOME_NOT_COMPUTED') && !flagsOf({ ...answers, status: 'single', spouseHasPay: true }).includes('MFJ_SPOUSE_INCOME_NOT_COMPUTED'));
    check('F8: the spouse pay question shows only for mfj', ids({ status: 'mfj' }).includes('spouseHasPay') && !ids({ status: 'single' }).includes('spouseHasPay'));
    check('F4: both new questions are asked and block until answered', firstUnanswered(graph, { ...answers, medicareWages: undefined }).id === 'medicareWages' && firstUnanswered(graph, { ...answers, qualifiedTipsOrOvertime: undefined }).id === 'qualifiedTipsOrOvertime');
  }
  check('foreign trust question is asked and maps to the input', ids(answers).includes('foreignTrust') && toOptimizerInput(answers).ret.foreignTrust === false && toOptimizerInput({ ...answers, foreignTrust: true }).ret.foreignTrust === true);
  check('flow: a missing foreign trust answer keeps the interview open', firstUnanswered(graph, { ...answers, foreignTrust: undefined }).id === 'foreignTrust');
  check('flow: every visible question is answered', firstUnanswered(graph, answers) === null, String(firstUnanswered(graph, answers) && firstUnanswered(graph, answers).id));
  const input = toOptimizerInput(answers);
  check('mapping: days abroad is 365 minus US days, foreign account flagged', input.feie.fullDaysAbroad === 354 && input.ret.hasForeignAccount === true && input.feie.foreignWorkdays === 250);
  const r = optimize(input, figures);
  // Same numbers as golden o1 (wages 120,000, withholding 5,000, no Israeli tax): A wins with net 5,000, B is -12,570.
  check('result: exclusion wins, net 5,000 against -12,570', r.winner === 'A' && r.options[1].net === 5000 && r.options[0].net === -12570, JSON.stringify(r.options.map((o) => o.net)));

  const us = toOptimizerInput({ ...answers, taxHomeForeign: false });
  const r2 = optimize(us, figures);
  check('result: not abroad leaves only the credit', r2.winner === 'B' && r2.options[1].available === false);
  const many = toOptimizerInput({ ...answers, test: 'ppt', usDays: rangeDays(2026, '2026-01-01', '2026-02-15') });
  check('mapping: 46 US days gives 319 days abroad, under 330', many.feie.fullDaysAbroad === 319 && optimize(many, figures).options[1].available === false);
}

out(failures === 0 ? 'ALL PASS' : failures + ' FAILED');
if (failures > 0) {
  if (!isJsc) process.exitCode = 1;
  throw new Error(failures + ' test(s) failed');
}
