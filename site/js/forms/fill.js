// Fills the official IRS PDFs on this device with pdf-lib (self-hosted, loaded only when used)
// and joins them into one PDF. Nothing is sent anywhere.
import { selectForms } from "./select.js";

const PDFLIB = "../vendor/pdf-lib-1.17.1/pdf-lib.esm.min.js";
const ORDER = ["f1040", "f1040s1", "f1040s1a", "f1040s2", "f1040s3", "f1040sb", "f1116", "f6251", "f2555", "f1040s8", "f8959", "f8960"];
const FONT_SIZE = 9;
const SMALL_FONT = 7;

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

function setText(form, name, text, size = FONT_SIZE) {
  const f = form.getTextField(name);
  f.setText(text);
  f.setFontSize(size);
}

// Country names for line 7b: unique, joined by commas, first line up to 40 characters, the rest on the second line.
export function splitCountries(list) {
  const names = [...new Set(list.map((c) => String(c || "").trim()).filter(Boolean))];
  let a = "";
  let i = 0;
  while (i < names.length && (a ? a + ", " + names[i] : names[i]).length <= 40) { a = a ? a + ", " + names[i] : names[i]; i++; }
  if (!a && names.length) { a = names[0].slice(0, 40); i = 1; }
  return [a, names.slice(i).join(", ")];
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
  // Words and dates (Form 2555 Parts I to III): only keys the map names; a key with no field is a bug.
  for (const [key, text] of Object.entries(item.texts || {})) {
    const name = map.strings && map.strings[key];
    if (!name) throw new Error("no text field named " + key + " in the map of " + item.id);
    setText(form, find(name), text, (map.smallStrings || []).includes(key) ? SMALL_FONT : FONT_SIZE);
    written.push({ line: key, field: name, text });
  }
  const check = (name, on) => { if (on) { form.getCheckBox(find(name)).check(); written.push({ line: name, field: name, text: "checked" }); } };
  for (const key of item.boxes || []) {
    if (!map.boxes || !map.boxes[key]) throw new Error("no check box named " + key + " in the map of " + item.id);
    check(map.boxes[key], true);
  }
  if (item.id === "f1040") {
    check(map.status[input.filingStatus], true);
    for (const [flag, name] of Object.entries(map.flags)) check(name, input[flag] === true && (flag === "spouseItemizes" ? input.filingStatus === "mfs" : !(flag.startsWith("spouse") && input.filingStatus !== "mfj")));
  }
  if (item.id === "f1040sb" && item.partIII) {
    const p = map.partIII;
    check(item.partIII.foreign ? p.foreignAccountYes : p.foreignAccountNo, true);
    // The FBAR question is only asked when the answer above is Yes.
    if (item.partIII.foreign && item.partIII.fbar !== undefined) check(item.partIII.fbar ? p.fbarYes : p.fbarNo, true);
    // Line 7b: the countries, only when the FBAR is required (the line says "if you are required to file").
    if (item.partIII.foreign && item.partIII.fbar === true && item.partIII.countries && item.partIII.countries.length) {
      const [a, b] = splitCountries(item.partIII.countries);
      put("7b", p.countryLine1, a);
      if (b) put("7b", p.countryLine2, b);
    }
    // Line 8 (foreign trust): never a silent No. Ticked only when the person answered.
    if (typeof item.partIII.trust === "boolean") check(item.partIII.trust ? p.trustYes : p.trustNo, true);
  }
  return written;
}

// The forms of a return in the order they are printed, known before any PDF is read.
export function formItems(option, input, figures) {
  return selectForms(option, input, figures).sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));
}

// What the screen lists for one of them. A second Form 2555 (the spouse's) has its own key.
export function formEntry(item, maps) {
  const map = maps[item.id];
  return { id: item.key || item.id, title: map.title, who: item.who, edition: map.edition };
}

// ctx: { option, input, fbarRequired, loadBytes(url) -> Uint8Array, maps }.
// Returns { combined, perForm: { id: bytes (fillable, for read-back) }, written, forms: [{id,title,edition}] }.
export async function buildPdfs(ctx) {
  const { PDFDocument } = await import(PDFLIB);
  const items = formItems(ctx.option, ctx.input, ctx.figures);
  const sb = items.find((i) => i.id === "f1040sb");
  if (sb && sb.partIII && ctx.fbarRequired !== undefined) sb.partIII.fbar = ctx.fbarRequired;
  if (sb && sb.partIII && ctx.countries) sb.partIII.countries = ctx.countries;
  const combined = await PDFDocument.create();
  const perForm = {};
  const written = {};
  const forms = [];
  for (const item of items) {
    const map = ctx.maps[item.id];
    const doc = await PDFDocument.load(await ctx.loadBytes(map.file));
    const entry = formEntry(item, ctx.maps);
    const key = entry.id;
    written[key] = fillOne(doc, map, item, ctx.input);
    perForm[key] = await doc.save();
    const copy = await PDFDocument.load(perForm[key]);
    copy.getForm().flatten();
    for (const page of await combined.copyPages(copy, copy.getPageIndices())) combined.addPage(page);
    forms.push(entry);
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
