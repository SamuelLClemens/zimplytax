// Which forms a return needs, and the line values to print on each. Pure: no PDF code here.
// option = one entry of optimize().options (the chosen method); input = the return input.

export function line(v) {
  return v === undefined || v === null ? 0 : v;
}

// Returns [{ id, values: {line: number} , flags? }] in IRS attachment order (1040 first).
export function selectForms(option, input) {
  const r = option.result;
  const out = [{ id: "f1040", values: r.lines }];
  if (r.schedule1 && (r.schedule1["8d"] !== 0 || r.lines["8"] !== 0)) out.push({ id: "f1040s1", values: r.schedule1 });
  if (r.lines["20"] > 0) out.push({ id: "f1040s3", values: { 1: r.lines["20"], 8: r.lines["20"] } });
  if (r.scheduleB && r.scheduleB.required) {
    out.push({ id: "f1040sb", values: r.scheduleB.partIRequired ? { 2: r.scheduleB["4"], 4: r.scheduleB["4"] } : {},
      partIII: r.scheduleB.partIIIRequired ? { foreign: input.hasForeignAccount === true } : null });
  }
  if (option.form1116) out.push({ id: "f1116", values: option.form1116.lines });
  if (option.form2555 && option.form2555.lines) out.push({ id: "f2555", values: option.form2555.lines });
  if (r.schedule8812) out.push({ id: "f1040s8", values: flat8812(r.schedule8812) });
  return out;
}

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
