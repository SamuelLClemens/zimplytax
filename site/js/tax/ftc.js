// Form 1116 (foreign tax credit), general category income, one country
// (Israel). Pure ES module: no DOM, storage, network or JSON imports.
//
// Line numbers follow the 2025 Form 1116 and its instructions (the 2026 form
// was not published on 2026-12-04): the result carries the info flag
// FORM_1116_2025_EDITION. Rules and sources: docs/tax-rules-2026.md section 4.1.
// Wages from a foreign employer or earned abroad are general category income.

const DECIMAL_SCALE = 10000;

function round(n) {
  return Math.floor(n + 0.5);
}

// Decimal rounded half up to four places, as lines 3f and 19 ask (0.8756782 -> 0.8757).
function fourPlaces(ratio) {
  return Math.floor(ratio * DECIMAL_SCALE + 0.5) / DECIMAL_SCALE;
}

function need(v, name) {
  if (v === undefined || v === null) return 0;
  if (typeof v !== 'number' || !Number.isFinite(v)) throw new TypeError(name + ' must be a number');
  if (v < 0) throw new RangeError(name + ' cannot be negative');
  return round(v);
}

// ret: a computeReturn result built WITHOUT the foreign tax credit (its line 16 tax
//   and line 11b do not depend on the credit). Its schedule1A holds the senior deduction (line 43), or is null.
//   That deduction is part of line 14 but stays out of lines 3a and 18: 26 U.S.C. 904(b)(1) leaves out section
//   151 deductions, and it is one (151(d)(5)(C)). Sources: docs/zt-dividends-sources.md.
// ctx: { foreignWages (gross, before any exclusion), excluded (Form 2555 line 45, 0 if none),
//   grossIncomeAllSources (wages plus interest, before any exclusion),
//   foreignTax (taxes paid or accrued to Israel, US dollars, on the foreign wages),
//   carryover (unused general category taxes from other years),
//   definitelyRelatedExpenses (line 2),
//   taxAllocableToExcluded (optional, line 12: used by a joint return where each spouse's own foreign tax is
//     split by that spouse's own excluded share; without it line 12 uses the single pool) }
export function computeForm1116(ret, ctx) {
  const L = {};
  const foreignWages = need(ctx.foreignWages, 'foreignWages');
  const excluded = need(ctx.excluded, 'excluded');
  const grossAll = need(ctx.grossIncomeAllSources, 'grossIncomeAllSources');
  const tax = need(ctx.foreignTax, 'foreignTax');
  const flags = [{ code: 'FORM_1116_2025_EDITION', level: 'info' }];
  const senior = need(ret.schedule1A ? ret.schedule1A['43'] : 0, 'seniorDeduction');
  if (excluded > foreignWages) throw new RangeError('excluded cannot be more than foreignWages');

  // Part I
  L['1a'] = foreignWages - excluded;
  L['2'] = need(ctx.definitelyRelatedExpenses, 'definitelyRelatedExpenses');
  L['3a'] = ret.lines['14'] - senior;
  L['3b'] = 0;
  L['3c'] = L['3a'] + L['3b'];
  L['3d'] = foreignWages; // includes income excluded on Form 2555 (instructions, line 3d)
  L['3e'] = grossAll;
  L['3f'] = grossAll === 0 ? 0 : Math.min(1, fourPlaces(L['3d'] / L['3e']));
  L['3g'] = round(L['3c'] * L['3f']);
  L['4a'] = 0;
  L['4b'] = 0;
  L['5'] = 0;
  L['6'] = L['2'] + L['3g'] + L['4a'] + L['4b'] + L['5'];
  L['7'] = L['1a'] - L['6'];

  // Part II
  L['8'] = tax;

  // Part III
  L['9'] = L['8'];
  L['10'] = need(ctx.carryover, 'carryover');
  L['11'] = L['9'] + L['10'];
  // Taxes allocable to excluded income are not creditable (instructions, line 12).
  L['12'] = ctx.taxAllocableToExcluded !== undefined ? need(ctx.taxAllocableToExcluded, 'taxAllocableToExcluded')
    : excluded > 0 && foreignWages > 0 ? round((L['9'] * excluded) / foreignWages) : 0;
  L['13'] = 0;
  L['14'] = L['11'] - L['12'] + L['13'];
  L['15'] = L['7'];
  L['16'] = 0;
  L['17'] = L['15'] + L['16'];
  L['18'] = ret.lines['11b'] - ret.lines['14'] + senior;
  if (L['17'] <= 0 || L['18'] <= 0) L['19'] = 0;
  else L['19'] = Math.min(1, fourPlaces(L['17'] / L['18']));
  L['20'] = ret.lines['16'];
  L['21'] = round(L['20'] * L['19']);
  L['22'] = 0;
  L['23'] = L['21'] + L['22'];
  L['24'] = Math.max(0, Math.min(L['14'], L['23']));

  // Part IV (only the general category line is used)
  L['28'] = L['24'];
  L['32'] = L['28'];
  L['33'] = Math.min(L['20'], L['32']);
  L['34'] = 0;
  L['35'] = L['33'] - L['34'];

  return { lines: L, credit: L['35'], carryoverOut: Math.max(0, L['14'] - L['24']), flags };
}
