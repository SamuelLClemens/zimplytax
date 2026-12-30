// The interview brain: pure functions, no DOM, no storage, no network.
// graph = parsed data/interview.json. answers = { questionId: value } kept in memory only.

import { checkPeriod, inPeriod } from "../tax/period.js";
import { t, has, longDate } from "./i18n.js";

const DAYS_IN_YEAR = 365;
const TAX_YEAR = 2026;
const FBAR_THRESHOLD = 10000;
// The spouse's own answers use the same question ids with this prefix (sp_wages, sp_usDays, ...).
const SP = "sp_";

// Puts the words back into the question graph. data/interview.json holds structure only; every title, help text,
// example, short name, body and option label lives in the strings file under q.<id>.<field> and q.<id>.o.<value>.
export function applyQuestionText(graph) {
  for (const q of graph.questions) {
    for (const k of ["short", "title", "explain", "example", "body"]) {
      if (has("q." + q.id + "." + k)) q[k] = t("q." + q.id + "." + k);
    }
    for (const o of q.options || []) o.label = t("q." + q.id + ".o." + o.value);
  }
  return graph;
}

// A joint return where the spouse also has W-2 pay: the spouse is then asked the same questions as you.
export function hasSpousePay(answers) {
  return answers.status === "mfj" && answers.spouseHasW2 === true;
}

export function conditionHolds(cond, answers) {
  const v = answers[cond.q];
  switch (cond.op) {
    case "is": return v === cond.value;
    case "isNot": return v !== undefined && v !== cond.value;
    case "in": return Array.isArray(cond.value) && cond.value.includes(v);
    case "gt": return typeof v === "number" && v > cond.value;
    case "yes": return v === true;
    case "pptTest": return effectiveTest(answers, cond.p || "") === "ppt";
    case "notCustomPeriod": return !(effectiveTest(answers, cond.p || "") === "ppt" && answers[(cond.p || "") + "periodChoice"] === "custom");
    case "hasSpouseW2": return hasSpousePay(answers);
    case "someoneAbroad": return answers.taxHomeForeign === true || (hasSpousePay(answers) && answers[SP + "taxHomeForeign"] === true);
    case "bothAbroad": return answers.taxHomeForeign === true && hasSpousePay(answers) && answers[SP + "taxHomeForeign"] === true;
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

// The ticked values of a check-box list, in the order of the list. A value the list does not know is left out.
export function ticked(q, answers) {
  const v = answers[q.id];
  return Array.isArray(v) ? q.options.map((o) => o.value).filter((x) => v.includes(x)) : [];
}

export function isAnswered(q, answers) {
  if (q.type === "checks") return ticked(q, answers).length > 0;
  return q.type === "info" || q.optional === true || answers[q.id] !== undefined;
}

// The first answer the figures still need. A list of ticks (type "checks") never changes a figure, so an open list
// holds back no result and no warning: a save made before the list shows all it showed before. The check screen and
// the interview still ask for it.
export function firstUnanswered(graph, answers) {
  return visibleQuestions(graph, answers).find((q) => q.type !== "checks" && !isAnswered(q, answers)) || null;
}

// Pages (slice ZT-M8): consecutive visible questions that carry the same "page" tag share one screen, so zero-default
// answers take one tap instead of one screen each. A question without a tag is a page of its own. The page id is the
// id of its first visible member.
export function pages(graph, answers) {
  const out = [];
  for (const q of visibleQuestions(graph, answers)) {
    const last = out[out.length - 1];
    if (q.page && last && last.name === q.page) last.members.push(q);
    else out.push({ id: q.id, name: q.page || null, members: [q] });
  }
  return out;
}

export function pageOf(graph, answers, id) {
  return pages(graph, answers).find((p) => p.members.some((m) => m.id === id)) || null;
}

export function neighbour(graph, answers, id, step) {
  const list = pages(graph, answers);
  const i = list.findIndex((p) => p.members.some((m) => m.id === id));
  const p = list[i + step];
  return p ? p.members[0] : null;
}

// Progress (slice ZT-HONEST): five parts for every person. The number of questions changes with the answers, so a
// question count would move while someone types; the parts never do. The spouse's questions count inside part 3.
// The part and the bar come from the fixed order of the question graph, so neither can go back on the way forward.
const PART_OF_GROUP = { me: 1, pay: 2, days: 3, spouse: 3, tax: 4, other: 5 };
export const PARTS = 5;
export function progress(graph, answers, id) {
  let part = 1;
  const parts = graph.questions.map((q) => (part = Math.max(part, PART_OF_GROUP[q.group] || part)));
  const page = pageOf(graph, answers, id);
  const at = graph.questions.findIndex((q) => q.id === (page ? page.members[page.members.length - 1].id : id));
  const index = parts[at];
  const done = (at - parts.indexOf(index) + 1) / parts.filter((n) => n === index).length;
  return { index, total: PARTS, value: Math.round((index - 1 + done) * 100), max: PARTS * 100 };
}

// Typed text to a number. Accepts 85,000 and $85000.50. Returns null when it is not a number.
export const MAX_AMOUNT = 1e11;   // 100 billion: far above any real return, far below where sums overflow
export const MAX_COUNT = 100000;
export function parseAmount(text) {
  const clean = String(text).replace(/[\s,$]/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(clean)) return null;
  const n = Number(clean);
  return n <= MAX_AMOUNT ? n : null;  // a huge number would turn the result into Infinity
}

// Returns an error message, or null when the raw typed value is fine. raw is the form value.
// answers (optional) are the answers so far: one question is checked against an earlier one.
export function validate(q, raw, answers, today) {
  if (q.type === "date") {
    const check = checkPeriod(String(raw).trim(), TAX_YEAR, today);
    if (!check.ok) return t(check.key, check.params && check.params.end ? { ...check.params, end: longDate(check.params.end) } : check.params);
    if (String(raw).trim() === TAX_YEAR + "-01-01") return t("v.wholeYear", { year: TAX_YEAR });
    return null;
  }
  if (q.type === "money") {
    const amount = parseAmount(raw);
    if (amount === null) return t("v.number");
    return null;
  }
  if (q.type === "count") {
    const clean = String(raw).trim();
    if (!/^\d+$/.test(clean)) return t("v.whole");
    const n = Number(clean);
    if (n > MAX_COUNT) return t("v.max", { n: MAX_COUNT });
    if (q.min !== undefined && n < q.min) return t("v.min", { n: q.min });
    if (q.max !== undefined && n > q.max) return t("v.max", { n: q.max });
    const pre = q.person === "spouse" ? SP : "";
    const base = q.base || q.id;
    const total = answers && answers[pre + "totalWorkdays"];
    if (base === "periodOutsideUsDays") {
      let outside = null;
      try { outside = answers ? customPeriod(answers, pre) : null; } catch (e) { outside = null; }
      if (outside && n > outside.periodDays - outside.daysInYear) return t("v.outside", { year: TAX_YEAR, days: outside.periodDays - outside.daysInYear });
    }
    if ((base === "foreignWorkdaysInPeriod" || base === "usWorkdays") && typeof total === "number" && n > total) {
      return t("v.moreThanTotal", { total });
    }
    return null;
  }
  if (q.type === "choice" || q.type === "yesno") return raw === undefined || raw === "" ? t("v.pick") : null;
  if (q.type === "checks") return Array.isArray(raw) && raw.length ? null : t("v.pickSome");
  if (q.type === "accounts") {
    if (!Array.isArray(raw)) return null;
    for (const a of raw) {
      if (!String(a.name).trim()) return t("v.bank");
      if (!Number.isFinite(a.maxBalance) || a.maxBalance < 0) return t("v.balance");
    }
  }
  return null;
}

// The proof the person relies on for the foreign earned income exclusion. A green card holder who is not
// known to be a citizen or national of a treaty country answers testPpt (days abroad); an old saved
// "bfr" answer is ignored for that person.
// pre is "" for you and "sp_" for your spouse. A spouse who is neither a citizen nor a green card holder (or
// not sure) is never given the exclusion here; the result screen says so.
export function effectiveTest(answers, pre = "") {
  if (answers[pre + "taxHomeForeign"] !== true) return "none";
  const c = answers[pre + "citizenship"];
  if (c === "other") return "none";
  return c === "greencard-other" ? answers[pre + "testPpt"] : answers[pre + "test"];
}

// The chosen 12 months, or null when the person uses the calendar year. Throws when "other 12 months" is
// chosen but the first day is missing or not allowed (the interview asks it before the result).
export function customPeriod(answers, pre = "") {
  if (effectiveTest(answers, pre) !== "ppt" || answers[pre + "periodChoice"] !== "custom") return null;
  const start = answers[pre + "periodStart"];
  const check = checkPeriod(String(start), TAX_YEAR);
  if (!check.ok || start === TAX_YEAR + "-01-01") throw new Error("periodStart is missing or not allowed");
  return { start, end: check.end, periodDays: check.periodDays, daysInYear: check.daysInYear };
}

export function usDayCount(days) {
  return Array.isArray(days) ? new Set(days).size : 0;
}

export function fbarSummary(accounts) {
  const list = Array.isArray(accounts) ? accounts : [];
  const total = list.reduce((s, a) => s + (a.maxBalance || 0), 0);
  return { count: list.length, total, required: total > FBAR_THRESHOLD };
}

// The Form 2555 side of one person's answers: pre is "" for you and "sp_" for your spouse. housing says whether
// the housing costs (asked once for the household) are claimed on this person's Form 2555.
function personFeie(answers, pre, housing) {
  const n = (id) => (typeof answers[pre + id] === "number" ? answers[pre + id] : 0);
  const abroad = answers[pre + "taxHomeForeign"] === true;
  const test = effectiveTest(answers, pre);
  const days = Array.isArray(answers[pre + "usDays"]) ? answers[pre + "usDays"] : [];
  const usDays = usDayCount(answers[pre + "usDays"]);
  const citizenship = answers[pre + "citizenship"];
  const period = customPeriod(answers, pre);
  const usDaysIn = period ? [...new Set(days)].filter((d) => inPeriod(period.start, d)).length : usDays;
  const totalWorkdays = abroad ? n("totalWorkdays") : 260;
  const feie = {
    taxHomeForeign: abroad,
    test,
    bfrEligible: citizenship === "citizen" || citizenship === "greencard-treaty",
    qualifyingDays: test === "bfr" ? n("qualifyingDays") : DAYS_IN_YEAR,
    periodDays: DAYS_IN_YEAR,
    fullDaysAbroad: Math.max(0, DAYS_IN_YEAR - usDays - n("travelDaysLost")),
    totalWorkdays,
    foreignWorkdays: abroad ? Math.max(0, totalWorkdays - n("usWorkdays")) : 0,
    claimHousing: housing && answers.claimHousing === true,
    housingExpenses: housing && typeof answers.housingExpenses === "number" ? answers.housingExpenses : 0,
    housingLocation: answers.housingLocation || "other"
  };
  // Words and dates for Form 2555 Parts I to III (not used by the engine).
  const info = { test, citizenship, days, year: 2026 };
  if (period) {
    // Other 12 months in a row: days abroad are counted in those months, only the days of the period inside the
    // tax year set the limit, and only work done abroad inside the period counts as foreign pay.
    feie.periodStart = period.start;
    feie.periodDays = period.periodDays;
    feie.qualifyingDays = period.daysInYear;
    feie.fullDaysAbroad = Math.max(0, period.periodDays - usDaysIn - n("travelDaysLost") - n("periodOutsideUsDays"));
    feie.foreignWorkdays = abroad ? Math.min(totalWorkdays, n("foreignWorkdaysInPeriod")) : 0;
    info.periodStart = period.start;
    info.periodEnd = period.end;
    info.outsideUsDays = n("periodOutsideUsDays");
  }
  return { feie, info };
}

// Everything the optimizer needs, from the answers. The lists of income kinds (type checks) never go in: they change no figure. Throws if a visible question is open.
// A joint return where the spouse also has W-2 pay adds spouse: { ... } and youWages (see tax/optimize.js).
export function toOptimizerInput(answers) {
  const n = (id) => (typeof answers[id] === "number" ? answers[id] : 0);
  const b = (id) => answers[id] === true;
  const usDays = usDayCount(answers.usDays);
  const mfj = answers.status === "mfj";
  const couple = hasSpousePay(answers);
  const sn = (id) => (couple && typeof answers[SP + id] === "number" ? answers[SP + id] : 0);
  // Housing is asked once. With two people abroad it goes on the Form 2555 of the one named; with one person
  // abroad it goes on that person's form.
  const youAbroad = answers.taxHomeForeign === true;
  const spouseAbroad = couple && answers[SP + "taxHomeForeign"] === true;
  const spouseHousing = spouseAbroad && (!youAbroad || answers.housingClaimant === "spouse");
  const ret = {
    filingStatus: answers.status,
    wages: n("wages") + sn("wages"),
    taxableInterest: n("taxableInterest"),
    federalWithholding: n("federalWithholding") + sn("federalWithholding"),
    estimatedTaxPayments: n("estimatedTaxPayments"),
    qualifyingChildren: n("qualifyingChildren"),
    otherDependents: n("otherDependents"),
    socialSecurityTaxWithheld: n("socialSecurityTaxWithheld") + sn("socialSecurityTaxWithheld"),
    medicareTaxWithheld: n("medicareTaxWithheld") + sn("medicareTaxWithheld"),
    medicareWages: n("medicareWages") + sn("medicareWages"),
    qualifiedTipsOrOvertime: b("qualifiedTipsOrOvertime"),
    taxpayerAge65: b("taxpayerAge65"),
    taxpayerBlind: b("taxpayerBlind"),
    spouseAge65: mfj && b("spouseAge65"),
    spouseBlind: mfj && b("spouseBlind"),
    spouseOtherIncome: mfj && b("spouseOtherIncome"),
    spouseValidSsn: mfj && b("spouseValidSsn"),
    otherIncome: b("otherIncome"),
    canBeClaimedAsDependent: b("canBeClaimedAsDependent"),
    hasForeignAccount: Array.isArray(answers.accounts) && answers.accounts.length > 0,
    foreignTrust: typeof answers.foreignTrust === "boolean" ? answers.foreignTrust : undefined,
    mainHomeInUSMoreThanHalfYear: usDays > DAYS_IN_YEAR / 2,
    federalPublicBenefitEligible: true
  };
  if (couple) ret.largestMedicareWages = Math.max(n("medicareWages"), sn("medicareWages"));
  const you = personFeie(answers, "", !spouseHousing);
  ret.form2555Info = you.info;
  const out = { ret, feie: you.feie, israeliTax: n("israeliTax"), ftcCarryover: n("ftcCarryover") };
  if (couple) {
    const sp = personFeie(answers, SP, spouseHousing);
    out.youWages = n("wages");
    ret.spouseForm2555Info = sp.info;
    out.spouse = { feie: sp.feie, wages: sn("wages"), israeliTax: sn("israeliTax"),
      residencyUnclear: answers[SP + "taxHomeForeign"] === true && answers[SP + "citizenship"] === "other",
      // Only an answered question counts: the spouse is asked about status only when living abroad.
      statusKnownUs: spouseAbroad && ["citizen", "greencard-treaty", "greencard-other"].includes(answers[SP + "citizenship"]),
      housingSharedBothAbroad: youAbroad && spouseAbroad && answers.claimHousing === true };
  }
  return out;
}

// Plain words for one answer, for the review screen.
export function describeAnswer(q, answers) {
  const v = answers[q.id] === undefined && q.optional ? q.default : answers[q.id];
  if (v === undefined) return t("d.none");
  if (q.type === "yesno") return v ? t("d.yes") : t("d.no");
  if (q.type === "choice") return (q.options.find((o) => o.value === v) || { label: String(v) }).label;
  if (q.type === "checks") return ticked(q, answers).map((x) => q.options.find((o) => o.value === x).label).join(", ") || t("d.none");
  if (q.type === "money") return "$" + v.toLocaleString("en-US");
  if (q.type === "count") return String(v);
  if (q.type === "date") return longDate(v);
  if (q.type === "calendar") return t("d.days", { n: usDayCount(v) });
  if (q.type === "accounts") {
    const s = fbarSummary(v);
    return s.count === 0 ? t("d.noAccounts") : t(s.count === 1 ? "d.acct1" : "d.acctN", { n: s.count, total: "$" + s.total.toLocaleString("en-US") });
  }
  return "";
}
