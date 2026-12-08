// The interview brain: pure functions, no DOM, no storage, no network.
// graph = parsed data/interview.json. answers = { questionId: value } kept in memory only.

import { checkPeriod, inPeriod } from "../tax/period.js";

const DAYS_IN_YEAR = 365;
const TAX_YEAR = 2026;
const FBAR_THRESHOLD = 10000;

export function conditionHolds(cond, answers) {
  const v = answers[cond.q];
  switch (cond.op) {
    case "is": return v === cond.value;
    case "isNot": return v !== undefined && v !== cond.value;
    case "in": return Array.isArray(cond.value) && cond.value.includes(v);
    case "gt": return typeof v === "number" && v > cond.value;
    case "yes": return v === true;
    case "pptTest": return effectiveTest(answers) === "ppt";
    case "notCustomPeriod": return !(effectiveTest(answers) === "ppt" && answers.periodChoice === "custom");
    case "no": return v === false;
    default: throw new Error("unknown showIf op: " + cond.op);
  }
}

export function isVisible(question, answers) {
  return (question.showIf || []).every((c) => conditionHolds(c, answers));
}

export function visibleQuestions(graph, answers) {
  return graph.questions.filter((q) => isVisible(q, answers));
}

export function isAnswered(q, answers) {
  return q.type === "info" || q.optional === true || answers[q.id] !== undefined;
}

export function firstUnanswered(graph, answers) {
  return visibleQuestions(graph, answers).find((q) => !isAnswered(q, answers)) || null;
}

export function neighbour(graph, answers, id, step) {
  const list = visibleQuestions(graph, answers);
  const i = list.findIndex((q) => q.id === id);
  return list[i + step] || null;
}

export function progress(graph, answers, id) {
  const list = visibleQuestions(graph, answers);
  const i = list.findIndex((q) => q.id === id);
  return { index: i + 1, total: list.length };
}

// Typed text to a number. Accepts 85,000 and $85000.50. Returns null when it is not a number.
export function parseAmount(text) {
  const clean = String(text).replace(/[\s,$]/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(clean)) return null;
  return Number(clean);
}

// Returns an error message, or null when the raw typed value is fine. raw is the form value.
// answers (optional) are the answers so far: one question is checked against an earlier one.
export function validate(q, raw, answers, today) {
  if (q.type === "date") {
    const check = checkPeriod(String(raw).trim(), TAX_YEAR, today);
    if (!check.ok) return check.message;
    if (String(raw).trim() === TAX_YEAR + "-01-01") return "That is the whole year " + TAX_YEAR + ". Go back and pick the year " + TAX_YEAR + " instead.";
    return null;
  }
  if (q.type === "money") {
    const amount = parseAmount(raw);
    if (amount === null) return "Please type a number, like 1200. Type 0 if there is none.";
    return null;
  }
  if (q.type === "count") {
    const clean = String(raw).trim();
    if (!/^\d+$/.test(clean)) return "Please type a whole number. Type 0 if there is none.";
    const n = Number(clean);
    if (q.min !== undefined && n < q.min) return "The smallest number here is " + q.min + ".";
    if (q.max !== undefined && n > q.max) return "The biggest number here is " + q.max + ".";
    if (q.id === "periodOutsideUsDays") {
      let outside = null;
      try { outside = answers ? customPeriod(answers) : null; } catch (e) { outside = null; }
      if (outside && n > outside.periodDays - outside.daysInYear) return "The part of your 12 months outside " + TAX_YEAR + " has only " + (outside.periodDays - outside.daysInYear) + " days. Check the number.";
    }
    const total = answers && answers.totalWorkdays;
    if (q.id === "foreignWorkdaysInPeriod" && typeof total === "number" && n > total) {
      return "This cannot be more than the " + total + " days you worked in all. Check both numbers.";
    }
    if (q.id === "usWorkdays" && typeof total === "number" && n > total) {
      return "This cannot be more than the " + total + " days you worked in all. Check both numbers.";
    }
    return null;
  }
  if (q.type === "choice" || q.type === "yesno") return raw === undefined || raw === "" ? "Please pick one answer." : null;
  if (q.type === "accounts") {
    if (!Array.isArray(raw)) return null;
    for (const a of raw) {
      if (!String(a.name).trim()) return "Each account needs a bank name.";
      if (!Number.isFinite(a.maxBalance) || a.maxBalance < 0) return "Each account needs its highest balance, like 18000.";
    }
  }
  return null;
}

// The proof the person relies on for the foreign earned income exclusion. A green card holder who is not
// known to be a citizen or national of a treaty country answers testPpt (days abroad); an old saved
// "bfr" answer is ignored for that person.
export function effectiveTest(answers) {
  if (answers.taxHomeForeign !== true) return "none";
  return answers.citizenship === "greencard-other" ? answers.testPpt : answers.test;
}

// The chosen 12 months, or null when the person uses the calendar year. Throws when "other 12 months" is
// chosen but the first day is missing or not allowed (the interview asks it before the result).
export function customPeriod(answers) {
  if (effectiveTest(answers) !== "ppt" || answers.periodChoice !== "custom") return null;
  const check = checkPeriod(String(answers.periodStart), TAX_YEAR);
  if (!check.ok || answers.periodStart === TAX_YEAR + "-01-01") throw new Error("periodStart is missing or not allowed");
  return { start: answers.periodStart, end: check.end, periodDays: check.periodDays, daysInYear: check.daysInYear };
}

export function usDayCount(days) {
  return Array.isArray(days) ? new Set(days).size : 0;
}

export function fbarSummary(accounts) {
  const list = Array.isArray(accounts) ? accounts : [];
  const total = list.reduce((s, a) => s + (a.maxBalance || 0), 0);
  return { count: list.length, total, required: total > FBAR_THRESHOLD };
}

// Everything the optimizer needs, from the answers. Throws if a visible question is open.
export function toOptimizerInput(answers) {
  const n = (id) => (typeof answers[id] === "number" ? answers[id] : 0);
  const b = (id) => answers[id] === true;
  const abroad = answers.taxHomeForeign === true;
  const usDays = usDayCount(answers.usDays);
  const mfj = answers.status === "mfj";
  const ret = {
    filingStatus: answers.status,
    wages: n("wages"),
    taxableInterest: n("taxableInterest"),
    federalWithholding: n("federalWithholding"),
    estimatedTaxPayments: n("estimatedTaxPayments"),
    qualifyingChildren: n("qualifyingChildren"),
    otherDependents: n("otherDependents"),
    socialSecurityTaxWithheld: n("socialSecurityTaxWithheld"),
    medicareTaxWithheld: n("medicareTaxWithheld"),
    medicareWages: n("medicareWages"),
    qualifiedTipsOrOvertime: b("qualifiedTipsOrOvertime"),
    taxpayerAge65: b("taxpayerAge65"),
    taxpayerBlind: b("taxpayerBlind"),
    spouseAge65: mfj && b("spouseAge65"),
    spouseBlind: mfj && b("spouseBlind"),
    spouseHasPay: mfj && b("spouseHasPay"),
    spouseValidSsn: mfj && b("spouseValidSsn"),
    canBeClaimedAsDependent: b("canBeClaimedAsDependent"),
    hasForeignAccount: Array.isArray(answers.accounts) && answers.accounts.length > 0,
    foreignTrust: typeof answers.foreignTrust === "boolean" ? answers.foreignTrust : undefined,
    mainHomeInUSMoreThanHalfYear: usDays > DAYS_IN_YEAR / 2,
    federalPublicBenefitEligible: true,
    // Words and dates for Form 2555 Parts I to III (not used by the engine).
    form2555Info: { test: effectiveTest(answers), citizenship: answers.citizenship, days: Array.isArray(answers.usDays) ? answers.usDays : [], year: 2026 }
  };
  const period = customPeriod(answers);
  const usDaysIn = period ? [...new Set(Array.isArray(answers.usDays) ? answers.usDays : [])].filter((d) => inPeriod(period.start, d)).length : usDays;
  const totalWorkdays = abroad ? n("totalWorkdays") : 260;
  const feie = {
    taxHomeForeign: abroad,
    test: effectiveTest(answers),
    bfrEligible: answers.citizenship === "citizen" || answers.citizenship === "greencard-treaty",
    qualifyingDays: effectiveTest(answers) === "bfr" ? n("qualifyingDays") : DAYS_IN_YEAR,
    periodDays: DAYS_IN_YEAR,
    fullDaysAbroad: Math.max(0, DAYS_IN_YEAR - usDays - n("travelDaysLost")),
    totalWorkdays,
    foreignWorkdays: abroad ? Math.max(0, totalWorkdays - n("usWorkdays")) : 0,
    claimHousing: b("claimHousing"),
    housingExpenses: n("housingExpenses"),
    housingLocation: answers.housingLocation || "other"
  };
  if (period) {
    // Other 12 months in a row: days abroad are counted in those months, only the days of the period inside the
    // tax year set the limit, and only work done abroad inside the period counts as foreign pay.
    feie.periodStart = period.start;
    feie.periodDays = period.periodDays;
    feie.qualifyingDays = period.daysInYear;
    feie.fullDaysAbroad = Math.max(0, period.periodDays - usDaysIn - n("travelDaysLost") - n("periodOutsideUsDays"));
    feie.foreignWorkdays = abroad ? Math.min(totalWorkdays, n("foreignWorkdaysInPeriod")) : 0;
    ret.form2555Info.periodStart = period.start;
    ret.form2555Info.periodEnd = period.end;
    ret.form2555Info.outsideUsDays = n("periodOutsideUsDays");
  }
  return { ret, feie, israeliTax: n("israeliTax"), ftcCarryover: n("ftcCarryover") };
}

// Plain words for one answer, for the review screen.
export function describeAnswer(q, answers) {
  const v = answers[q.id] === undefined && q.optional ? q.default : answers[q.id];
  if (v === undefined) return "Not answered yet";
  if (q.type === "yesno") return v ? "Yes" : "No";
  if (q.type === "choice") return (q.options.find((o) => o.value === v) || { label: String(v) }).label;
  if (q.type === "money") return "$" + v.toLocaleString("en-US");
  if (q.type === "count") return String(v);
  if (q.type === "date") return String(v);
  if (q.type === "calendar") return usDayCount(v) + " days in the US";
  if (q.type === "accounts") {
    const s = fbarSummary(v);
    return s.count === 0 ? "No accounts outside the US" : s.count + " account" + (s.count === 1 ? "" : "s") + ", up to $" + s.total.toLocaleString("en-US") + " in all";
  }
  return "";
}
