import { part23Texts } from "./f2555-text.js";
import { ROWS } from "../lib/findings.js";

// Which forms a return needs, and the line values to print on each. Pure: no PDF code here.
// option = one entry of optimize().options (the chosen method); input = the return input.

export function line(v) {
  return v === undefined || v === null ? 0 : v;
}

// Returns [{ id, values: {line: number} , flags? }] in IRS attachment order (1040 first).
export function selectForms(option, input, figures) {
  const r = option.result;
  const v1040 = { ...r.lines };
  if (v1040["25c"] === 0) delete v1040["25c"];   // 25c is blank unless Form 8959 withholding fills it
  const out = [{ id: "f1040", values: v1040, blank: blankLines(r.flags) }];
  if (r.schedule1 && (r.schedule1["8d"] !== 0 || r.lines["8"] !== 0)) out.push({ id: "f1040s1", values: r.schedule1 });
  if (r.schedule1A) out.push({ id: "f1040s1a", values: flatValues(r.schedule1A, ["1", "2b", "2e", "3", "37", "38", "39", "40", "41", "42a", "42b", "43", "44"]) });
  if (r.lines["23"] > 0 || r.lines["17"] > 0) out.push({ id: "f1040s2", values: schedule2(r) });
  // Form 6251 is attached only when line 7 is more than line 10 (Instructions for Form 6251, Who Must File).
  if (r.form6251 && r.form6251["7"] > r.form6251["10"]) out.push({ id: "f6251", values: flatValues(r.form6251, ["1a", "1b", "2a", "4", "5", "6", "7", "8", "9", "10", "11"]) });
  if (r.form8959) out.push({ id: "f8959", values: flatValues(r.form8959, ["1", "4", "5", "6", "7", "18", "19", "20", "21", "22", "24"]) });
  if (r.form8960) out.push({ id: "f8960", values: flatValues(r.form8960, ["1", "8", "12", "13", "14", "15", "16", "17"]) });
  if (r.lines["20"] > 0) out.push({ id: "f1040s3", values: { 1: r.lines["20"], 8: r.lines["20"] } });
  if (r.scheduleB && r.scheduleB.required) {
    out.push({ id: "f1040sb", values: r.scheduleB.partIRequired ? { 2: r.scheduleB["4"], 4: r.scheduleB["4"] } : {},
      // Part III is answered only when the person answered the foreign account question (never a silent "No").
      partIII: r.scheduleB.partIIIRequired && typeof input.hasForeignAccount === "boolean" ? { foreign: input.hasForeignAccount, trust: typeof input.foreignTrust === "boolean" ? input.foreignTrust : undefined } : null });
  }
  // Form 1116 is kept when it credits tax or carries unused foreign tax forward. When the credit is 0 and
  // line 14 (taxes available for credit) is 0 as well, all the foreign tax belongs to excluded income and
  // the form says nothing: it is left out.
  if (option.form1116 && (option.form1116.credit > 0 || option.form1116.lines["14"] > 0)) out.push({ id: "f1116", values: option.form1116.lines, boxes: ["generalCategory"] });
  if (option.form2555 && option.form2555.lines) out.push({ id: "f2555", values: option.form2555.lines, blank: blankLines(option.form2555.flags), texts: part23Texts(input && input.form2555Info) });
  // A joint return where your spouse also excludes pay: a second Form 2555, the spouse's own (each spouse files an own form).
  if (option.spouseForm2555 && option.spouseForm2555.lines) out.push({ id: "f2555", key: "f2555-spouse", who: "spouse", values: option.spouseForm2555.lines, blank: blankLines(option.spouseForm2555.flags), texts: part23Texts(input && input.spouseForm2555Info) });
  if (r.schedule8812) out.push(schedule8812Item(r.schedule8812, figures));
  return out;
}

// Schedule 2: the alternative minimum tax is line 2 (line 3 is Form 1040 line 17). The Net Investment Income Tax is line 6 (part of line 15), Additional Medicare Tax is line 17b.
// Line 21 adds both and is Form 1040 line 23. The lines of a tax that is not due stay empty.
function schedule2(r) {
  const niit = r.form8960 ? r.form8960["17"] : 0;
  const medicare = r.form8959 ? r.form8959["18"] : 0;
  const v = {};
  const amt = r.lines["17"];
  if (amt > 0) Object.assign(v, { 2: amt, 3: amt });
  if (niit > 0) Object.assign(v, { 6: niit, 15: niit });
  if (medicare > 0) Object.assign(v, { "17b": medicare, "17d": medicare, "20": medicare });
  if (r.lines["23"] > 0) v["21"] = r.lines["23"];
  return v;
}

// Only the lines the form prints, in the order given (a line the engine never reached is absent).
function flatValues(src, keys) {
  const v = {};
  for (const k of keys) if (typeof src[k] === "number") v[k] = src[k];
  return v;
}

// Schedule 8812: the values, the Yes/No boxes the numbers answer, and line 19 left blank on a No
// (the form says "No. Leave line 19 blank"). A box is ticked only when the engine reached that question.
export function schedule8812Item(s, figures) {
  const boxes = [];
  const blank = [];
  if (typeof s["8"] === "number" && typeof s["11"] === "number") boxes.push(s["8"] > s["11"] ? "line12Yes" : "line12No");
  const a = s.partIIA;
  if (a && typeof a["18a"] === "number") {
    boxes.push(a["19"] > 0 ? "line19Yes" : "line19No");
    if (!(a["19"] > 0)) blank.push("19");
  }
  const threshold = figures && figures.additionalChildTaxCredit && figures.additionalChildTaxCredit.partIIBThreshold && figures.additionalChildTaxCredit.partIIBThreshold.value;
  if (a && typeof a["20"] === "number" && typeof a["16b"] === "number" && typeof threshold === "number") boxes.push(a["16b"] >= threshold ? "line16bYes" : "line16bNo");
  return { id: "f1040s8", values: flat8812(s), boxes, blank };
}

// Lines the engine says it did not work out stay blank on the form instead of printing a made-up 0.
export function blankLines(flags) {
  const out = [];
  for (const f of flags || []) for (const k of (ROWS[f.code] && ROWS[f.code].blank) || []) if (!out.includes(k)) out.push(k);
  return out;
}

function flat8812(s) {
  const v = {};
  for (const [k, val] of Object.entries(s)) if (typeof val !== "object" || val === null) v[k] = val;
  for (const part of [s.partIIA, s.partIIB]) if (part) Object.assign(v, part);
  return v;
}

// Lines in `values` that have no field in the map (a gap to close before filing). A line that is 0 counts as
// a gap too, unless the map lists it in `blankWhenZero` (a line the form leaves empty at zero, on purpose).
export function unmappedLines(map, values) {
  const mapped = new Set([...Object.keys(map.text || {}), ...Object.keys(map.decimal || {})]);
  const okZero = new Set(map.blankWhenZero || []);
  return Object.keys(values).filter((k) => typeof values[k] === "number" && !mapped.has(k) && !(values[k] === 0 && okZero.has(k)));
}
