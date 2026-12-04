// Form 8938 (specified foreign financial assets) filing check. Pure: no DOM, no storage, no network.
// Source for every figure: data/tax-2026.json (form8938Abroad, form8938US), from the IRS instructions.
//
// The interview records the highest balance of each foreign bank account, not the year-end balance.
// The sum of those highest balances is an upper bound for both the year-end total and the highest
// total at any time. So a sum at or below the year-end threshold proves the form is not needed.
// A higher sum cannot prove it is needed, so the answer is "check". Assets that are not bank
// accounts (foreign shares, pension and deferred compensation plans) are never counted here.

const KEY = { mfj: "mfj", mfs: "mfs" };

export function livesAbroad(taxHomeForeign, test) {
  return taxHomeForeign === true && (test === "bfr" || test === "ppt");
}

export function form8938Check(accounts, filingStatus, abroad, figures) {
  const list = Array.isArray(accounts) ? accounts : [];
  const total = list.reduce((s, a) => s + (Number.isFinite(a && a.maxBalance) ? a.maxBalance : 0), 0);
  const group = figures[abroad ? "form8938Abroad" : "form8938US"];
  const k = KEY[filingStatus] || "unmarried";
  const yearEnd = group[k + "YearEnd"].value;
  const anyTime = group[k + "AnyTime"].value;
  const verdict = total <= yearEnd ? "notNeeded" : "check";
  return { verdict, total, yearEnd, anyTime, abroad: !!abroad, count: list.length };
}
