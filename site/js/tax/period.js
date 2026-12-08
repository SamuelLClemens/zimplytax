// The 12 months in a row for the physical presence test (Form 2555 line 16). Pure ES module: no DOM,
// storage or network. A period is chosen by its first day and lasts 12 months: it ends the day before
// the same date one year later, so it has 365 days, or 366 when it holds a 29 February.
// Rules and sources: docs/tax-rules-2026.md, "The 12 months in a row (slice ZT-12M)".

const DAY = 86400000;

// "2025-07-01" to a UTC time, or null when it is not a real calendar date.
export function isoToTime(iso) {
  if (typeof iso !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [y, m, d] = iso.split('-').map(Number);
  const t = Date.UTC(y, m - 1, d);
  const back = new Date(t);
  if (back.getUTCFullYear() !== y || back.getUTCMonth() !== m - 1 || back.getUTCDate() !== d) return null;
  return t;
}

export function timeToIso(t) {
  const d = new Date(t);
  return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0') + '-' + String(d.getUTCDate()).padStart(2, '0');
}

// Last day of the 12 months that start on startIso. Null for a bad date. A start of 29 February ends on
// 28 February of the next year (12 months later is 1 March, minus one day).
export function periodEnd(startIso) {
  const t = isoToTime(startIso);
  if (t === null) return null;
  const s = new Date(t);
  return timeToIso(Date.UTC(s.getUTCFullYear() + 1, s.getUTCMonth(), s.getUTCDate()) - DAY);
}

// 365 or 366. Null for a bad date.
export function periodDayCount(startIso) {
  const end = periodEnd(startIso);
  return end === null ? null : (isoToTime(end) - isoToTime(startIso)) / DAY + 1;
}

// How many days of the period fall inside the calendar year (0 when none).
export function daysInYearWithin(startIso, year) {
  const end = periodEnd(startIso);
  if (end === null) return null;
  const from = Math.max(isoToTime(startIso), Date.UTC(year, 0, 1));
  const to = Math.min(isoToTime(end), Date.UTC(year, 11, 31));
  return to < from ? 0 : (to - from) / DAY + 1;
}

// Is the iso date inside the period that starts on startIso?
export function inPeriod(startIso, iso) {
  const end = periodEnd(startIso);
  const t = isoToTime(iso);
  if (end === null || t === null) return false;
  return t >= isoToTime(startIso) && t <= isoToTime(end);
}

// Checks a chosen first day for the given tax year. today (an ISO date) is optional: a period that has
// not ended yet cannot be counted, because the days have not happened. Returns
// { ok: true, end, periodDays, daysInYear } or { ok: false, message }.
export function checkPeriod(startIso, taxYear, today) {
  const t = isoToTime(startIso);
  if (t === null) return { ok: false, message: 'Please type a real date, like 2025-07-01.' };
  const end = periodEnd(startIso);
  const yearStart = Date.UTC(taxYear, 0, 1);
  const yearEnd = Date.UTC(taxYear, 11, 31);
  if (isoToTime(end) < yearStart) {
    return { ok: false, message: 'These 12 months end before ' + taxYear + ' starts. Pick 12 months that include some days of ' + taxYear + '.' };
  }
  if (t > yearEnd) {
    return { ok: false, message: 'These 12 months start after ' + taxYear + ' ends. Pick 12 months that include some days of ' + taxYear + '.' };
  }
  if (today !== undefined) {
    const now = isoToTime(today);
    if (now !== null && isoToTime(end) > now) {
      return { ok: false, message: 'These 12 months end on ' + end + ', which has not come yet. I can only count days that already happened.' };
    }
  }
  return { ok: true, end, periodDays: periodDayCount(startIso), daysInYear: daysInYearWithin(startIso, taxYear) };
}
