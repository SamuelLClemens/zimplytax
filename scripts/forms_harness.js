// Runs inside headless Chrome (scripts/verify_forms.py copies it next to the site). For every golden
// return and every fixture case: fill the PDFs, read each field back out of the saved file and compare
// it with the engine's number. Result goes to window.__result as JSON.
import { computeReturn } from "./js/tax/federal.js";
import { optimize } from "./js/tax/optimize.js";
import { buildPdfs, readBack } from "./js/forms/fill.js";
import { selectForms, unmappedLines } from "./js/forms/select.js";

const get = async (u) => (await fetch(u)).json();
const loadBytes = async (u) => new Uint8Array(await (await fetch(u)).arrayBuffer());
const figures = await get("data/tax-2026.json");
const maps = await get("data/form-maps.json");
const list = await get("golden/index.json");
const fixture = await get("fixtures/forms-cases.json");
const out = { cases: [], problems: [] };

function expectedFor(map, key, v) {
  if (map.printAbs && map.printAbs.includes(key)) v = Math.abs(v);
  if (map.fixed && map.fixed[key] !== undefined) return Number(v.toFixed(map.fixed[key]));
  return v;
}
// An empty field is NOT zero: Number("") is 0, which would hide an unwritten field.
const num = (s) => (s === undefined || s === "" ? NaN : Number(s));

// Returns the 1-based numbers of the pages whose decoded content streams hold the old practice stamp
// (as plain text or as the hex string pdf-lib writes for a standard font). Owner decision 2026-12-08.
const hex = (t) => [...t].map((c) => c.charCodeAt(0).toString(16).padStart(2, "0")).join("");
async function stampedPages(bytes) {
  const lib = await import("./js/vendor/pdf-lib-1.17.1/pdf-lib.esm.min.js");
  const doc = await lib.PDFDocument.load(bytes);
  const hits = [];
  doc.getPages().forEach((page, i) => {
    const c = page.node.Contents();
    const streams = c instanceof lib.PDFArray ? c.asArray().map((r) => doc.context.lookup(r)) : [c];
    let text = "";
    for (const st of streams) {
      if (!st) continue;
      const raw = st.contents ? lib.decodePDFRawStream(st).decode() : st.getContents();
      text += Array.from(raw, (b) => String.fromCharCode(b)).join("");
    }
    if (/practice copy|not for filing/i.test(text) || text.toLowerCase().includes(hex("practice copy"))) hits.push(i + 1);
  });
  return hits;
}
// Positive control: the detector must see a stamp drawn the old way, or "no stamp found" proves nothing.
{
  const lib = await import("./js/vendor/pdf-lib-1.17.1/pdf-lib.esm.min.js");
  const d = await lib.PDFDocument.create();
  const pg = d.addPage();
  pg.drawText("ZimplyTax practice copy, not for filing yet", { x: 36, y: 700, size: 8, font: await d.embedFont(lib.StandardFonts.Helvetica) });
  if ((await stampedPages(await d.save())).length !== 1) out.problems.push("stamp detector control failed: it cannot see a drawn stamp");
}

async function check(id, option, input) {
  const items = selectForms(option, input, figures);
  const res = await buildPdfs({ option, input, figures, fbarRequired: input.hasForeignAccount === true, countries: ["Israel", "Cyprus"], loadBytes, maps });
  let compared = 0;
  for (const item of items) {
    const map = maps[item.id];
    const gaps = unmappedLines(map, item.values);
    if (gaps.length) out.problems.push(id + " " + item.id + ": non-zero lines without a field: " + gaps.join(","));
    const back = await readBack(res.perForm[item.key || item.id]);
    for (const [key, v] of Object.entries(item.values)) {
      if (typeof v !== "number") continue;
      if ((item.blank || []).includes(key)) {
        // flagged "not computed": every field of the line must be empty
        for (const name of [].concat((map.text || {})[key] || [])) {
          const full = Object.keys(back).filter((n) => n === name || n.endsWith("." + name));
          compared++;
          if (full.length !== 1 || back[full[0]] !== "") out.problems.push(id + " " + item.id + " line " + key + ": should be blank, pdf has '" + back[full[0]] + "'");
        }
        continue;
      }
      if (map.text && map.text[key]) {
        for (const name of [].concat(map.text[key])) {
          const full = Object.keys(back).filter((n) => n === name || n.endsWith("." + name));
          const got = full.length === 1 ? num(back[full[0]]) : NaN;
          compared++;
          if (got !== expectedFor(map, key, v)) out.problems.push(id + " " + item.id + " line " + key + ": engine " + v + ", pdf " + (full.length === 1 ? back[full[0]] : "missing"));
        }
      } else if (map.decimal && map.decimal[key]) {
        const [a, b] = map.decimal[key].map((name) => Object.keys(back).find((n) => n.endsWith("." + name)));
        const got = back[a] === "" || back[b] === "" ? NaN : Number(back[a] + "." + back[b]);
        compared++;
        if (got !== Number(v.toFixed(3))) out.problems.push(id + " " + item.id + " line " + key + ": engine " + v + ", pdf " + got);
      }
    }
  }
  const { PDFDocument, PDFCheckBox } = await import("./js/vendor/pdf-lib-1.17.1/pdf-lib.esm.min.js");
  // Check boxes, read back from the saved files: filing status and Schedule B Part III.
  const checked = async (fid) => {
    const d = await PDFDocument.load(res.perForm[fid]);
    return d.getForm().getFields().filter((f) => f instanceof PDFCheckBox && f.isChecked()).map((f) => f.getName());
  };
  const has = (names, leaf) => names.some((n) => n === leaf || n.endsWith("." + leaf));
  if (items.some((i) => i.id === "f1040")) {
    const on = await checked("f1040");
    const want = maps.f1040.status[input.filingStatus];
    if (!has(on, want)) out.problems.push(id + " f1040: filing status box not checked (" + input.filingStatus + ")");
    for (const [s, leaf] of Object.entries(maps.f1040.status)) if (s !== input.filingStatus && has(on, leaf)) out.problems.push(id + " f1040: wrong filing status box checked (" + s + ")");
    compared += 1;
    // Line 12b (spouse itemizes) is ticked only on a separate return where the input says so.
    const want12b = input.filingStatus === "mfs" && input.spouseItemizes === true;
    if (has(on, maps.f1040.flags.spouseItemizes) !== want12b) out.problems.push(id + " f1040: 12b box " + (want12b ? "not checked" : "checked by mistake"));
    compared += 1;
  }
  const sb = items.find((i) => i.id === "f1040sb");
  if (sb) {
    const on = await checked("f1040sb");
    const p = maps.f1040sb.partIII;
    const wantYes = sb.partIII && sb.partIII.foreign === true, wantNo = sb.partIII && sb.partIII.foreign === false;
    if (has(on, p.foreignAccountYes) !== !!wantYes) out.problems.push(id + " f1040sb: 7a Yes box " + (wantYes ? "not checked" : "checked by mistake"));
    if (has(on, p.foreignAccountNo) !== !!wantNo) out.problems.push(id + " f1040sb: 7a No box " + (wantNo ? "not checked" : "checked by mistake"));
    if (!wantYes && (has(on, p.fbarYes) || has(on, p.fbarNo))) out.problems.push(id + " f1040sb: FBAR box checked although 7a is not Yes");
    compared += 3;
    // Line 8 (foreign trust): ticked only when the input answers it. Line 7b: countries only when 7a Yes and FBAR required.
    const wantTY = sb.partIII && sb.partIII.trust === true, wantTN = sb.partIII && sb.partIII.trust === false;
    if (has(on, p.trustYes) !== !!wantTY) out.problems.push(id + " f1040sb: 8 Yes box " + (wantTY ? "not checked" : "checked by mistake"));
    if (has(on, p.trustNo) !== !!wantTN) out.problems.push(id + " f1040sb: 8 No box " + (wantTN ? "not checked" : "checked by mistake"));
    const w7b = res.written.f1040sb.filter((w) => w.line === "7b").map((w) => w.text);
    const want7b = wantYes && input.hasForeignAccount === true;
    if (want7b && w7b[0] !== "Israel, Cyprus") out.problems.push(id + " f1040sb: 7b should read Israel, Cyprus, got " + JSON.stringify(w7b));
    if (!want7b && w7b.length) out.problems.push(id + " f1040sb: 7b filled although 7a is not Yes");
    const back7b = await readBack(res.perForm.f1040sb);
    if (want7b && !Object.entries(back7b).some(([k, v]) => k.endsWith(p.countryLine1) && v === "Israel, Cyprus")) out.problems.push(id + " f1040sb: 7b text not in the saved PDF");
    compared += 3;
  }
  // Boxes the items ask for (Schedule 8812 Yes/No, Form 1116 category): exactly those are checked, in the saved files.
  for (const item of items) {
    if (!maps[item.id].boxes) continue;
    const on = await checked(item.id);
    for (const [key, leaf] of Object.entries(maps[item.id].boxes)) {
      const want = (item.boxes || []).includes(key);
      if (has(on, leaf) !== want) out.problems.push(id + " " + item.id + " box " + key + ": " + (want ? "not checked" : "checked by mistake"));
      compared++;
    }
    if (item.id === "f1040s8") {
      for (const q of ["line12", "line19", "line16b"]) if ((item.boxes || []).filter((b) => b.startsWith(q)).length > 1) out.problems.push(id + " f1040s8: both Yes and No asked for " + q);
    }
    if (item.id === "f1116") {
      // Part II: the tax is in column (t), column (u) of row A and the total, and the category box is the general one.
      const back = await readBack(res.perForm.f1116);
      const val = (leaf) => Object.entries(back).find(([k]) => k.endsWith("." + leaf));
      for (const leaf of ["f1_60[0]", "f1_61[0]", "f1_82[0]"]) if (!val(leaf) || Number(val(leaf)[1]) !== item.values["8"]) out.problems.push(id + " f1116: line 8 not in " + leaf);
      compared += 3;
    }
  }
  // Form 2555 words and dates (Parts I to III): every mapped text field holds exactly what the item asks for, else it is empty.
  for (const item of items) {
    if (item.id !== "f2555") continue;
    const back = await readBack(res.perForm[item.key || item.id]);
    for (const [key, leaf] of Object.entries(maps.f2555.strings)) {
      const full = Object.keys(back).filter((n) => n === leaf || n.endsWith("." + leaf));
      const want = (item.texts || {})[key] || "";
      compared++;
      if (full.length !== 1 || back[full[0]] !== want) out.problems.push(id + " f2555 text " + key + ": want '" + want + "', pdf '" + (full.length === 1 ? back[full[0]] : "missing") + "'");
    }
  }
  const pages = (await PDFDocument.load(res.combined)).getPageCount();
  // Owner decision 2026-12-08: no practice stamp on any page of the filled forms.
  const stampOps = await stampedPages(res.combined);
  if (stampOps.length) out.problems.push(id + ": stamp text on pages " + stampOps.join(","));
  out.cases.push({ id, forms: res.forms.map((f) => f.id).join(" "), compared, pages, bytes: res.combined.length });
}

for (const name of list.files) {
  const fx = await get("golden/" + name);
  const input = { ...fx.input };
  const result = computeReturn(input, figures);
  await check(fx.id, { result, form1116: null, form2555: null }, input);
}
// Variants that exercise the new boxes: a separate return whose spouse itemizes, with each trust answer.
for (const [tag, extra] of [["trust-yes", { foreignTrust: true }], ["trust-no", { foreignTrust: false }]]) {
  const fx = await get("golden/f05-mfs-feie-interest.json");
  const input = { ...fx.input, spouseItemizes: true, ...extra };
  await check(fx.id + "+" + tag, { result: computeReturn(input, figures), form1116: null, form2555: null }, input);
}
// Variants that reach the "No" answers of Schedule 8812 line 19 (low wages) and line 12 (very high wages) in the real PDFs.
for (const [tag, wages] of [["low-wages", 2000], ["high-wages", 400000]]) {
  const fx = await get("golden/f04-hoh-two-children-actc.json");
  const input = { ...fx.input, wages };
  await check(fx.id + "+" + tag, { result: computeReturn(input, figures), form1116: null, form2555: null }, input);
}
for (const c of fixture.cases) {
  const r = optimize(c.input, figures);
  for (const o of r.options.filter((x) => x.available)) await check(c.id + "/" + o.id, o, c.input.ret);
}
window.__result = JSON.stringify(out);
