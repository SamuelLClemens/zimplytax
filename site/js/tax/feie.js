// Form 2555 (2026): qualification tests, foreign-source wages by workdays,
// housing exclusion (Part VI) and foreign earned income exclusion (Parts VII
// and VIII). Pure ES module: no DOM, storage, network or JSON imports. The
// caller passes the figures object (site/data/tax-2026.json).
//
// Line numbers follow the 2026 Form 2555 and its instructions. Rules and
// sources: docs/tax-rules-2026.md sections 2.2 and 3. Employees only: the
// housing deduction (Part IX) is for self-employed people and is not computed.

import { fig } from './tax-function.js';

const THOUSANDTHS = 1000;
const FLAG_TEXT = {
  NO_FOREIGN_TAX_HOME: ['review', 'The tax home is not in a foreign country, so Form 2555 does not apply.'],
  NO_TEST_MET: ['review', 'Neither the bona fide residence test nor the physical presence test is met, so nothing can be excluded.'],
  PPT_UNDER_330: ['review', 'Fewer than 330 full days were spent in a foreign country in the 12-month period, so the physical presence test fails.'],
  BFR_NOT_AVAILABLE: ['review', 'The bona fide residence test is open to a US citizen, or to a green card holder who is a citizen or national of a country with an income tax treaty in effect with the US. Use the physical presence test, or ask a tax professional.'],
  PPT_PERIOD_INVALID: ['review', 'The 12-month period must be 365 or 366 days and the days abroad cannot be more than the period.'],
  PPT_PERIOD_CHOSEN: ['info', 'The 12 months in a row were chosen by the person. Only the days of those 12 months that fall in the tax year set the limit, and only pay for work done abroad inside those 12 months counts.'],
  PARTIAL_YEAR_WORKDAYS: ['info', 'The qualifying period is shorter than the year: count only workdays inside the qualifying period as foreign workdays.'],
  US_WAGES_NOT_EXCLUDABLE: ['info', 'Pay for days worked in the United States is US-source income and stays taxable.'],
  HOUSING_CITY_LIMIT_ESTIMATED: ['estimated', 'ESTIMATED: the housing cost limit for your Israeli city comes from one IRS document (Notice 2026-25) and no second source was found, so it is marked estimated. Check it against the notice.'],
  HOUSING_BELOW_BASE: ['info', 'Housing costs after the location limit are not above the base housing amount, so there is no housing exclusion.'],
  MEALS_LODGING_NOT_COMPUTED: ['info', 'Meals and lodging excluded under section 119 (line 25) are not computed; enter 0 unless a professional says otherwise.']
};

function flag(flags, code) {
  if (flags.some((f) => f.code === code)) return;
  const [level, message] = FLAG_TEXT[code];
  flags.push({ code, level, message });
}

function whole(v, name) {
  if (v === undefined || v === null) return 0;
  if (typeof v !== 'number' || !Number.isFinite(v)) throw new TypeError(name + ' must be a number');
  if (v < 0) throw new RangeError(name + ' cannot be negative');
  return Math.floor(v + 0.5);
}

function days(v, name, max) {
  const n = whole(v, name);
  if (n !== (v === undefined || v === null ? 0 : v)) throw new TypeError(name + ' must be a whole number of days');
  if (n > max) throw new RangeError(name + ' cannot be more than ' + max);
  return n;
}

// Decimal rounded half up to three places, as lines 35 and 39 ask.
function thousandths(ratio) {
  return Math.floor(ratio * THOUSANDTHS + 0.5) / THOUSANDTHS;
}

const LOCATIONS = ['telAviv', 'jerusalemAndWestBank', 'beerSheva', 'other'];

function notQualified(reasonCodes, flags, foreignWages, usWages) {
  reasonCodes.forEach((c) => flag(flags, c));
  return { qualified: false, test: null, foreignEarnedIncome: 0, usSourceWages: usWages,
    lines: null, excludedForeignEarnedIncome: 0, flags, foreignWagesBeforeTests: foreignWages };
}

// input: { taxHomeForeign, test: 'bfr'|'ppt'|'none', qualifyingDays,
//   periodStart (ppt, optional ISO first day of the chosen 12 months; qualifyingDays is then the days of it in the tax year),
//   bfrEligible (false blocks bfr: green card holder without a treaty country), periodDays, fullDaysAbroad (ppt), wages, totalWorkdays, foreignWorkdays,
//   claimHousing, housingExpenses, housingLocation,
//   deductionsRelatedToExcludedIncome }
export function computeForm2555(input, figures) {
  const flags = [];
  const yearDays = fig(figures, 'feie.daysInTaxYear');
  const wages = whole(input.wages, 'wages');
  const totalWorkdays = days(input.totalWorkdays, 'totalWorkdays', 366);
  const foreignWorkdays = days(input.foreignWorkdays, 'foreignWorkdays', totalWorkdays);
  if (totalWorkdays === 0 && wages > 0) throw new RangeError('totalWorkdays must be above 0 when there are wages');
  const foreignWages = totalWorkdays === 0 ? 0 : Math.floor((wages * foreignWorkdays) / totalWorkdays + 0.5);
  const usWages = wages - foreignWages;
  if (usWages > 0) flag(flags, 'US_WAGES_NOT_EXCLUDABLE');

  if (!input.taxHomeForeign) return notQualified(['NO_FOREIGN_TAX_HOME'], flags, foreignWages, wages);
  const test = input.test;
  if (test === 'ppt') {
    const period = whole(input.periodDays, 'periodDays');
    const abroad = whole(input.fullDaysAbroad, 'fullDaysAbroad');
    const inYear = input.qualifyingDays === undefined || input.qualifyingDays === null ? 0 : whole(input.qualifyingDays, 'qualifyingDays');
    if ((period !== 365 && period !== 366) || abroad > period || inYear > period) {
      return notQualified(['PPT_PERIOD_INVALID'], flags, foreignWages, wages);
    }
    if (abroad < fig(figures, 'feie.physicalPresenceMinimumDays')) {
      return notQualified(['PPT_UNDER_330'], flags, foreignWages, wages);
    }
  } else if (test === 'bfr' && input.bfrEligible === false) {
    return notQualified(['BFR_NOT_AVAILABLE'], flags, foreignWages, wages);
  } else if (test !== 'bfr') {
    return notQualified(['NO_TEST_MET'], flags, foreignWages, wages);
  }

  const qDays = days(input.qualifyingDays === undefined ? yearDays : input.qualifyingDays, 'qualifyingDays', yearDays);
  if (qDays === 0) return notQualified(['NO_TEST_MET'], flags, foreignWages, wages);
  if (qDays < yearDays) flag(flags, 'PARTIAL_YEAR_WORKDAYS');
  if (test === 'ppt' && input.periodStart) flag(flags, 'PPT_PERIOD_CHOSEN');
  flag(flags, 'MEALS_LODGING_NOT_COMPUTED');

  const L = {};
  L['19'] = foreignWages;
  L['24'] = foreignWages;
  L['25'] = 0;
  L['26'] = L['24'] - L['25'];
  L['27'] = L['26'];

  L['36'] = 0;
  if (input.claimHousing) {
    const loc = input.housingLocation === undefined ? 'other' : input.housingLocation;
    if (!LOCATIONS.includes(loc)) throw new RangeError('housingLocation is not recognised: ' + loc);
    L['28'] = whole(input.housingExpenses, 'housingExpenses');
    if (qDays === yearDays) {
      L['29b'] = loc === 'other' ? fig(figures, 'feie.defaultHousingLimit') : fig(figures, 'feie.housingLimitIsrael')[loc];
    } else {
      const daily = loc === 'other' ? fig(figures, 'feie.defaultHousingDaily') : fig(figures, 'feie.housingDailyIsrael')[loc];
      L['29b'] = Math.floor(daily * qDays + 0.5);
    }
    L['30'] = Math.min(L['28'], L['29b']);
    if (loc !== 'other' && L['28'] > L['29b']) flag(flags, 'HOUSING_CITY_LIMIT_ESTIMATED');
    L['31'] = qDays;
    L['32'] = qDays === yearDays ? fig(figures, 'feie.baseHousingAmount') : Math.floor(fig(figures, 'feie.baseHousingDaily') * qDays + 0.5);
    L['33'] = L['30'] - L['32'];
    if (L['33'] <= 0) {
      L['33'] = 0;
      flag(flags, 'HOUSING_BELOW_BASE');
    } else {
      // Line 34, employer-provided amounts: all foreign earned income the employer paid, the salary
      // included, not only a housing extra (Form 2555 instructions, line 34; Pub. 54; 26 CFR
      // 1.911-4(d)(2)). This engine handles employees whose foreign earned income is all pay from
      // an employer, so line 34 equals line 27.
      L['34'] = L['27'];
      L['35'] = L['27'] === 0 ? 0 : Math.min(1, thousandths(L['34'] / L['27']));
      L['36'] = Math.min(Math.floor(L['33'] * L['35'] + 0.5), L['34']);
    }
  }

  L['37'] = fig(figures, 'feie.maximumExclusion');
  L['38'] = qDays;
  L['39'] = qDays === yearDays ? 1 : thousandths(qDays / yearDays);
  L['40'] = Math.floor(L['37'] * L['39'] + 0.5);
  L['41'] = Math.max(0, L['27'] - L['36']);
  L['42'] = Math.min(L['40'], L['41']);
  L['43'] = L['36'] + L['42'];
  L['44'] = whole(input.deductionsRelatedToExcludedIncome, 'deductionsRelatedToExcludedIncome');
  L['45'] = Math.max(0, L['43'] - L['44']);

  return { qualified: true, test, foreignEarnedIncome: L['27'], usSourceWages: usWages, lines: L,
    excludedForeignEarnedIncome: L['45'], flags };
}
