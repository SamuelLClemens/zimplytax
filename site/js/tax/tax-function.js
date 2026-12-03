// Regular income tax on taxable income (Form 1040 line 16 method).
// Pure ES module: no DOM, no storage, no network. All figures come from the
// figures object (site/data/tax-2026.json shape), never from literals here.
//
// Method (docs/tax-rules-2026.md section 4.1a):
// - Taxable income below taxTable.upperLimit: Tax Table. Each row is a band of
//   width taxTable.bands[i].width; the printed amount equals the bracket tax at
//   the row midpoint, rounded to whole dollars (checked against every row of the
//   printed 2025 table; INFERENCE for 2026 until the 2026 table is published).
// - Otherwise: Tax Computation Worksheet, which equals the bracket formula
//   base + rate x (income - over), rounded to whole dollars.
//
// Arithmetic is exact integer arithmetic: amounts in cents, tax in
// hundredths of a cent (cents x whole-number percent), no float multiplication.

export const CENTS_PER_DOLLAR = 100;
const PERCENT = 100;
const HUNDREDTHS_OF_CENT_PER_DOLLAR = CENTS_PER_DOLLAR * PERCENT;
const HALF = 2;

export const STATUSES = ['single', 'mfj', 'mfs', 'hoh', 'qss'];

// Read { value } from a sourced figure. Throws when the figure is missing so a
// data gap can never turn into a silent zero.
export function fig(node, path) {
  let cur = node;
  for (const key of path.split('.')) {
    if (cur === null || typeof cur !== 'object' || !(key in cur)) {
      throw new Error('Missing tax figure: ' + path);
    }
    cur = cur[key];
  }
  if (cur === null || typeof cur !== 'object' || !('value' in cur)) {
    throw new Error('Tax figure has no value: ' + path);
  }
  return cur.value;
}

// Whole dollars to cents. Dollar amounts in the data may carry cents
// (for example a bracket base of 192,979.25), so round to the nearest cent.
export function dollarsToCents(dollars) {
  return Math.round(dollars * CENTS_PER_DOLLAR);
}

// Round a non-negative amount in hundredths of a cent to whole dollars,
// half up (IRS: drop amounts under 50 cents, round 50 to 99 cents up).
function hundredthsOfCentToDollars(t) {
  return Math.floor((t + HUNDREDTHS_OF_CENT_PER_DOLLAR / HALF) / HUNDREDTHS_OF_CENT_PER_DOLLAR);
}

function bracketsFor(status, figures) {
  if (!STATUSES.includes(status)) throw new Error('Unknown filing status: ' + status);
  const rows = fig(figures, 'brackets.' + status);
  if (!Array.isArray(rows) || rows.length === 0) throw new Error('No brackets for ' + status);
  return rows;
}

// Bracket tax on an income given in cents, returned in hundredths of a cent.
function bracketTaxHundredths(incomeCents, rows) {
  let row = rows[0];
  for (const r of rows) {
    if (incomeCents > dollarsToCents(r.over)) row = r;
  }
  const baseCents = dollarsToCents(row.base);
  const overCents = dollarsToCents(row.over);
  return baseCents * PERCENT + (incomeCents - overCents) * row.ratePct;
}

// The Tax Table row that holds a whole-dollar taxable income: { from, to }.
export function taxTableRow(income, figures) {
  const bands = fig(figures, 'taxTable.bands');
  for (const b of bands) {
    if (income >= b.from && income < b.to) {
      const start = b.from + Math.floor((income - b.from) / b.width) * b.width;
      return { from: start, to: start + b.width };
    }
  }
  throw new Error('No Tax Table band for ' + income);
}

// Tax on a whole-dollar taxable income. Returns { tax, method } where method is
// 'none' (income 0), 'table' or 'tcw'.
export function taxOnIncome(taxableIncome, status, figures) {
  if (!Number.isInteger(taxableIncome)) throw new Error('Taxable income must be whole dollars');
  const rows = bracketsFor(status, figures);
  if (taxableIncome <= 0) return { tax: 0, method: 'none' };
  const upper = fig(figures, 'taxTable.upperLimit');
  if (taxableIncome < upper) {
    const row = taxTableRow(taxableIncome, figures);
    // Midpoint in cents: (from + to) / 2 dollars = (from + to) x 50 cents.
    const midCents = (row.from + row.to) * (CENTS_PER_DOLLAR / HALF);
    return { tax: hundredthsOfCentToDollars(bracketTaxHundredths(midCents, rows)), method: 'table', row };
  }
  const cents = taxableIncome * CENTS_PER_DOLLAR;
  return { tax: hundredthsOfCentToDollars(bracketTaxHundredths(cents, rows)), method: 'tcw' };
}

// Data integrity: each bracket base must equal the tax at the top of the band
// below it. Returns a list of problems (empty when the table is consistent).
export function checkBrackets(figures) {
  const problems = [];
  for (const status of Object.keys(figures.brackets || {})) {
    const rows = bracketsFor(status, figures);
    if (rows[0].over !== 0 || rows[0].base !== 0) problems.push(status + ': first band must start at 0 with base 0');
    for (let i = 1; i < rows.length; i++) {
      const prev = rows[i - 1];
      const expected = dollarsToCents(prev.base) * PERCENT
        + (dollarsToCents(rows[i].over) - dollarsToCents(prev.over)) * prev.ratePct;
      if (expected !== dollarsToCents(rows[i].base) * PERCENT) {
        problems.push(status + ': base at ' + rows[i].over + ' is ' + rows[i].base
          + ', bands below give ' + (expected / HUNDREDTHS_OF_CENT_PER_DOLLAR));
      }
      if (!(rows[i].over > prev.over) || !(rows[i].ratePct > prev.ratePct)) {
        problems.push(status + ': bands must rise at ' + rows[i].over);
      }
    }
  }
  return problems;
}
