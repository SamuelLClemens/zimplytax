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
  if (map.fixed && map.fixed[key] !== undefined) return Number(v.toFixed(map.fixed[key]));
  return v;
}

async function check(id, option, input) {
  const items = selectForms(option, input);
  const res = await buildPdfs({ option, input, fbarRequired: input.hasForeignAccount === true, loadBytes, maps });
  let compared = 0;
  for (const item of items) {
    const map = maps[item.id];
    const gaps = unmappedLines(map, item.values);
    if (gaps.length) out.problems.push(id + " " + item.id + ": non-zero lines without a field: " + gaps.join(","));
    const back = await readBack(res.perForm[item.id]);
    for (const [key, v] of Object.entries(item.values)) {
      if (typeof v !== "number") continue;
      if (map.text && map.text[key]) {
        for (const name of [].concat(map.text[key])) {
          const full = Object.keys(back).filter((n) => n === name || n.endsWith("." + name));
          const got = full.length === 1 ? Number(back[full[0]]) : NaN;
          compared++;
          if (got !== expectedFor(map, key, v)) out.problems.push(id + " " + item.id + " line " + key + ": engine " + v + ", pdf " + (full.length === 1 ? back[full[0]] : "missing"));
        }
      } else if (map.decimal && map.decimal[key]) {
        const [a, b] = map.decimal[key].map((name) => Object.keys(back).find((n) => n.endsWith("." + name)));
        const got = Number(back[a] + "." + back[b]);
        compared++;
        if (got !== Number(v.toFixed(3))) out.problems.push(id + " " + item.id + " line " + key + ": engine " + v + ", pdf " + got);
      }
    }
  }
  const { PDFDocument } = await import("./js/vendor/pdf-lib-1.17.1/pdf-lib.esm.min.js");
  const pages = (await PDFDocument.load(res.combined)).getPageCount();
  out.cases.push({ id, forms: res.forms.map((f) => f.id).join(" "), compared, pages, bytes: res.combined.length });
}

for (const name of list.files) {
  const fx = await get("golden/" + name);
  const input = { ...fx.input };
  const result = computeReturn(input, figures);
  await check(fx.id, { result, form1116: null, form2555: null }, input);
}
for (const c of fixture.cases) {
  const r = optimize(c.input, figures);
  for (const o of r.options.filter((x) => x.available)) await check(c.id + "/" + o.id, o, c.input.ret);
}
window.__result = JSON.stringify(out);
