// Fills the official IRS PDFs on this device with pdf-lib (self-hosted, loaded only when used)
// and joins them into one PDF. Nothing is sent anywhere.
import { selectForms } from "./select.js";

const PDFLIB = "../vendor/pdf-lib-1.17.1/pdf-lib.esm.min.js";
const ORDER = ["f1040", "f1040s1", "f1040s3", "f1040sb", "f1116", "f2555", "f1040s8"];
const FONT_SIZE = 9;

export function money(v) {
  return String(v);
}

function formatValue(map, key, v) {
  if (map.fixed && map.fixed[key] !== undefined) return v.toFixed(map.fixed[key]);
  return Number.isInteger(v) ? money(v) : String(v);
}

function resolver(form) {
  const names = form.getFields().map((f) => f.getName());
  return (key) => {
    const hits = names.filter((n) => n === key || n.endsWith("." + key));
    if (hits.length !== 1) throw new Error("field " + key + ": " + hits.length + " matches");
    return hits[0];
  };
}

function setText(form, name, text) {
  const f = form.getTextField(name);
  f.setText(text);
  f.setFontSize(FONT_SIZE);
}

// Fills one template. Returns the list of what was written: [{ line, field, text }].
export function fillOne(pdfDoc, map, item, input) {
  const form = pdfDoc.getForm();
  const find = resolver(form);
  const written = [];
  const put = (line, name, text) => { setText(form, find(name), text); written.push({ line, field: name, text }); };
  for (const [key, raw] of Object.entries(item.values)) {
    if (typeof raw !== "number") continue;
    if ((item.blank || []).includes(key)) continue;                       // flagged "not computed": leave blank
    const v = map.printAbs && map.printAbs.includes(key) ? Math.abs(raw) : raw;   // the form prints the parentheses
    if (map.text && map.text[key]) {
      for (const name of [].concat(map.text[key])) put(key, name, formatValue(map, key, v));
    } else if (map.decimal && map.decimal[key]) {
      const [whole, frac] = map.decimal[key];
      const [w, f = "0"] = v.toFixed(3).split(".");
      put(key, whole, w);
      put(key, frac, f);
    }
  }
  const check = (name, on) => { if (on) { form.getCheckBox(find(name)).check(); written.push({ line: name, field: name, text: "checked" }); } };
  if (item.id === "f1040") {
    check(map.status[input.filingStatus], true);
    for (const [flag, name] of Object.entries(map.flags)) check(name, input[flag] === true && !(flag.startsWith("spouse") && input.filingStatus !== "mfj"));
  }
  if (item.id === "f1040sb" && item.partIII) {
    const p = map.partIII;
    check(item.partIII.foreign ? p.foreignAccountYes : p.foreignAccountNo, true);
    // The FBAR question is only asked when the answer above is Yes.
    if (item.partIII.foreign && item.partIII.fbar !== undefined) check(item.partIII.fbar ? p.fbarYes : p.fbarNo, true);
  }
  return written;
}

// ctx: { option, input, fbarRequired, loadBytes(url) -> Uint8Array, maps }.
// Returns { combined, perForm: { id: bytes (fillable, for read-back) }, written, forms: [{id,title,edition}] }.
export async function buildPdfs(ctx) {
  const { PDFDocument } = await import(PDFLIB);
  const items = selectForms(ctx.option, ctx.input)
    .sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));
  const sb = items.find((i) => i.id === "f1040sb");
  if (sb && sb.partIII && ctx.fbarRequired !== undefined) sb.partIII.fbar = ctx.fbarRequired;
  const combined = await PDFDocument.create();
  const perForm = {};
  const written = {};
  const forms = [];
  for (const item of items) {
    const map = ctx.maps[item.id];
    const doc = await PDFDocument.load(await ctx.loadBytes(map.file));
    written[item.id] = fillOne(doc, map, item, ctx.input);
    perForm[item.id] = await doc.save();
    const copy = await PDFDocument.load(perForm[item.id]);
    copy.getForm().flatten();
    for (const page of await combined.copyPages(copy, copy.getPageIndices())) combined.addPage(page);
    forms.push({ id: item.id, title: map.title, edition: map.edition });
  }
  if (ctx.stamp) {
    const { StandardFonts, rgb } = await import(PDFLIB);
    const font = await combined.embedFont(StandardFonts.Helvetica);
    for (const page of combined.getPages()) {
      page.drawText(ctx.stamp, { x: 36, y: page.getHeight() - 14, size: 8, font, color: rgb(0.35, 0.35, 0.35) });
    }
  }
  return { combined: await combined.save(), perForm, written, forms };
}

// Reads every text field value back out of a filled PDF: { fullName: text }.
export async function readBack(bytes) {
  const { PDFDocument, PDFTextField } = await import(PDFLIB);
  const doc = await PDFDocument.load(bytes);
  const out = {};
  for (const f of doc.getForm().getFields()) if (f instanceof PDFTextField) out[f.getName()] = f.getText() || "";
  return out;
}
