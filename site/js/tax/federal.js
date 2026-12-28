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
import { computeForm1116 } from './ftc.js';

export { taxOnIncome, checkBrackets, taxTableRow } from './tax-function.js';

const PERCENT = 100;
const HALF = 2;
const MFJ_PERSONS = 2;
const MILLE = 1000;
const TEN_THOUSAND = 10000;
const ROUNDING_SLACK = 1;   // whole-dollar rounding of boxes 5 and 6 can differ by 1

// Levels only. The words for each flag live in data/i18n/<lang>.json under flag.<CODE>.
const FLAG_LEVEL = {
  FEI_WORKSHEET_2025_TEXT: 'info',
  TAX_TABLE_2026_INFERRED: 'estimated',
  CREDIT_LIMIT_WORKSHEET_2025_TEXT: 'info',
  ACTC_NOT_ALLOWED_WITH_FORM_2555: 'info',
  FOREIGN_ACCOUNT_NOT_ANSWERED: 'info',
  SCHEDULE_3A_DRAFT: 'review',
  SCHEDULE_3A_STATUS_MISSING: 'review',
  EIC_NOT_COMPUTED: 'review',
  SCHEDULE_1A_NOT_COMPUTED: 'review',
  SENIOR_DEDUCTION_MFS: 'review',
  SENIOR_DEDUCTION_SPOUSE_SSN: 'info',
  ADDITIONAL_MEDICARE_WITHHOLDING_UNKNOWN: 'review',
  MEDICARE_WITHHOLDING_MISMATCH: 'review',
  SCHEDULE_8812_LINE_21_2025_WORKSHEET: 'info',
  FORM_8959_2025_EDITION: 'info',
  DEPENDENT_FILER: 'review',
  OTHER_INCOME_NOT_COMPUTED: 'review',
  MFJ_SPOUSE_OTHER_INCOME_NOT_COMPUTED: 'review',
  MFS_SPOUSE_ITEMIZES: 'review',
  PART_IIB_INPUT_MISSING: 'review',
  FTC_EXCEEDS_TAX: 'review',
  INPUT_INVALID: 'review',
  EXCLUSION_ABOVE_FEIE_MAXIMUM: 'review',
  NIIT_APPLIES: 'info',
  NIIT_NOT_COMPUTED: 'review',
  NIIT_SPOUSE_STATUS_UNCLEAR: 'review',
  NIIT_SPOUSE_ASSUMED_US: 'review',
  NIIT_NOT_COMPUTED_SPOUSE: 'review',
  AMT_APPLIES: 'info',
  AMT_OPTIONS_NOT_ASKED: 'info',
  AMT_FORM_1116_NOT_IN_PDF: 'review',
  AMT_NOT_COMPUTED: 'review',
  AMT_NOT_COMPUTED_SPOUSE: 'review',
  AMT_NOT_COMPUTED_SEPARATE: 'review',
  AMT_NOT_COMPUTED_CARRYOVER: 'review',
  AMT_NOT_COMPUTED_CREDIT: 'review'
};

function addFlag(flags, code) {
  if (flags.some((f) => f.code === code)) return;
  flags.push({ code, level: FLAG_LEVEL[code] });
}

// Round a dollar amount to whole dollars, half away from zero.
export function wholeDollars(amount, name) {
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
    // Form 8960 MAGI adds back the foreign earned income exclusion only (Form 2555 line 42 less its share of line 44),
    // not the housing exclusion. Without the field it is the whole exclusion, which is right when there is no housing.
    niitAddBack: nonNegative(input.foreignIncomeExclusionForMagi ?? input.excludedForeignEarnedIncome, 'foreignIncomeExclusionForMagi'),
    spouseStatusUnclearForNiit: input.spouseStatusUnclearForNiit === true,
    spouseStatusKnownUsForNiit: input.spouseStatusKnownUsForNiit === true,
    ftc: nonNegative(input.foreignTaxCredit, 'foreignTaxCredit'),
    amtForeignTax: input.amtForeignTax || null,
    children: count(input.qualifyingChildren, 'qualifyingChildren'),
    others: count(input.otherDependents, 'otherDependents'),
    hasBoxes4And6: input.socialSecurityTaxWithheld !== undefined || input.medicareTaxWithheld !== undefined,
    ssWithheld: nonNegative(input.socialSecurityTaxWithheld, 'socialSecurityTaxWithheld'),
    medicareWithheld: nonNegative(input.medicareTaxWithheld, 'medicareTaxWithheld'),
    medicareWages: input.medicareWages === undefined ? wages : nonNegative(input.medicareWages, 'medicareWages'),
    medicareWithheldGiven: input.medicareTaxWithheld !== undefined,
    // Largest Medicare pay (box 5) on any one W-2. On a joint return the box 5 total is the sum of two W-2s, but an
    // employer starts withholding the extra tax by its own W-2 only, so the withholding test looks at one W-2.
    largestMedicareWages: input.largestMedicareWages === undefined ? undefined : nonNegative(input.largestMedicareWages, 'largestMedicareWages'),
    spouseValidSsn: input.spouseValidSsn === true,
    taxpayerAge65: input.taxpayerAge65 === true,
    taxpayerBlind: input.taxpayerBlind === true,
    spouseAge65: input.spouseAge65 === true,
    spouseBlind: input.spouseBlind === true,
    dependentFiler: input.canBeClaimedAsDependent === true,
    spouseItemizes: input.spouseItemizes === true,
    spouseOtherIncome: input.spouseOtherIncome === true,
    otherIncome: input.otherIncome === true,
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
  // Line 21: the Additional Medicare Tax and RRTA Tax Worksheet (2025 instructions, lines 1 to 6; no
  // self-employment or railroad pay in v1): box 4 + box 6 + Form 8959 line 7 - Form 8959 line 22.
  const m = form8959Lines(x, figures);
  const extra = m.filed ? m.f['7'] - m.f['22'] : 0;
  addFlag(flags, 'SCHEDULE_8812_LINE_21_2025_WORKSHEET');
  const b = { '21': x.ssWithheld + x.medicareWithheld + extra, '22': 0 };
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

// Schedule 1-A Part I (MAGI) and Part V (senior deduction), 2026 form and the senior rules in the
// 2025 Form 1040 instructions (Schedule 1-A, Part V). Tips, overtime and car loan interest (Parts II
// to IV) are not computed: a person who may have them gets the SCHEDULE_1A_NOT_COMPUTED flag and line 13a
// stays blank. A taxpayer with a W-2 who is a US citizen or green card holder is taken to have a Social
// Security number valid for employment; the spouse's is asked.
function schedule1A(L, x, figures, flags) {
  if (x.tipsOrOvertime) return null;
  const taxpayer = x.taxpayerAge65;
  const spouse = x.status === 'mfj' && x.spouseAge65 && x.spouseValidSsn;
  if (x.status === 'mfj' && x.spouseAge65 && !x.spouseValidSsn) addFlag(flags, 'SENIOR_DEDUCTION_SPOUSE_SSN');
  if (x.status === 'mfs' && x.taxpayerAge65) {
    addFlag(flags, 'SENIOR_DEDUCTION_MFS');
    return null;
  }
  if (!taxpayer && !spouse) return null;
  const s = {};
  if (x.excluded > 0) {
    s['1'] = L['11b'];
    s['2b'] = x.excluded;
    s['2e'] = s['2b'];
    s['3'] = s['1'] + s['2e'];
  } else {
    s['3'] = L['11b'];
  }
  s['37'] = s['3'];
  s['38'] = fig(figures, x.status === 'mfj' ? 'seniorDeduction.magiThresholdMfj' : 'seniorDeduction.magiThresholdOther');
  s['39'] = Math.max(0, s['37'] - s['38']);
  const max = fig(figures, 'seniorDeduction.maximumPerPerson');
  if (s['39'] === 0) {
    s['41'] = max;
  } else {
    s['40'] = percentOf(s['39'], fig(figures, 'seniorDeduction.reductionRatePercent'));
    s['41'] = Math.max(0, max - s['40']);
  }
  s['42a'] = taxpayer ? s['41'] : 0;
  s['42b'] = spouse ? s['41'] : 0;
  s['43'] = s['42a'] + s['42b'];
  s['44'] = s['43'];
  return s;
}

// Form 8959 Parts I, IV and V (Medicare wages only: no self-employment or railroad compensation).
// The form is needed when Additional Medicare Tax is due or when more than the regular 1.45% was
// withheld (so the extra is claimed back on line 25c).
// The Form 8959 figures this return needs and whether the form is filed. Pure: no flags.
function form8959Lines(x, figures) {
  const key = x.status === 'mfj' ? 'mfj' : x.status === 'mfs' ? 'mfs' : 'other';
  const f = {};
  f['1'] = x.medicareWages;
  f['4'] = f['1'];
  f['5'] = fig(figures, 'additionalMedicareThreshold.' + key);
  f['6'] = Math.max(0, f['4'] - f['5']);
  const rate = fig(figures, 'additionalMedicare.ratePerMille');
  f['7'] = Math.floor((f['6'] * rate + MILLE / HALF) / MILLE);
  f['18'] = f['7'];
  f['19'] = x.medicareWithheld;
  f['20'] = f['1'];
  const reg = fig(figures, 'additionalMedicare.regularMedicareRatePer10000');
  f['21'] = Math.floor((f['20'] * reg + TEN_THOUSAND / HALF) / TEN_THOUSAND);
  f['22'] = Math.max(0, f['19'] - f['21']);
  f['24'] = f['22'];
  // Who must file (Form 8959 instructions): Medicare wages on one W-2 over the amount where an employer
  // starts to withhold the tax, or a total over the filing-status amount. At or under the employer amount
  // no Additional Medicare Tax can have been withheld, so a line 22 above 0 is rounding or a typing slip.
  const oneW2 = x.largestMedicareWages === undefined ? f['1'] : x.largestMedicareWages;
  const belowEmployerAmount = f['7'] === 0 && oneW2 <= fig(figures, 'additionalMedicare.employerWithholdingThreshold');
  const filed = !belowEmployerAmount && !(f['7'] === 0 && f['22'] === 0);
  return { f, filed, mismatch: belowEmployerAmount && f['22'] > ROUNDING_SLACK };
}

function form8959(x, figures, flags) {
  const { f, filed, mismatch } = form8959Lines(x, figures);
  if (mismatch) addFlag(flags, 'MEDICARE_WITHHOLDING_MISMATCH');
  if (!filed) return null;
  addFlag(flags, 'FORM_8959_2025_EDITION');
  if (!x.medicareWithheldGiven) addFlag(flags, 'ADDITIONAL_MEDICARE_WITHHOLDING_UNKNOWN');
  return f;
}

// Form 8960, Net Investment Income Tax (26 U.S.C. 1411). Taxable interest is the only investment income the app
// takes, so lines 2 to 7 and 9 to 11 are empty. The form is attached when MAGI (line 13) is over the threshold.
// Where the figure could be wrong there is no figure: a flag says so instead.
function form8960(lines, x, figures, flags) {
  if (x.otherIncome || (x.status === 'mfj' && x.spouseOtherIncome)) {
    // The warning opens the question that was answered yes.
    addFlag(flags, x.otherIncome ? 'NIIT_NOT_COMPUTED' : 'NIIT_NOT_COMPUTED_SPOUSE');
    return null;
  }
  const f = { '1': x.interest };
  f['8'] = f['1'];
  f['12'] = f['8'];
  f['13'] = lines['11b'] + x.niitAddBack;
  // A spouse who may be a nonresident alien counts as married filing separately for this tax unless the couple
  // elects otherwise, so the joint figure can be wrong once the income passes the separate-return amount.
  if (x.status === 'mfj' && x.spouseStatusUnclearForNiit && x.interest > 0 &&
      f['13'] > fig(figures, 'netInvestmentIncomeTaxThreshold.mfs')) {
    addFlag(flags, 'NIIT_SPOUSE_STATUS_UNCLEAR');
    return null;
  }
  // The interview does not ask every spouse about status (no W-2, or not living abroad). A joint return with a
  // nonresident spouse counts as married filing separately here unless elected otherwise (Instructions for Form
  // 8960), and the app does not split the income, so the total carries a warning.
  if (x.status === 'mfj' && !x.spouseStatusKnownUsForNiit && x.interest > 0 && f['13'] > fig(figures, 'netInvestmentIncomeTaxThreshold.mfs')) {
    addFlag(flags, 'NIIT_SPOUSE_ASSUMED_US');
  }
  f['14'] = fig(figures, 'netInvestmentIncomeTaxThreshold.' + x.status);
  if (f['13'] <= f['14']) return null;
  f['15'] = f['13'] - f['14'];
  f['16'] = Math.min(f['12'], f['15']);
  const rate = fig(figures, 'netInvestmentIncomeTax.ratePerMille');
  f['17'] = Math.floor((f['16'] * rate + MILLE / HALF) / MILLE);
  if (f['17'] > 0) addFlag(flags, 'NIIT_APPLIES');
  return f;
}

// Alternative minimum tax on an amount of line 6 size: the lower rate up to the breakpoint, the upper rate
// above it. The amount subtracted is the difference of the two rates on the breakpoint (Form 6251, line 7).
function amtOn(amount, status, figures) {
  const low = fig(figures, 'alternativeMinimumTax.lowerRatePct');
  const high = fig(figures, 'alternativeMinimumTax.upperRatePct');
  const breakpoint = fig(figures, 'amtUpperRateThreshold.' + status);
  if (amount <= breakpoint) return percentOf(amount, low);
  return percentOf(amount * high - breakpoint * (high - low), 1);
}

// Form 6251 (2026). Returns the lines, or null where the figure cannot be worked out (a flag says why).
// The form is attached only when line 7 is more than line 10 (Instructions, Who Must File). The app takes no
// item on lines 2b to 3, so line 4 is line 11b less the deductions the minimum tax allows. It assumes no
// incentive stock options, no private activity bond interest and no simplified limitation election.
// x.amtForeignTax = the inputs of Form 1116, worked again with minimum tax amounts for line 8.
function form6251(L, s1a, x, figures, flags) {
  // Lines 2g and 2i are not asked, so every return says so beside its total, with or without pay.
  addFlag(flags, 'AMT_OPTIONS_NOT_ASKED');
  if (x.otherIncome || (x.status === 'mfj' && x.spouseOtherIncome)) {
    addFlag(flags, x.otherIncome ? 'AMT_NOT_COMPUTED' : 'AMT_NOT_COMPUTED_SPOUSE');
    return null;
  }
  const f = { '1a': L['14'] - (s1a ? s1a['43'] : 0) };
  f['1b'] = L['11b'] - f['1a'];
  f['2a'] = L['12e'];
  f['4'] = f['1b'] + f['2a'];
  const exemption = fig(figures, 'amtExemption.' + x.status);
  const start = fig(figures, 'amtPhaseOutThreshold.' + x.status);
  const rate = fig(figures, 'alternativeMinimumTax.exemptionPhaseOutRatePct');
  // A separate return past the point where the exemption is gone adds an amount to line 4 (26 U.S.C.
  // 55(d)(3)) that is not worked out here.
  if (x.status === 'mfs' && f['4'] > start + (exemption * PERCENT) / rate) {
    addFlag(flags, 'AMT_NOT_COMPUTED_SEPARATE');
    return null;
  }
  f['5'] = Math.max(0, exemption - percentOf(Math.max(0, f['4'] - start), rate));
  f['6'] = Math.max(0, f['4'] - f['5']);
  const excluded = f['6'] > 0 ? Math.max(0, x.excluded - x.disallowed) : 0;
  f['7'] = f['6'] === 0 ? 0 : Math.max(0, amtOn(f['6'] + excluded, x.status, figures) - amtOn(excluded, x.status, figures));
  f['10'] = Math.max(0, L['16'] - x.ftc);
  if (f['7'] <= f['10']) {
    f['11'] = 0;
    return f;
  }
  const ctx = x.amtForeignTax;
  let credit = 0;
  if (ctx) {
    // The carryover for the minimum tax is its own amount, which the app does not ask: none is used.
    // Line 4 never held the senior deduction, so there is none to add back here: schedule1A is null on purpose.
    const amt1116 = computeForm1116({ lines: { '11b': f['4'], '14': 0, '16': f['7'] }, schedule1A: null }, { ...ctx, carryover: 0 });
    credit = amt1116.credit;
    if (ctx.carryover > 0 && amt1116.lines['14'] < amt1116.lines['23'] && f['7'] - credit > f['10']) {
      addFlag(flags, 'AMT_NOT_COMPUTED_CARRYOVER');
      return null;
    }
  } else if (x.ftc > 0) {
    addFlag(flags, 'AMT_NOT_COMPUTED_CREDIT');
    return null;
  }
  f['8'] = credit;
  f['9'] = f['7'] - credit;
  f['11'] = Math.max(0, f['9'] - f['10']);
  addFlag(flags, 'AMT_APPLIES');
  // The second Form 1116 is attached unless its credit is the same as the regular one (Instructions, line 8).
  if (ctx && credit !== x.ftc) addFlag(flags, 'AMT_FORM_1116_NOT_IN_PDF');
  return f;
}

function reviewChecks(x, figures, flags) {
  if (x.excluded > x.wages) addFlag(flags, 'INPUT_INVALID');
  const persons = x.status === 'mfj' ? MFJ_PERSONS : 1;
  if (x.excluded > persons * fig(figures, 'feie.maximumExclusion')) addFlag(flags, 'EXCLUSION_ABOVE_FEIE_MAXIMUM');
  if (x.otherIncome) addFlag(flags, 'OTHER_INCOME_NOT_COMPUTED');
  if (x.status === 'mfj' && x.spouseOtherIncome) addFlag(flags, 'MFJ_SPOUSE_OTHER_INCOME_NOT_COMPUTED');
  if (x.mainHomeInUS && x.excluded === 0) addFlag(flags, 'EIC_NOT_COMPUTED');
  if (x.tipsOrOvertime) addFlag(flags, 'SCHEDULE_1A_NOT_COMPUTED');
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
  const s1a = schedule1A(L, x, figures, flags);
  L['13a'] = s1a ? s1a['44'] : 0;
  L['13b'] = 0;
  L['14'] = L['12e'] + L['12f'] + L['13a'] + L['13b'];
  L['15'] = Math.max(0, L['11b'] - L['14']);

  // Tax
  const ws = feiWorksheet(L['15'], x, figures, flags);
  L['16'] = ws ? ws['6'] : (x.excluded > 0 ? 0 : tax(L['15'], x.status, figures, flags));
  const f6251 = form6251(L, s1a, x, figures, flags);
  L['17'] = f6251 ? f6251['11'] : 0;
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
  const f8959 = form8959(x, figures, flags);
  // Line 23 is added after the credits on line 22, so no credit (foreign tax credit included) lowers either tax.
  const f8960 = form8960(L, x, figures, flags);
  L['23'] = (f8959 ? f8959['18'] : 0) + (f8960 ? f8960['17'] : 0);
  L['24a'] = L['22'] + L['23'];
  L['24b'] = 0;
  L['24c'] = L['24a'] + L['24b'];

  // Payments
  L['25a'] = x.withholding;
  L['25b'] = 0;
  L['25c'] = f8959 ? f8959['24'] : 0;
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
    schedule1A: s1a,
    form8959: f8959,
    form8960: f8960,
    form6251: f6251,
    scheduleB: schedB,
    flags,
    needsReview: flags.some((f) => f.level === 'review')
  };
}
