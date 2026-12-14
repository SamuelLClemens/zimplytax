// ZT-P7: known-answer tests for the 7 groups of figures that had fewer than 3 sources, plus the
// source status block in site/data/tax-2026.json. Every expected value below is copied from an IRS
// or Treasury document named next to it (read 2026-12-08), never computed by the engine.
// Runs under JavaScriptCore (`jsc -m scripts/test_sources.js`) and node (`node scripts/test_sources.js`).
// Run from the repo root.

import { computeReturn, taxOnIncome, checkBrackets } from '../site/js/tax/federal.js';
import { computeForm2555 } from '../site/js/tax/feie.js';
import { form8938Check } from '../site/js/tax/form8938.js';

const isJsc = typeof read === 'function' && typeof process === 'undefined';
const fs = isJsc ? null : await import('node:fs');
const out = (s) => (isJsc ? print(s) : console.log(s));
import { setStrings, t } from '../site/js/lib/i18n.js';
// The page words live in the strings file; the tests read the English copy the same way the page does.
const __fs = isJsc ? null : await import('node:fs');
for (const pre of ['', '../']) {
  try { setStrings(JSON.parse(isJsc ? read(pre + 'site/data/i18n/en.json') : __fs.readFileSync(pre + 'site/data/i18n/en.json', 'utf8'))); break; } catch (e) { /* next */ }
}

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
function expectEq(problems, label, got, want) {
  if (got !== want) problems.push(label + ': expected ' + JSON.stringify(want) + ', got ' + JSON.stringify(got));
}

const figures = readJson('site/data/tax-2026.json');
const val = (path) => {
  let cur = figures;
  for (const k of path.split('.')) cur = cur[k];
  return cur.value;
};
const base = { taxableInterest: 0, federalWithholding: 0 };

// 0. Source status block: the rule of 3 is recorded for each of the 7 groups.
{
  const problems = [];
  const groups = ['standardDeduction', 'brackets', 'housingBase', 'housingDefaultDaily', 'housingLimitsIsrael', 'scheduleB', 'additionalMedicare', 'form8938', 'taxTable'];
  const st = figures.sourceStatus;
  for (const g of groups) {
    const e = st && st[g];
    if (!e) { problems.push('sourceStatus.' + g + ' is missing'); continue; }
    if (e.status !== 'SOURCED' && e.status !== 'ESTIMATED') problems.push(g + ': status must be SOURCED or ESTIMATED');
    const urls = new Set(e.sources || []);
    if (urls.size !== (e.sources || []).length) problems.push(g + ': a source link is repeated');
    for (const u of urls) if (!/^https:\/\//.test(u)) problems.push(g + ': not an https link: ' + u);
    if (e.status === 'SOURCED' && (e.independentSources < 3 || urls.size < 3)) problems.push(g + ': SOURCED needs 3 or more independent sources and links');
    if (e.status === 'ESTIMATED' && (e.independentSources >= 3 || !e.reason)) problems.push(g + ': ESTIMATED needs fewer than 3 sources and a reason');
  }
  // The two ESTIMATED groups must show on screen through an engine flag.
  expectEq(problems, 'taxTable status', st.taxTable.status, 'ESTIMATED');
  expectEq(problems, 'housingLimitsIsrael status', st.housingLimitsIsrael.status, 'ESTIMATED');
  const r = computeReturn({ ...base, filingStatus: 'single', wages: 50000 }, figures);
  const f = r.flags.find((x) => x.code === 'TAX_TABLE_2026_INFERRED');
  if (!f || f.level !== 'estimated' || !/^ESTIMATED/.test(t('flag.' + f.code))) problems.push('tax table result carries no ESTIMATED flag');
  report('sources: status block and ESTIMATED flag', problems);
}

// 1. Brackets. Rev. Proc. 2025-32 and Form 1040-ES (2026) rate schedules X, Y-1, Y-2, Z: base amounts.
{
  const problems = [];
  const official = {
    single: [[0, 10, 0], [12400, 12, 1240], [50400, 22, 5800], [105700, 24, 17966], [201775, 32, 41024], [256225, 35, 58448], [640600, 37, 192979.25]],
    mfj: [[0, 10, 0], [24800, 12, 2480], [100800, 22, 11600], [211400, 24, 35932], [403550, 32, 82048], [512450, 35, 116896], [768700, 37, 206583.5]],
    mfs: [[0, 10, 0], [12400, 12, 1240], [50400, 22, 5800], [105700, 24, 17966], [201775, 32, 41024], [256225, 35, 58448], [384350, 37, 103291.75]],
    hoh: [[0, 10, 0], [17700, 12, 1770], [67450, 22, 7740], [105700, 24, 16155], [201750, 32, 39207], [256200, 35, 56631], [640600, 37, 191171]]
  };
  for (const s of Object.keys(official)) {
    const rows = figures.brackets[s].value;
    expectEq(problems, s + ' row count', rows.length, official[s].length);
    official[s].forEach((o, i) => {
      const r = rows[i] || {};
      if (r.over !== o[0] || r.ratePct !== o[1] || r.base !== o[2]) problems.push(s + ' row ' + i + ': expected ' + JSON.stringify(o) + ', got ' + JSON.stringify([r.over, r.ratePct, r.base]));
    });
  }
  expectEq(problems, 'qss equals mfj', JSON.stringify(figures.brackets.qss.value), JSON.stringify(figures.brackets.mfj.value));
  if (checkBrackets(figures).length) problems.push('checkBrackets: ' + checkBrackets(figures).join('; '));
  report('brackets: Rev. Proc. 2025-32 and Form 1040-ES 2026 schedules', problems);
}

// 2. Tax Table and Tax Computation Worksheet against Publication 1040 (2026) as printed.
{
  const problems = [];
  const t = readJson('scripts/golden/table-2026.json');
  let checks = 0;
  for (const c of t.tableCases) {
    for (const s of Object.keys(c.expected)) {
      checks++;
      const got = taxOnIncome(c.income, s, figures);
      if (got.tax !== c.expected[s] || got.method !== 'table') problems.push('table ' + s + ' ' + c.income + ': expected ' + c.expected[s] + ', got ' + got.tax + ' (' + got.method + ')');
    }
  }
  for (const c of t.tcwCases) {
    checks++;
    const got = taxOnIncome(c.income, c.status, figures);
    if (got.tax !== c.expected || got.method !== 'tcw') problems.push('tcw ' + c.status + ' ' + c.income + ': expected ' + c.expected + ' (' + c.hand + '), got ' + got.tax + ' (' + got.method + ')');
  }
  // The booklet's own worked example: married filing jointly, taxable income 25,300, tax 2,543.
  expectEq(problems, 'booklet example MFJ 25,300', taxOnIncome(25300, 'mfj', figures).tax, 2543);
  report('tax table: ' + checks + ' amounts printed in Publication 1040 (2026)', problems);
}

// 3. Standard deduction. Form 1040 (2026) line 12 box, Form 1040-ES (2026), Tax Topic 551.
{
  const problems = [];
  const wages = 300000;
  const line12e = (extra, s) => computeReturn({ ...base, filingStatus: s, wages, ...extra }, figures).lines['12e'];
  expectEq(problems, 'single', line12e({}, 'single'), 16100);
  expectEq(problems, 'mfj', line12e({}, 'mfj'), 32200);
  expectEq(problems, 'mfs', line12e({}, 'mfs'), 16100);
  expectEq(problems, 'hoh', line12e({}, 'hoh'), 24150);
  // 1040-ES: unmarried 65 or older or blind 2,050; 65 or older and blind 4,100.
  expectEq(problems, 'single 65+blind', line12e({ taxpayerAge65: true, taxpayerBlind: true }, 'single'), 16100 + 4100);
  expectEq(problems, 'single 65', line12e({ taxpayerAge65: true }, 'single'), 16100 + 2050);
  // 1040-ES: married 65 or older or blind 1,650; both spouses 65 or older 3,300; both 65 and blind 6,600.
  expectEq(problems, 'mfj one 65', line12e({ taxpayerAge65: true }, 'mfj'), 32200 + 1650);
  expectEq(problems, 'mfj both 65', line12e({ taxpayerAge65: true, spouseAge65: true }, 'mfj'), 32200 + 3300);
  expectEq(problems, 'mfj both 65 and blind', line12e({ taxpayerAge65: true, spouseAge65: true, taxpayerBlind: true, spouseBlind: true }, 'mfj'), 32200 + 6600);
  report('standard deduction: Form 1040 and 1040-ES 2026 amounts', problems);
}

// 4. Housing limits. Notice 2026-25 (IRB 2026-17), Form 2555 (2026) line 32, Instructions for Form 2555 (2026).
{
  const problems = [];
  const max = val('feie.maximumExclusion');
  expectEq(problems, 'maximum exclusion', max, 132900);
  expectEq(problems, 'base 16 percent of maximum', val('feie.baseHousingAmount'), (max * 16) / 100);
  expectEq(problems, 'base per Notice', val('feie.baseHousingAmount'), 21264);
  expectEq(problems, 'default 30 percent of maximum', val('feie.defaultHousingLimit'), (max * 30) / 100);
  expectEq(problems, 'default per Notice', val('feie.defaultHousingLimit'), 39870);
  expectEq(problems, 'Form 2555 line 32 daily', val('feie.baseHousingDaily'), 58.26);
  expectEq(problems, 'Instructions daily limit', val('feie.defaultHousingDaily'), 109.23);
  const round2 = (n) => Math.floor(n * 100 + 0.5) / 100;
  expectEq(problems, 'base daily is base / 365', val('feie.baseHousingDaily'), round2(21264 / 365));
  expectEq(problems, 'default daily is limit / 365', val('feie.defaultHousingDaily'), round2(39870 / 365));
  // Notice 2026-25 table, Israel rows: full year and daily.
  const israel = { telAviv: [50800, 139.18], jerusalemAndWestBank: [49000, 134.25], beerSheva: [61800, 169.32] };
  for (const k of Object.keys(israel)) {
    expectEq(problems, k + ' limit', figures.feie.housingLimitIsrael.value[k], israel[k][0]);
    expectEq(problems, k + ' daily', figures.feie.housingDailyIsrael.value[k], israel[k][1]);
    expectEq(problems, k + ' daily is limit / 365', israel[k][1], round2(israel[k][0] / 365));
  }
  // Form 2555 line 32: "If 365 is entered on line 31, enter $21,264". Full-year cases, housing costs 70,000
  // (above every limit): line 29b is the Notice limit, line 32 is 21,264, line 33 is 29b minus 21,264.
  const h = (loc) => computeForm2555({ taxHomeForeign: true, test: 'bfr', qualifyingDays: 365, totalWorkdays: 260, foreignWorkdays: 260,
    wages: 200000, claimHousing: true, housingExpenses: 70000, housingLocation: loc }, figures);
  const cases = { telAviv: [50800, 29536], jerusalemAndWestBank: [49000, 27736], beerSheva: [61800, 40536], other: [39870, 18606] };
  for (const k of Object.keys(cases)) {
    const r = h(k);
    expectEq(problems, k + ' line 29b', r.lines['29b'], cases[k][0]);
    expectEq(problems, k + ' line 32', r.lines['32'], 21264);
    expectEq(problems, k + ' line 33', r.lines['33'], cases[k][1]);
    const flagged = r.flags.some((f) => f.code === 'HOUSING_CITY_LIMIT_ESTIMATED' && f.level === 'estimated');
    expectEq(problems, k + ' ESTIMATED flag', flagged, k !== 'other');
  }
  // Costs below the city limit do not use it, so no flag.
  const low = computeForm2555({ taxHomeForeign: true, test: 'bfr', qualifyingDays: 365, totalWorkdays: 260, foreignWorkdays: 260,
    wages: 200000, claimHousing: true, housingExpenses: 30000, housingLocation: 'telAviv' }, figures);
  expectEq(problems, 'below limit has no flag', low.flags.some((f) => f.code === 'HOUSING_CITY_LIMIT_ESTIMATED'), false);
  report('housing limits: Notice 2026-25, Form 2555 line 32, instructions', problems);
}

// 5. Schedule B threshold: "over $1,500" (Schedule B form, instructions, IRS About Schedule B page).
{
  const problems = [];
  const sb = (interest) => computeReturn({ ...base, filingStatus: 'single', wages: 50000, taxableInterest: interest, hasForeignAccount: false }, figures).scheduleB;
  expectEq(problems, 'threshold', val('scheduleB.partIThreshold'), 1500);
  expectEq(problems, '1,500 is not over', sb(1500).partIRequired, false);
  expectEq(problems, '1,501 is over', sb(1501).partIRequired, true);
  report('schedule B: $1,500 boundary', problems);
}

// 6. Additional Medicare Tax. Instructions for Form 8959 examples 4 and 5; IRS questions and answers example (F).
{
  const problems = [];
  expectEq(problems, 'joint threshold', val('additionalMedicareThreshold.mfj'), 250000);
  expectEq(problems, 'separate threshold', val('additionalMedicareThreshold.mfs'), 125000);
  expectEq(problems, 'other threshold', val('additionalMedicareThreshold.other'), 200000);
  expectEq(problems, 'rate per mille', val('additionalMedicare.ratePerMille'), 9);
  const run = (s, w, box6) => computeReturn({ ...base, filingStatus: s, wages: w, medicareWages: w, medicareTaxWithheld: box6 }, figures).form8959;
  // Erin and Frank, joint, combined wages 325,000: liable on 75,000 (tax 675).
  let f = run('mfj', 325000, 4713);
  expectEq(problems, 'Erin and Frank line 6', f && f['6'], 75000);
  expectEq(problems, 'Erin and Frank line 7', f && f['7'], 675);
  // Don, married filing separately, wages 200,000: liable on 75,000 (tax 675).
  f = run('mfs', 200000, 2900);
  expectEq(problems, 'Don line 6', f && f['6'], 75000);
  expectEq(problems, 'Don line 7', f && f['7'], 675);
  // F, married filing separate, wages 175,000: liable on 50,000 (tax 450).
  f = run('mfs', 175000, 2538);
  expectEq(problems, 'F line 6', f && f['6'], 50000);
  expectEq(problems, 'F line 7', f && f['7'], 450);
  // Single at the threshold: nothing due.
  f = run('single', 200000, 2900);
  expectEq(problems, 'single at 200,000 line 6', f ? f['6'] : 0, 0);
  report('additional medicare: Form 8959 instructions examples', problems);
}

// 7. Form 8938. Instructions for Form 8938 examples 2 to 10; 26 CFR 1.6038D-2(a).
{
  const problems = [];
  const one = (amount) => [{ maxBalance: amount }];
  const v = (accounts, s, abroad) => form8938Check(accounts, s, abroad, figures).verdict;
  // Example 2: unmarried, not abroad, 49,000: no.
  expectEq(problems, 'example 2', v(one(49000), 'single', false), 'notNeeded');
  // Example 4: unmarried, not abroad, 60,000 on the last day: file.
  expectEq(problems, 'example 4', v(one(60000), 'single', false), 'check');
  // Example 5: 30,000 + 25,000 = 55,000: file.
  expectEq(problems, 'example 5', v([{ maxBalance: 30000 }, { maxBalance: 25000 }], 'single', false), 'check');
  // Example 6: joint, not abroad, 60,000 (threshold 100,000): no.
  expectEq(problems, 'example 6', v(one(60000), 'mfj', false), 'notNeeded');
  // Example 7: joint, not abroad, 90,000 + 10,000 + 1,000 = 101,000: file.
  expectEq(problems, 'example 7', v([{ maxBalance: 90000 }, { maxBalance: 10000 }, { maxBalance: 1000 }], 'mfj', false), 'check');
  // Example 8: separate, not abroad, half of 60,000 = 30,000: no.
  expectEq(problems, 'example 8', v(one(30000), 'mfs', false), 'notNeeded');
  // Example 10: joint, abroad, 150,000 (threshold 400,000): no.
  expectEq(problems, 'example 10', v(one(150000), 'mfj', true), 'notNeeded');
  // "More than": exactly the threshold is not enough, 1 dollar more is.
  expectEq(problems, 'abroad single 200,000', v(one(200000), 'single', true), 'notNeeded');
  expectEq(problems, 'abroad single 200,001', v(one(200001), 'single', true), 'check');
  expectEq(problems, 'abroad mfj 400,000', v(one(400000), 'mfj', true), 'notNeeded');
  expectEq(problems, 'abroad mfj 400,001', v(one(400001), 'mfj', true), 'check');
  expectEq(problems, 'abroad mfs 200,001', v(one(200001), 'mfs', true), 'check');
  expectEq(problems, 'US mfs 50,001', v(one(50001), 'mfs', false), 'check');
  // The any-time thresholds, from 26 CFR 1.6038D-2(a)(1) to (4) and the IRS FATCA page.
  const t = (g, k) => figures[g][k].value;
  const want = {
    form8938Abroad: { unmarriedYearEnd: 200000, unmarriedAnyTime: 300000, mfjYearEnd: 400000, mfjAnyTime: 600000, mfsYearEnd: 200000, mfsAnyTime: 300000 },
    form8938US: { unmarriedYearEnd: 50000, unmarriedAnyTime: 75000, mfjYearEnd: 100000, mfjAnyTime: 150000, mfsYearEnd: 50000, mfsAnyTime: 75000 }
  };
  for (const g of Object.keys(want)) for (const k of Object.keys(want[g])) expectEq(problems, g + '.' + k, t(g, k), want[g][k]);
  report('form 8938: instructions examples and thresholds', problems);
}

out(failures === 0 ? 'ALL PASS' : failures + ' FAILED');
if (failures > 0) {
  if (!isJsc) process.exitCode = 1;
  throw new Error(failures + ' source test(s) failed');
}
