// Federal return for tax year 2026: Form 1040 with Schedule 1 (FEIE line),
// the Foreign Earned Income Tax Worksheet, Schedule 8812, Credit Limit
// Worksheet A, Schedule 3-A (draft) and Schedule B triggers.
//
// Pure ES module: no DOM, no storage, no network, no JSON imports. The caller
// passes the figures object (site/data/tax-2026.json). Input and output shapes
// and the line mapping are in docs/engine.md. Rules and sources are in
// docs/tax-rules-2026.md.
//
// Rounding: every input amount is rounded to whole dollars first (IRS
// whole-dollar rounding, 50 cents and up round up), then each line is a whole
// dollar. Percentages are applied in integers and rounded half up.

import { STATUSES, fig, taxOnIncome, CENTS_PER_DOLLAR } from './tax-function.js';

export { taxOnIncome, checkBrackets, taxTableRow } from './tax-function.js';

const PERCENT = 100;
const HALF = 2;
const MFJ_PERSONS = 2;

const FLAG_TEXT = {
  FEI_WORKSHEET_2025_TEXT: ['info', 'Tax on line 16 uses the Foreign Earned Income Tax Worksheet as printed in the 2025 Form 1040 instructions; the 2026 instructions are not yet published.'],
  TAX_TABLE_2026_INFERRED: ['info', 'Tax below 100,000 uses Tax Table rows computed by the midpoint rule; the 2026 Tax Table is not yet published.'],
  CREDIT_LIMIT_WORKSHEET_2025_TEXT: ['info', 'Schedule 8812 line 13 uses Credit Limit Worksheet A from the 2025 instructions.'],
  ACTC_NOT_ALLOWED_WITH_FORM_2555: ['info', 'Form 2555 is filed, so the additional (refundable) child tax credit is not allowed.'],
  FOREIGN_ACCOUNT_NOT_ANSWERED: ['info', 'The foreign account question was not answered; Schedule B Part III was treated as not required on that ground.'],
  SCHEDULE_3A_DRAFT: ['review', 'Line 28 or another refundable credit has an amount, so Schedule 3-A is required, and Schedule 3-A exists only as a draft.'],
  SCHEDULE_3A_STATUS_MISSING: ['review', 'Schedule 3-A line 8 needs to know whether the filer or spouse is a US citizen, US national or qualified alien; line 32b was left at 0.'],
  EIC_NOT_COMPUTED: ['review', 'The main home was in the US for more than half the year, so the earned income credit may apply; it is not computed.'],
  SCHEDULE_1A_NOT_COMPUTED: ['review', 'Schedule 1-A deductions (age 65 or older, tips, overtime) may apply; they are not computed and line 13a is 0, so your tax may be lower than shown. Ask a tax professional before filing.'],
  ADDITIONAL_MEDICARE_TAX_NOT_COMPUTED: ['review', 'Medicare wages (W-2 box 5) are over the Form 8959 threshold; Additional Medicare Tax is not computed, so your tax may be higher than shown. Ask a tax professional before filing.'],
  DEPENDENT_FILER: ['review', 'The filer can be claimed as a dependent; the limited standard deduction for dependents is not computed.'],
  MFJ_SPOUSE_INCOME_NOT_COMPUTED: ['review', 'Your spouse also had pay or other income. This version works out one person\'s pay, one set of Form 2555 tests and one exclusion, so the joint return is incomplete. Ask a tax professional before filing.'],
  MFS_SPOUSE_ITEMIZES: ['review', 'The spouse itemizes, so the standard deduction is 0 and itemized deductions are not computed.'],
  PART_IIB_INPUT_MISSING: ['review', 'Schedule 8812 Part II-B needs W-2 boxes 4 and 6; line 27 was limited to line 20.'],
  FTC_EXCEEDS_TAX: ['review', 'The foreign tax credit entered is more than the tax on line 18; check Form 1116.'],
  INPUT_INVALID: ['review', 'The excluded foreign earned income is more than the wages entered.'],
  EXCLUSION_ABOVE_FEIE_MAXIMUM: ['review', 'The exclusion is above the foreign earned income exclusion maximum; this is only possible with a housing exclusion. Check Form 2555.']
};

function addFlag(flags, code) {
  if (flags.some((f) => f.code === code)) return;
  const [level, message] = FLAG_TEXT[code];
  flags.push({ code, level, message });
}

// Round a dollar amount to whole dollars, half away from zero.
function wholeDollars(amount, name) {
  if (amount === undefined || amount === null) return 0;
  if (typeof amount !== 'number' || !Number.isFinite(amount)) throw new TypeError(name + ' must be a number');
  const cents = Math.round(Math.abs(amount) * CENTS_PER_DOLLAR);
  const dollars = Math.floor((cents + CENTS_PER_DOLLAR / HALF) / CENTS_PER_DOLLAR);
  return amount < 0 ? -dollars : dollars;
}

function nonNegative(amount, name) {
  const v = wholeDollars(amount, name);
  if (v < 0) throw new RangeError(name + ' cannot be negative');
  return v;
}

function count(n, name) {
  if (n === undefined || n === null) return 0;
  if (!Number.isInteger(n) || n < 0) throw new RangeError(name + ' must be a whole number, 0 or more');
  return n;
}

// amount x ratePct / 100, rounded half up (amount and ratePct non-negative integers).
function percentOf(amount, ratePct) {
  return Math.floor((amount * ratePct + PERCENT / HALF) / PERCENT);
}

function readInput(input) {
  if (!input || typeof input !== 'object') throw new TypeError('input must be an object');
  if (!STATUSES.includes(input.filingStatus)) throw new RangeError('Unknown filing status: ' + input.filingStatus);
  const wages = nonNegative(input.wages, 'wages');
  return {
    status: input.filingStatus,
    wages,
    interest: nonNegative(input.taxableInterest, 'taxableInterest'),
    withholding: nonNegative(input.federalWithholding, 'federalWithholding'),
    estimated: nonNegative(input.estimatedTaxPayments, 'estimatedTaxPayments'),
    excluded: nonNegative(input.excludedForeignEarnedIncome, 'excludedForeignEarnedIncome'),
    disallowed: nonNegative(input.disallowedDeductionsRelatedToExcludedIncome, 'disallowedDeductionsRelatedToExcludedIncome'),
    ftc: nonNegative(input.foreignTaxCredit, 'foreignTaxCredit'),
    children: count(input.qualifyingChildren, 'qualifyingChildren'),
    others: count(input.otherDependents, 'otherDependents'),
    hasBoxes4And6: input.socialSecurityTaxWithheld !== undefined || input.medicareTaxWithheld !== undefined,
    ssWithheld: nonNegative(input.socialSecurityTaxWithheld, 'socialSecurityTaxWithheld'),
    medicareWithheld: nonNegative(input.medicareTaxWithheld, 'medicareTaxWithheld'),
    medicareWages: input.medicareWages === undefined ? wages : nonNegative(input.medicareWages, 'medicareWages'),
    taxpayerAge65: input.taxpayerAge65 === true,
    taxpayerBlind: input.taxpayerBlind === true,
    spouseAge65: input.spouseAge65 === true,
    spouseBlind: input.spouseBlind === true,
    dependentFiler: input.canBeClaimedAsDependent === true,
    spouseItemizes: input.spouseItemizes === true,
    spouseHasPay: input.spouseHasPay === true,
    mainHomeInUS: input.mainHomeInUSMoreThanHalfYear === true,
    hasForeignAccount: input.hasForeignAccount,
    foreignTrust: input.foreignTrust === true,
    benefitEligible: input.federalPublicBenefitEligible,
    tipsOrOvertime: input.qualifiedTipsOrOvertime === true
  };
}

// Line 12e: basic standard deduction plus the additional amount per condition
// (RP 2025-32 sections 4.14(1) and 4.14(3)). Spouse conditions count on a joint
// return only.
function standardDeduction(x, figures, flags) {
  if (x.status === 'mfs' && x.spouseItemizes) {
    addFlag(flags, 'MFS_SPOUSE_ITEMIZES');
    return 0;
  }
  if (x.dependentFiler) addFlag(flags, 'DEPENDENT_FILER');
  const basic = fig(figures, 'standardDeduction.' + x.status);
  const unmarried = x.status === 'single' || x.status === 'hoh';
  const per = fig(figures, unmarried
    ? 'additionalStandardDeduction.perConditionUnmarried'
    : 'additionalStandardDeduction.perConditionMarried');
  let conditions = (x.taxpayerAge65 ? 1 : 0) + (x.taxpayerBlind ? 1 : 0);
  if (x.status === 'mfj') conditions += (x.spouseAge65 ? 1 : 0) + (x.spouseBlind ? 1 : 0);
  return basic + conditions * per;
}

function tax(income, status, figures, flags) {
  const r = taxOnIncome(income, status, figures);
  if (r.method === 'table') addFlag(flags, 'TAX_TABLE_2026_INFERRED');
  return r.tax;
}

// Foreign Earned Income Tax Worksheet (2025 Form 1040 instructions, line 16).
// Returns null when it is not completed (no exclusion, or line 15 is 0).
function feiWorksheet(line15, x, figures, flags) {
  if (x.excluded <= 0 || line15 <= 0) return null;
  addFlag(flags, 'FEI_WORKSHEET_2025_TEXT');
  const ws = { '1': line15, '2a': x.excluded, '2b': x.disallowed };
  ws['2c'] = Math.max(0, ws['2a'] - ws['2b']);
  ws['3'] = ws['1'] + ws['2c'];
  ws['4'] = tax(ws['3'], x.status, figures, flags);
  ws['5'] = tax(ws['2c'], x.status, figures, flags);
  ws['6'] = Math.max(0, ws['4'] - ws['5']);
  return ws;
}

// Schedule 8812 Part I up to line 12. Returns null when there are no dependents.
function schedule8812PartI(lines, x, figures) {
  if (x.children + x.others === 0) return null;
  const s = { '1': lines['11b'], '2a': 0, '2b': x.excluded, '2c': 0 };
  s['2d'] = s['2a'] + s['2b'] + s['2c'];
  s['3'] = s['1'] + s['2d'];
  s['4'] = x.children;
  s['5'] = x.children * fig(figures, 'childTaxCredit.perChild');
  s['6'] = x.others;
  s['7'] = x.others * fig(figures, 'childTaxCredit.perOtherDependent');
  s['8'] = s['5'] + s['7'];
  s['9'] = fig(figures, x.status === 'mfj' ? 'childTaxCredit.phaseOutThresholdMfj' : 'childTaxCredit.phaseOutThresholdOther');
  const step = fig(figures, 'childTaxCredit.phaseOutStep');
  const over = Math.max(0, s['3'] - s['9']);
  s['10'] = Math.ceil(over / step) * step;
  s['11'] = percentOf(s['10'], fig(figures, 'childTaxCredit.phaseOutRatePct'));
  s['12'] = s['8'] > s['11'] ? s['8'] - s['11'] : 0;
  s['13'] = null;
  s['14'] = 0;
  s.partIIA = null;
  s.partIIB = null;
  s['27'] = 0;
  return s;
}

// Credit Limit Worksheet A (2025 Schedule 8812 instructions).
function creditLimitWorksheetA(line18, x) {
  const w = { '1': line18, '2': x.ftc };
  w['3'] = Math.max(0, w['1'] - w['2']);
  w['4'] = 0;
  w['5'] = Math.max(0, w['3'] - w['4']);
  return w;
}

// Schedule 8812 Parts II-A and II-B: the additional child tax credit (line 27).
function additionalChildTaxCredit(s, lines, x, figures, flags) {
  if (x.excluded > 0) {
    if (s['12'] > s['14']) addFlag(flags, 'ACTC_NOT_ALLOWED_WITH_FORM_2555');
    return;
  }
  const a = { '16a': s['12'] - s['14'] };
  s.partIIA = a;
  if (a['16a'] <= 0) return;
  a['16bCount'] = x.children;   // the number printed in the box beside line 16b
  a['16b'] = x.children * fig(figures, 'additionalChildTaxCredit.perChild');
  if (a['16b'] <= 0) return;
  a['17'] = Math.min(a['16a'], a['16b']);
  a['18a'] = lines['1z'];
  a['18b'] = 0;
  const floor = fig(figures, 'additionalChildTaxCredit.earnedIncomeFloor');
  a['19'] = a['18a'] > floor ? a['18a'] - floor : 0;
  a['20'] = percentOf(a['19'], fig(figures, 'additionalChildTaxCredit.ratePct'));
  if (a['16b'] < fig(figures, 'additionalChildTaxCredit.partIIBThreshold')) {
    s['27'] = Math.min(a['17'], a['20']);
    return;
  }
  if (a['20'] >= a['17']) {
    s['27'] = a['17'];
    return;
  }
  if (!x.hasBoxes4And6) {
    addFlag(flags, 'PART_IIB_INPUT_MISSING');
    s['27'] = Math.min(a['17'], a['20']);
    return;
  }
  const b = { '21': x.ssWithheld + x.medicareWithheld, '22': 0 };
  b['23'] = b['21'] + b['22'];
  b['24'] = lines['27a'];
  b['25'] = Math.max(0, b['23'] - b['24']);
  b['26'] = Math.max(a['20'], b['25']);
  b['27'] = Math.min(a['17'], b['26']);
  s.partIIB = b;
  s['27'] = b['27'];
}

// Schedule 3-A (DRAFT): federal public benefit, Form 1040 line 32b.
function schedule3A(lines, x, flags) {
  if (lines['32a'] <= 0) return null;
  addFlag(flags, 'SCHEDULE_3A_DRAFT');
  const s = { '1a': lines['32a'], '1b': lines['31'] };
  s['2'] = s['1a'] - s['1b'];
  s['3'] = lines['24a'];
  s['4'] = 0;
  s['5'] = s['3'] - s['4'];
  s['6'] = Math.max(0, s['2'] - s['5']);
  if (x.benefitEligible === undefined || x.benefitEligible === null) {
    addFlag(flags, 'SCHEDULE_3A_STATUS_MISSING');
    s['8'] = 0;
  } else {
    s['8'] = x.benefitEligible === true ? 0 : s['6'];
  }
  return s;
}

function scheduleB(x, figures, flags) {
  const threshold = fig(figures, 'scheduleB.partIThreshold');
  const partIRequired = x.interest > threshold;
  if (x.hasForeignAccount === undefined || x.hasForeignAccount === null) addFlag(flags, 'FOREIGN_ACCOUNT_NOT_ANSWERED');
  // Part III is also required for a foreign trust distribution, grantor or transferor (Schedule B, Part III intro).
  const partIIIRequired = partIRequired || x.hasForeignAccount === true || x.foreignTrust;
  return { required: partIRequired || partIIIRequired, partIRequired, partIIIRequired, '4': x.interest };
}

function reviewChecks(x, figures, flags) {
  if (x.excluded > x.wages) addFlag(flags, 'INPUT_INVALID');
  const persons = x.status === 'mfj' ? MFJ_PERSONS : 1;
  if (x.excluded > persons * fig(figures, 'feie.maximumExclusion')) addFlag(flags, 'EXCLUSION_ABOVE_FEIE_MAXIMUM');
  if (x.status === 'mfj' && x.spouseHasPay) addFlag(flags, 'MFJ_SPOUSE_INCOME_NOT_COMPUTED');
  if (x.mainHomeInUS && x.excluded === 0) addFlag(flags, 'EIC_NOT_COMPUTED');
  const senior = x.taxpayerAge65 || (x.status === 'mfj' && x.spouseAge65);
  if (senior || x.tipsOrOvertime) addFlag(flags, 'SCHEDULE_1A_NOT_COMPUTED');
  const key = x.status === 'mfj' ? 'mfj' : x.status === 'mfs' ? 'mfs' : 'other';
  if (x.medicareWages > fig(figures, 'additionalMedicareThreshold.' + key)) addFlag(flags, 'ADDITIONAL_MEDICARE_TAX_NOT_COMPUTED');
}

export function computeReturn(input, figures) {
  const x = readInput(input);
  const flags = [];
  const L = {};

  // Income
  L['1a'] = x.wages;
  L['1z'] = L['1a'];
  L['2b'] = x.interest;
  const schedule1 = { '8d': -x.excluded };
  schedule1['9'] = schedule1['8d'];
  schedule1['10'] = schedule1['9'];
  L['8'] = schedule1['10'];
  L['9'] = L['1z'] + L['2b'] + L['8'];
  L['10'] = 0;
  L['11a'] = L['9'] - L['10'];
  L['11b'] = L['11a'];

  // Deductions
  L['12e'] = standardDeduction(x, figures, flags);
  L['12f'] = 0;
  L['13a'] = 0;
  L['13b'] = 0;
  L['14'] = L['12e'] + L['12f'] + L['13a'] + L['13b'];
  L['15'] = Math.max(0, L['11b'] - L['14']);

  // Tax
  const ws = feiWorksheet(L['15'], x, figures, flags);
  L['16'] = ws ? ws['6'] : (x.excluded > 0 ? 0 : tax(L['15'], x.status, figures, flags));
  L['17'] = 0;
  L['18'] = L['16'] + L['17'];

  // Credits
  if (x.ftc > L['18']) addFlag(flags, 'FTC_EXCEEDS_TAX');
  const s8812 = schedule8812PartI(L, x, figures);
  let clwa = null;
  if (s8812 && s8812['12'] > 0) {
    addFlag(flags, 'CREDIT_LIMIT_WORKSHEET_2025_TEXT');
    clwa = creditLimitWorksheetA(L['18'], x);
    s8812['13'] = clwa['5'];
    s8812['14'] = Math.min(s8812['12'], s8812['13']);
  }
  L['19'] = s8812 ? s8812['14'] : 0;
  L['20'] = x.ftc;
  L['21'] = L['19'] + L['20'];
  L['22'] = Math.max(0, L['18'] - L['21']);
  L['23'] = 0;
  L['24a'] = L['22'] + L['23'];
  L['24b'] = 0;
  L['24c'] = L['24a'] + L['24b'];

  // Payments
  L['25a'] = x.withholding;
  L['25b'] = 0;
  L['25c'] = 0;
  L['25d'] = L['25a'] + L['25b'] + L['25c'];
  L['26'] = x.estimated;
  L['27a'] = 0;
  if (s8812 && s8812['12'] > 0) additionalChildTaxCredit(s8812, L, x, figures, flags);
  L['28'] = s8812 ? s8812['27'] : 0;
  L['29'] = 0;
  L['30'] = 0;
  L['31'] = 0;
  L['32a'] = L['27a'] + L['28'] + L['29'] + L['30'] + L['31'];
  const s3a = schedule3A(L, x, flags);
  L['32b'] = s3a ? s3a['8'] : 0;
  L['32c'] = L['32a'] - L['32b'];
  L['33'] = L['25d'] + L['26'] + L['32c'];

  // Refund or amount owed
  L['34'] = Math.max(0, L['33'] - L['24c']);
  L['35a'] = L['34'];
  L['36'] = 0;
  L['37'] = Math.max(0, L['24c'] - L['33']);
  L['38'] = 0;

  reviewChecks(x, figures, flags);
  const schedB = scheduleB(x, figures, flags);

  return {
    taxYear: figures.taxYear,
    filingStatus: x.status,
    lines: L,
    schedule1,
    feiWorksheet: ws,
    schedule8812: s8812,
    creditLimitWorksheetA: clwa,
    schedule3A: s3a,
    scheduleB: schedB,
    flags,
    needsReview: flags.some((f) => f.level === 'review')
  };
}
