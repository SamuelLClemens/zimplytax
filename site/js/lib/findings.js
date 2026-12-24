// The one findings list: every warning the app can show, with its level, the question that changes it and the
// form lines it leaves blank. The result screen, the check screen, the forms screen and their printed pages all
// read it. Pure: no DOM, no storage, no network. Words live in data/i18n/<lang>.json.
import { isVisible } from "./interview.js";

// stop: the app does not cover the case. look: check it. note: good to know, or work left for the person.
// The owner decided (2026-12-23) that no finding blocks printing; this is the one switch per level.
export const LEVELS = {
  stop: { blocksPrint: false },
  look: { blocksPrint: false },
  note: { blocksPrint: false }
};

// One row per engine flag code (a test fails when a code has none). box: where it is drawn; no box means the
// person is not shown a warning. fix: the question that changes it. blank: form lines left blank.
const stop = (fix, blank) => ({ level: "stop", box: "stop", fix, blank });
const look = (fix) => ({ level: "look", box: "look", fix });
const estimated = (fix) => ({ level: "note", box: "estimated", fix });
// Drawn right beside the total: what the total does not check.
const beside = (fix) => ({ level: "look", box: "total", fix });
const hidden = (blank) => ({ level: "note", box: null, blank });

export const ROWS = {
  OTHER_INCOME_NOT_COMPUTED: stop("otherIncome"),
  MFJ_SPOUSE_OTHER_INCOME_NOT_COMPUTED: stop("spouseOtherIncome"),
  DEPENDENT_FILER: stop("canBeClaimedAsDependent"),
  MFS_SPOUSE_ITEMIZES: stop("status"),
  EIC_NOT_COMPUTED: stop("usDays", ["27a"]),
  SCHEDULE_1A_NOT_COMPUTED: stop("qualifiedTipsOrOvertime", ["13a"]),
  SCHEDULE_3A_DRAFT: stop("citizenship"),
  SCHEDULE_3A_STATUS_MISSING: look("citizenship"),
  SENIOR_DEDUCTION_MFS: look("status"),
  ADDITIONAL_MEDICARE_WITHHOLDING_UNKNOWN: look("medicareTaxWithheld"),
  MEDICARE_WITHHOLDING_MISMATCH: look("medicareTaxWithheld"),
  PART_IIB_INPUT_MISSING: look("socialSecurityTaxWithheld"),
  FTC_EXCEEDS_TAX: look("israeliTax"),
  INPUT_INVALID: look("wages"),
  EXCLUSION_ABOVE_FEIE_MAXIMUM: look("housingExpenses"),
  NIIT_NOT_COMPUTED: stop("otherIncome"),
  NIIT_NOT_COMPUTED_SPOUSE: stop("spouseOtherIncome"),
  NIIT_SPOUSE_STATUS_UNCLEAR: stop("sp_citizenship"),
  NIIT_APPLIES: look(null),
  NIIT_SPOUSE_ASSUMED_US: stop(null),
  AMT_APPLIES: look(null),
  AMT_OPTIONS_NOT_ASKED: beside(null),
  AMT_FORM_1116_NOT_IN_PDF: stop(null),
  AMT_NOT_COMPUTED: stop("otherIncome"),
  AMT_NOT_COMPUTED_SPOUSE: stop("spouseOtherIncome"),
  AMT_NOT_COMPUTED_SEPARATE: stop(null),
  AMT_NOT_COMPUTED_CARRYOVER: stop(null),
  AMT_NOT_COMPUTED_CREDIT: stop(null),
  SPOUSE_RESIDENCY_UNCLEAR: look("sp_citizenship"),
  HOUSING_SHARED_NOT_SPLIT: look("housingClaimant"),
  NO_FOREIGN_TAX_HOME: look("taxHomeForeign"),
  NO_TEST_MET: look("test"),
  PPT_UNDER_330: look("periodChoice"),
  BFR_NOT_AVAILABLE: look("test"),
  PPT_PERIOD_INVALID: look("periodStart"),
  TAX_TABLE_2026_INFERRED: estimated(null),
  HOUSING_CITY_LIMIT_ESTIMATED: estimated("housingLocation"),
  JOINT_FORM_1116_ESTIMATED: estimated("israeliTax"),
  MEALS_LODGING_NOT_COMPUTED: hidden(["25"]),
  FEI_WORKSHEET_2025_TEXT: hidden(),
  CREDIT_LIMIT_WORKSHEET_2025_TEXT: hidden(),
  ACTC_NOT_ALLOWED_WITH_FORM_2555: hidden(),
  FOREIGN_ACCOUNT_NOT_ANSWERED: hidden(),
  SENIOR_DEDUCTION_SPOUSE_SSN: hidden(),
  SCHEDULE_8812_LINE_21_2025_WORKSHEET: hidden(),
  FORM_8959_2025_EDITION: hidden(),
  PPT_PERIOD_CHOSEN: hidden(),
  PARTIAL_YEAR_WORKDAYS: hidden(),
  US_WAGES_NOT_EXCLUDABLE: hidden(),
  HOUSING_BELOW_BASE: hidden(),
  FORM_1116_2025_EDITION: hidden()
};

// Things to do by hand on the paper forms. form: the item shows only when that form is in the file.
export const BLANK = [
  { key: "forms.blank.1" }, { key: "forms.blank.2" },
  { form: "f2555", key: "forms.blank.3" }, { form: "f2555-spouse", key: "forms.blank.4" },
  { form: "f1116", key: "forms.blank.5" }, { form: "f1040sb", key: "forms.blank.6" },
  { key: "forms.blank.7" }
];

export const BOXES = ["stop", "total", "look", "estimated", "fbar", "blank"];

// option: the chosen way from optimize(). fbar: fbarSummary(). f8938: form8938Check(). formIds: the forms in
// the file. Returns [{ id, level, box, key, params, who, fix }]; params amounts are numbers (the screen formats
// them), who is "you", "spouse" or null, fix is a visible question id or null. Nothing is stored.
export function listFindings({ option, answers, graph, fbar, f8938, formIds = [] }) {
  const out = [];
  const question = (id) => graph.questions.find((q) => q.id === id);
  const fixFor = (id, who) => {
    if (!id) return null;
    const q = (who === "spouse" && question("sp_" + id)) || question(id);
    return q && isVisible(q, answers) ? q.id : null;
  };
  const add = (id, box, level, key, fix, who = null, params = {}) => {
    if (!out.some((f) => f.id === id && f.who === who)) out.push({ id, box, level, key, params, who, fix: fixFor(fix, who) });
  };
  const two = !!(option && option.spouseForm2555);
  const sources = option ? [[option.result, null], [option.form2555, two ? "you" : null], [option.spouseForm2555, "spouse"]] : [];
  for (const [source, who] of sources) {
    for (const f of (source && source.flags) || []) {
      const row = ROWS[f.code];
      if (!row) add(f.code, "look", "look", "flag." + f.code, null, who);   // never drop a warning
      else if (row.box) add(f.code, row.box, row.level, "flag." + f.code, row.fix, who);
    }
  }
  const stateNote = question("stateNote");
  if (option && stateNote && isVisible(stateNote, answers)) add("STATE_NOTE", "look", "look", "q.stateNote.body", "lastState");
  if (fbar && fbar.required) add("FBAR", "fbar", "look", "result.fbarText", "accounts", null, { amount: fbar.total });
  if (f8938 && f8938.verdict === "check") add("FORM_8938", "look", "look", "forms.f8938.need", "accounts", null, { yearEnd: f8938.yearEnd, anyTime: f8938.anyTime });
  if (option) for (const b of BLANK) if (!b.form || formIds.includes(b.form)) add(b.key, "blank", "note", b.key, null);
  return out.sort((a, b) => BOXES.indexOf(a.box) - BOXES.indexOf(b.box));
}
