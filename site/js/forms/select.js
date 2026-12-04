// Which forms a return needs, and the line values to print on each. Pure: no PDF code here.
// option = one entry of optimize().options (the chosen method); input = the return input.

export function line(v) {
  return v === undefined || v === null ? 0 : v;
}

// Returns [{ id, values: {line: number} , flags? }] in IRS attachment order (1040 first).
export function selectForms(option, input) {
  const r = option.result;
  const out = [{ id: "f1040", values: r.lines, blank: blankLines(r.flags) }];
  if (r.schedule1 && (r.schedule1["8d"] !== 0 || r.lines["8"] !== 0)) out.push({ id: "f1040s1", values: r.schedule1 });
  if (r.lines["20"] > 0) out.push({ id: "f1040s3", values: { 1: r.lines["20"], 8: r.lines["20"] } });
  if (r.scheduleB && r.scheduleB.required) {
    out.push({ id: "f1040sb", values: r.scheduleB.partIRequired ? { 2: r.scheduleB["4"], 4: r.scheduleB["4"] } : {},
      // Part III is answered only when the person answered the foreign account question (never a silent "No").
      partIII: r.scheduleB.partIIIRequired && typeof input.hasForeignAccount === "boolean" ? { foreign: input.hasForeignAccount, trust: typeof input.foreignTrust === "boolean" ? input.foreignTrust : undefined } : null });
  }
  if (option.form1116) out.push({ id: "f1116", values: option.form1116.lines });
  if (option.form2555 && option.form2555.lines) out.push({ id: "f2555", values: option.form2555.lines });
  if (r.schedule8812) out.push({ id: "f1040s8", values: flat8812(r.schedule8812) });
  return out;
}

// Lines the engine says it did not work out stay blank on the form instead of printing a made-up 0.
export function blankLines(flags) {
  const rules = BLANK_IF_FLAG;
  const out = [];
  for (const f of flags || []) for (const k of rules[f.code] || []) if (!out.includes(k)) out.push(k);
  return out;
}
const BLANK_IF_FLAG = { EIC_NOT_COMPUTED: ["27a"], SCHEDULE_1A_NOT_COMPUTED: ["13a"], ADDITIONAL_MEDICARE_TAX_NOT_COMPUTED: ["23"] };

function flat8812(s) {
  const v = {};
  for (const [k, val] of Object.entries(s)) if (typeof val !== "object" || val === null) v[k] = val;
  for (const part of [s.partIIA, s.partIIB]) if (part) Object.assign(v, part);
  return v;
}

// Lines in `values` that are not zero but have no field in the map (a gap to close before filing).
export function unmappedLines(map, values) {
  const mapped = new Set([...Object.keys(map.text || {}), ...Object.keys(map.decimal || {})]);
  return Object.keys(values).filter((k) => typeof values[k] === "number" && values[k] !== 0 && !mapped.has(k));
}
