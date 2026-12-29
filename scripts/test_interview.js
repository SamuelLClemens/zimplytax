// Tests for the interview logic (slice T5): showIf, answer to optimizer input, validation, and a
// full fictional run through the real optimizer. Fictional taxpayer only.
// Run: `jsc -m scripts/test_interview.js` or `node scripts/test_interview.js` from the repo root.
import { applyQuestionText, visibleQuestions, firstUnanswered, toOptimizerInput, validate, parseAmount, fbarSummary, usDayCount, neighbour, pages, progress, effectiveTest, hasSpousePay, ticked, describeAnswer, isAnswered } from '../site/js/lib/interview.js';
import { optimize } from '../site/js/tax/optimize.js';
import { rangeDays } from '../site/js/lib/calendar.js';

const isJsc = typeof read === 'function' && typeof process === 'undefined';
const fs = isJsc ? null : await import('node:fs');
const out = (s) => (isJsc ? print(s) : console.log(s));
import { setStrings, has } from '../site/js/lib/i18n.js';
import { findingsFor } from '../site/js/lib/checklist.js';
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
  check('navigation: back from wages is the previous visible question', neighbour(graph, {}, 'wages', -1).id === 'taxpayerAge65' && neighbour(graph, {}, 'status', -1) === null);
  // ZT-M8: questions with the same page tag that follow each other share one screen
  const pg = pages(graph, {});
  const me = pg.find((p) => p.name === 'me');
  check('pages: age, blind, dependent, children and other dependents share one page named after the first', !!me && me.id === 'taxpayerAge65' && me.members.map((m) => m.id).join() === 'taxpayerAge65,taxpayerBlind,canBeClaimedAsDependent,qualifyingChildren,otherDependents');
  check('pages: next from a later member goes to the page after', neighbour(graph, {}, 'otherDependents', 1).id === 'wages' && neighbour(graph, {}, 'medicareWages', 1).id === 'qualifiedTipsOrOvertime');
  // ZT-HONEST: the total is the same for every person on every screen, and the part and the bar never go back
  const walkers = { start: {}, single: { status: 'single', taxHomeForeign: true, citizenship: 'citizen', test: 'bfr', claimHousing: true, lastState: 'other' },
    partYear: { status: 'single', taxHomeForeign: true, citizenship: 'citizen', test: 'ppt' }, joint: { status: 'mfj', spouseHasIncome: true, sp_hasWages: true, sp_taxHomeForeign: true, sp_test: 'ppt' }, stayed: { taxHomeForeign: false } };
  for (const [name, a] of Object.entries(walkers)) {
    const steps = pages(graph, a).map((p) => progress(graph, a, p.id));
    const back = steps.findIndex((s, i) => i && (s.index < steps[i - 1].index || s.value <= steps[i - 1].value));
    check('progress: ' + name + ' sees 5 parts on all ' + steps.length + ' screens, starts in part 1, ends in part 5, never goes back',
      steps.every((s) => s.total === 5 && s.max === 500) && steps[0].index === 1 && steps[steps.length - 1].index === 5 && back === -1, JSON.stringify(steps[back] || steps[0]));
    check('progress: ' + name + ' passes through every part', new Set(steps.map((s) => s.index)).size === 5, [...new Set(steps.map((s) => s.index))].join());
  }
  // ZT-ONE: each W-2 amount is its own screen, in box order
  const w2 = ['wages', 'federalWithholding', 'socialSecurityTaxWithheld', 'medicareTaxWithheld', 'medicareWages'];
  check('pages: every W-2 amount has its own screen, in order', w2.every((id, i) => { const p = pg.find((x) => x.members.some((m) => m.id === id));
    return !!p && p.id === id && p.members.length === 1 && (i === 0 || neighbour(graph, {}, w2[i - 1], 1).id === id); }));
  check('pages: every member of a page has a prefill or is typed', pg.every((p) => p.members.length === 1 || p.members.every((m) => m.type !== 'info')));
  check('pages: the title and lead exist for every page name in en', [...new Set(graph.questions.filter((q) => q.page).map((q) => q.page))].every((n) => has('page.' + n + '.title') && has('page.' + n + '.lead')));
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
    socialSecurityTaxWithheld: 7440, medicareTaxWithheld: 1740, medicareWages: 120000, qualifiedTipsOrOvertime: false, taxableInterest: 0, estimatedTaxPayments: 0, otherIncome: false,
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
    // ZT-SPOUSE: the old question "spouse pay or other income" (spouseHasPay) is gone; it is split in two new ids.
    check('F8: a joint return with spouse income other than W-2 pay is flagged', flagsOf({ ...answers, status: 'mfj', spouseOtherIncome: true }).includes('MFJ_SPOUSE_OTHER_INCOME_NOT_COMPUTED'));
    check('F8: a joint return without it, and a single return, are not flagged', !flagsOf({ ...answers, status: 'mfj', spouseOtherIncome: false }).includes('MFJ_SPOUSE_OTHER_INCOME_NOT_COMPUTED') && !flagsOf({ ...answers, status: 'single', spouseOtherIncome: true }).includes('MFJ_SPOUSE_OTHER_INCOME_NOT_COMPUTED'));
    check('F8: both spouse income questions show only for mfj', ids({ status: 'mfj' }).includes('spouseHasW2') && ids({ status: 'mfj' }).includes('spouseOtherIncome') && !ids({ status: 'single' }).includes('spouseHasW2') && !ids({ status: 'single' }).includes('spouseOtherIncome'));
    check('ZT-SPOUSE: an old save with spouseHasPay is asked again, its answer is not reused', !graph.questions.some((q) => q.id === 'spouseHasPay') && firstUnanswered(graph, { ...answers, status: 'mfj', spouseHasPay: true, spouseAge65: false, spouseBlind: false }).id === 'spouseHasW2');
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

// 5. ZT-SPOUSE: a couple. The spouse answers the same questions (ids with the prefix sp_) and the engine uses both.
{
  const single = {
    status: 'mfj', taxpayerAge65: false, taxpayerBlind: false, spouseAge65: false, spouseBlind: false, spouseOtherIncome: false, canBeClaimedAsDependent: false,
    qualifyingChildren: 0, otherDependents: 0, wages: 140000, federalWithholding: 0, socialSecurityTaxWithheld: 8680, medicareTaxWithheld: 2030, medicareWages: 140000,
    qualifiedTipsOrOvertime: false, taxableInterest: 0, estimatedTaxPayments: 0, otherIncome: false, taxHomeForeign: true, citizenship: 'citizen', test: 'bfr', qualifyingDays: 365,
    usDays: [], travelDaysLost: 0, totalWorkdays: 250, usWorkdays: 0, claimHousing: false, israeliTax: 20000, ftcCarryover: 0, accounts: [], foreignTrust: false, lastState: 'FL'
  };
  const spouse = {
    spouseHasW2: true, sp_wages: 60000, sp_federalWithholding: 0, sp_socialSecurityTaxWithheld: 3720, sp_medicareTaxWithheld: 870, sp_medicareWages: 60000,
    sp_taxHomeForeign: true, sp_citizenship: 'citizen', sp_test: 'bfr', sp_qualifyingDays: 365, sp_usDays: [], sp_travelDaysLost: 0, sp_totalWorkdays: 250, sp_usWorkdays: 0, sp_israeliTax: 5000
  };
  const couple = { ...single, ...spouse };
  const spIds = (a) => ids(a).filter((x) => x.startsWith('sp_'));
  check('couple: no spouse block for a single person, a joint return without W-2 pay, or a separate return', spIds({ status: 'single', spouseHasW2: true }).length === 0 && spIds({ status: 'mfj', spouseHasW2: false }).length === 0 && spIds({ status: 'mfs', spouseHasW2: true }).length === 0 && !ids({ status: 'mfj', spouseHasW2: false }).includes('spouseIntro'));
  check('couple: with a spouse W-2 the spouse is asked the W-2 boxes, tax home and Israeli tax', ['sp_wages', 'sp_federalWithholding', 'sp_socialSecurityTaxWithheld', 'sp_medicareTaxWithheld', 'sp_medicareWages', 'sp_taxHomeForeign', 'sp_israeliTax'].every((id) => ids({ status: 'mfj', spouseHasW2: true }).includes(id)) && ids({ status: 'mfj', spouseHasW2: true }).includes('spouseIntro'));
  check('couple: the spouse calendar, days and workdays show only when the spouse is abroad', !spIds({ status: 'mfj', spouseHasW2: true }).includes('sp_usDays') && ['sp_usDays', 'sp_travelDaysLost', 'sp_totalWorkdays', 'sp_usWorkdays', 'sp_citizenship'].every((id) => spIds({ status: 'mfj', spouseHasW2: true, sp_taxHomeForeign: true }).includes(id)));
  check('couple: your answers do not open the spouse block, and the spouse answers do not open yours', !spIds({ status: 'mfj', spouseHasW2: true, taxHomeForeign: true, citizenship: 'citizen', test: 'ppt' }).includes('sp_usDays') && !ids({ status: 'mfj', spouseHasW2: true, sp_taxHomeForeign: true, sp_test: 'ppt' }).includes('usDays'));
  check('couple: the spouse test follows the spouse citizenship, not yours', spIds({ status: 'mfj', spouseHasW2: true, sp_taxHomeForeign: true, sp_citizenship: 'greencard-other', citizenship: 'citizen' }).includes('sp_testPpt') && !spIds({ status: 'mfj', spouseHasW2: true, sp_taxHomeForeign: true, sp_citizenship: 'greencard-other' }).includes('sp_test'));
  check('couple: a spouse who is neither a citizen nor a green card holder is never given the exclusion', effectiveTest({ sp_taxHomeForeign: true, sp_citizenship: 'other', sp_test: 'bfr' }, 'sp_') === 'none');
  check('couple: housing follows whoever is abroad, and asks whose form only when both are', ids({ status: 'mfj', spouseHasW2: true, sp_taxHomeForeign: true }).includes('claimHousing') && !ids({ status: 'mfj', spouseHasW2: true, sp_taxHomeForeign: true, claimHousing: true }).includes('housingClaimant') && ids({ status: 'mfj', spouseHasW2: true, sp_taxHomeForeign: true, taxHomeForeign: true, claimHousing: true }).includes('housingClaimant') && !ids({ status: 'mfj', spouseHasW2: false, sp_taxHomeForeign: true }).includes('claimHousing'));
  check('couple: every visible question is answered and the spouse block sits before the housing questions', firstUnanswered(graph, couple) === null && ids(couple).indexOf('sp_wages') < ids({ ...couple, claimHousing: true }).indexOf('housingExpenses'), String(firstUnanswered(graph, couple) && firstUnanswered(graph, couple).id));
  check('couple: a missing spouse answer keeps the interview open at that question', firstUnanswered(graph, { ...couple, sp_wages: undefined }).id === 'sp_wages' && firstUnanswered(graph, { ...couple, sp_totalWorkdays: undefined }).id === 'sp_totalWorkdays');
  const inp = toOptimizerInput(couple);
  check('couple: pay and W-2 boxes of both are added, your own pay is kept apart', inp.ret.wages === 200000 && inp.youWages === 140000 && inp.spouse.wages === 60000 && inp.ret.socialSecurityTaxWithheld === 12400 && inp.ret.medicareTaxWithheld === 2900 && inp.ret.medicareWages === 200000 && inp.ret.largestMedicareWages === 140000);
  check('couple: each person has an own Form 2555 input and own Israeli tax', inp.feie.test === 'bfr' && inp.spouse.feie.test === 'bfr' && inp.israeliTax === 20000 && inp.spouse.israeliTax === 5000 && inp.ret.spouseForm2555Info && inp.ret.form2555Info);
  check('couple: a single return is mapped as before (no spouse part)', toOptimizerInput({ ...single, ...spouse, status: 'single' }).spouse === undefined && toOptimizerInput({ ...single, ...spouse, status: 'single' }).ret.wages === 140000 && toOptimizerInput({ ...couple, spouseHasW2: false }).spouse === undefined && hasSpousePay(couple) && !hasSpousePay({ ...couple, status: 'mfs' }));
  check('couple: the spouse status counts as US only when it was asked and answered so', toOptimizerInput({ ...couple, sp_taxHomeForeign: true }).spouse.statusKnownUs === true && toOptimizerInput({ ...couple, sp_taxHomeForeign: false }).spouse.statusKnownUs === false && toOptimizerInput({ ...couple, sp_citizenship: 'other' }).spouse.statusKnownUs === false);
  const spPpt = toOptimizerInput({ ...couple, sp_test: 'ppt', sp_usDays: rangeDays(2026, '2026-03-01', '2026-03-31'), sp_travelDaysLost: 4 });
  check('couple: the spouse days abroad use the spouse calendar, yours stay at 365', spPpt.spouse.feie.fullDaysAbroad === 365 - 31 - 4 && spPpt.feie.fullDaysAbroad === 365);
  const spCustom = toOptimizerInput({ ...couple, sp_test: 'ppt', sp_periodChoice: 'custom', sp_periodStart: '2025-07-01', sp_periodOutsideUsDays: 10, sp_foreignWorkdaysInPeriod: 120 });
  check('couple: the spouse can pick other 12 months while you keep the year', spCustom.spouse.feie.periodStart === '2025-07-01' && spCustom.feie.periodStart === undefined && spCustom.spouse.feie.foreignWorkdays === 120 && spCustom.ret.spouseForm2555Info.periodStart === '2025-07-01' && spCustom.ret.form2555Info.periodStart === undefined);
  const sPeriod = graph.questions.find((q) => q.id === 'sp_periodOutsideUsDays');
  check('couple: the spouse period question is checked against the spouse period', validate(sPeriod, '200', { ...couple, sp_test: 'ppt', sp_periodChoice: 'custom', sp_periodStart: '2025-07-01' }) !== null && validate(sPeriod, '10', { ...couple, sp_test: 'ppt', sp_periodChoice: 'custom', sp_periodStart: '2025-07-01' }) === null);
  const spW = graph.questions.find((q) => q.id === 'sp_usWorkdays');
  check('couple: the spouse US workdays are checked against the spouse total, not yours', validate(spW, '200', { ...couple, totalWorkdays: 250, sp_totalWorkdays: 100 }) !== null && validate(spW, '200', { ...couple, totalWorkdays: 100, sp_totalWorkdays: 250 }) === null);
  const hProbe = (extra) => toOptimizerInput({ ...couple, claimHousing: true, housingExpenses: 30000, housingLocation: 'telAviv', ...extra });
  check('couple: housing goes on your form, or the spouse form when named, or the spouse form when only the spouse is abroad', hProbe({ housingClaimant: 'you' }).feie.claimHousing === true && hProbe({ housingClaimant: 'you' }).spouse.feie.claimHousing === false && hProbe({ housingClaimant: 'spouse' }).feie.claimHousing === false && hProbe({ housingClaimant: 'spouse' }).spouse.feie.claimHousing === true && hProbe({ taxHomeForeign: false }).spouse.feie.claimHousing === true && hProbe({ taxHomeForeign: false }).feie.claimHousing === false);
  const r = optimize(inp, figures);
  check('couple: the optimizer returns the four ways and picks one', r.options.length === 4 && ['B', 'Y', 'S', 'YS'].includes(r.winner) && r.options.every((o) => o.available));
  const un = optimize(toOptimizerInput({ ...couple, sp_citizenship: 'other' }), figures);
  check('couple: a spouse of unclear status gets a review flag and no exclusion', un.options.find((o) => o.id === 'B').result.flags.some((f) => f.code === 'SPOUSE_RESIDENCY_UNCLEAR') && un.options.find((o) => o.id === 'S').available === false && un.options.find((o) => o.id === 'Y').available === true);
  const sh = optimize(hProbe({ housingClaimant: 'you' }), figures).options.find((o) => o.id === 'B').result.flags.some((f) => f.code === 'HOUSING_SHARED_NOT_SPLIT');
  check('couple: housing shared by two people abroad is flagged for a professional', sh);
  check('couple: spouse other income is still flagged', optimize(toOptimizerInput({ ...couple, spouseOtherIncome: true }), figures).options[0].result.flags.some((f) => f.code === 'MFJ_SPOUSE_OTHER_INCOME_NOT_COMPUTED'));
}

// 6. ZT-OTHER-INCOME: every filer is asked about their own other income.
{
  const q = graph.questions.find((x) => x.id === 'otherIncome');
  check('other income: a yes or no question with nothing pre-selected and no condition', !!q && q.type === 'yesno' && !q.showIf && !q.page && q.prefill === undefined && q.optional !== true && q.default === undefined);
  const statuses = graph.questions.find((x) => x.id === 'status').options.map((o) => o.value);
  check('other income: asked for every filing status', statuses.length > 0 && statuses.every((status) => ids({ status }).includes('otherIncome')), statuses.join(' '));
  const full = {
    status: 'single', taxpayerAge65: false, taxpayerBlind: false, canBeClaimedAsDependent: false, qualifyingChildren: 0, otherDependents: 0,
    wages: 120000, federalWithholding: 5000, socialSecurityTaxWithheld: 7440, medicareTaxWithheld: 1740, medicareWages: 120000, qualifiedTipsOrOvertime: false,
    taxableInterest: 0, estimatedTaxPayments: 0, taxHomeForeign: false, israeliTax: 0, ftcCarryover: 0, accounts: [], foreignTrust: false, lastState: 'FL'
  };
  const old = { ...full };
  const before = JSON.stringify(old);
  const open = firstUnanswered(graph, old);
  check('other income: answers saved before this question are asked it once, and nothing else', !!open && open.id === 'otherIncome' && firstUnanswered(graph, { ...old, otherIncome: false }) === null && JSON.stringify(old) === before, open && open.id);
  const flagged = (a) => optimize(toOptimizerInput(a), figures).options.filter((o) => o.available).map((o) => o.result.flags.some((f) => f.code === 'OTHER_INCOME_NOT_COMPUTED'));
  check('other income: yes is flagged on every way compared, no is not', flagged({ ...full, otherIncome: true }).every((x) => x === true) && flagged({ ...full, otherIncome: false }).every((x) => x === false));
  const couple = { ...full, status: 'mfj', spouseAge65: false, spouseBlind: false, spouseHasW2: false, spouseOtherIncome: true, otherIncome: true };
  const both = optimize(toOptimizerInput(couple), figures).options[0].result.flags.map((f) => f.code);
  check('other income: a joint return with yes for both people shows both warnings', both.includes('OTHER_INCOME_NOT_COMPUTED') && both.includes('MFJ_SPOUSE_OTHER_INCOME_NOT_COMPUTED'), both.join(' '));
}

// 7. ZT-DIV-1: the list of income kinds. It is asked only after a yes, and it never changes a figure.
{
  const kinds = ['dividends', 'sales', 'israeliFund', 'rent', 'business', 'pension', 'company', 'other', 'unsure'];
  const list = graph.questions.find((x) => x.id === 'otherIncomeKinds');
  const spouseList = graph.questions.find((x) => x.id === 'spouseOtherIncomeKinds');
  check('income kinds: both lists hold the nine kinds in the same order', [list, spouseList].every((q) => q && q.type === 'checks' && q.options.map((o) => o.value).join() === kinds.join() && q.options.every((o) => o.label)));
  check('income kinds: every kind has a card with papers and a form', kinds.every((k) => ['what', 'p1', 'form'].every((x) => has('bring.' + k + '.' + x))));
  check('income kinds: asked right after a yes, never after a no or before an answer', ids({ otherIncome: true }).includes('otherIncomeKinds') && !ids({ otherIncome: false }).includes('otherIncomeKinds') && !ids({}).includes('otherIncomeKinds'));
  const couple = { status: 'mfj', spouseOtherIncome: true, otherIncome: false };
  check('income kinds: each person of a couple has an own list', ids(couple).includes('spouseOtherIncomeKinds') && !ids(couple).includes('otherIncomeKinds') && !ids({ ...couple, status: 'single' }).includes('spouseOtherIncomeKinds'));
  const old = {
    status: 'mfj', taxpayerAge65: false, taxpayerBlind: false, spouseAge65: false, spouseBlind: false, spouseHasW2: false, spouseOtherIncome: true, canBeClaimedAsDependent: false, qualifyingChildren: 0,
    otherDependents: 0, wages: 120000, federalWithholding: 5000, socialSecurityTaxWithheld: 7440, medicareTaxWithheld: 1740, medicareWages: 120000, qualifiedTipsOrOvertime: false, taxableInterest: 0,
    estimatedTaxPayments: 0, otherIncome: true, taxHomeForeign: true, citizenship: 'citizen', test: 'bfr', qualifyingDays: 365, usDays: [], travelDaysLost: 0, totalWorkdays: 250, usWorkdays: 0,
    claimHousing: false, israeliTax: 9000, ftcCarryover: 0, accounts: [], foreignTrust: false, lastState: 'FL'
  };
  const before = JSON.stringify(old);
  const open = visibleQuestions(graph, old).filter((q) => !isAnswered(q, old)).map((q) => q.id);
  check('income kinds: an old save with yes is asked the lists once and nothing else', open.join() === 'spouseOtherIncomeKinds,otherIncomeKinds' && JSON.stringify(old) === before, open.join());
  const now = { ...old, otherIncomeKinds: ['dividends', 'rent'], spouseOtherIncomeKinds: ['unsure'] };
  check('income kinds: after both lists nothing is open', visibleQuestions(graph, now).every((q) => isAnswered(q, now)));
  check('income kinds: an empty list is refused and does not count as an answer', !!validate(list, [], {}) && !!validate(list, undefined, {}) && validate(list, ['rent'], {}) === null && !isAnswered(list, { ...now, otherIncomeKinds: [] }));
  check('income kinds: an unknown or broken stored value is left out', ticked(list, { otherIncomeKinds: ['zzz', 'rent', 'dividends'] }).join() === 'dividends,rent' && ticked(list, { otherIncomeKinds: 'rent' }).length === 0 && ticked(list, {}).length === 0);
  check('income kinds: the check screen names the ticked kinds', describeAnswer(list, now) === 'Dividends, Rent', describeAnswer(list, now));
  const same = (a, b) => JSON.stringify(toOptimizerInput(a)) === JSON.stringify(toOptimizerInput(b)) && JSON.stringify(optimize(toOptimizerInput(a), figures)) === JSON.stringify(optimize(toOptimizerInput(b), figures));
  check('income kinds: no kind changes the engine input or any figure', same(old, now) && kinds.every((k) => same(old, { ...old, otherIncomeKinds: [k], spouseOtherIncomeKinds: [k] })));
  const flags = optimize(toOptimizerInput(now), figures).options[0].result.flags.map((f) => f.code);
  // An old save shows all it showed before the lists existed: every figure and every warning, with the lists still open.
  const rich = { ...old, accounts: [{ name: 'Fictional Bank', maxBalance: 900000, yearEnd: 900000 }], canBeClaimedAsDependent: true, qualifiedTipsOrOvertime: true };
  const found = (a) => { const input = toOptimizerInput(a), r = optimize(input, figures); return findingsFor(r.options.find((o) => o.id === r.winner), input, a, graph, figures).map((f) => f.id).join(); };
  const lists = { otherIncomeKinds: ['dividends'], spouseOtherIncomeKinds: ['rent'] };
  check('income kinds: an open list holds back no result and no warning', firstUnanswered(graph, rich) === null && found(rich) === found({ ...rich, ...lists }) && ['OTHER_INCOME_NOT_COMPUTED', 'MFJ_SPOUSE_OTHER_INCOME_NOT_COMPUTED', 'FBAR'].every((x) => found(rich).includes(x)), found(rich));
  check('income kinds: an answer the figures need still holds the result back', firstUnanswered(graph, { ...rich, wages: undefined }).id === 'wages');
  check('income kinds: both stops stay after the lists are answered', flags.includes('OTHER_INCOME_NOT_COMPUTED') && flags.includes('MFJ_SPOUSE_OTHER_INCOME_NOT_COMPUTED'));
}

out(failures === 0 ? 'ALL PASS' : failures + ' FAILED');
if (failures > 0) {
  if (!isJsc) process.exitCode = 1;
  throw new Error(failures + ' test(s) failed');
}
