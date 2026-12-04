// Reads the five W-2 boxes the interview needs out of OCR words. Pure: no DOM, storage or network.
// A word is { text, x0, y0, x1, y1 } in picture pixels. The person always confirms every box,
// so this only has to find a good first guess, never a certain one.

// answer = the interview question the box fills. phrase = the printed label, lowercase words.
export const W2_BOXES = [
  { box: "1", answer: "wages", phrase: ["wages", "tips"], name: "pay", title: "Box 1: your pay" },
  { box: "2", answer: "federalWithholding", phrase: ["federal", "income", "tax"], name: "US income tax already paid", title: "Box 2: US income tax already paid" },
  { box: "4", answer: "socialSecurityTaxWithheld", phrase: ["social", "security", "tax"], name: "Social Security tax", title: "Box 4: Social Security tax" },
  { box: "5", answer: "medicareWages", phrase: ["medicare", "wages"], name: "Medicare pay", title: "Box 5: pay counted for Medicare" },
  { box: "6", answer: "medicareTaxWithheld", phrase: ["medicare", "tax"], name: "Medicare tax", title: "Box 6: Medicare tax" },
];

const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, "");

// "$120,000.00" or "5000.00" or "1740,00" to a number; null when the word is not a money amount.
export function moneyWord(text) {
  const t = String(text).trim().replace(/^\$/, "").replace(/[.,;:]+$/, "");
  if (/^\d{1,3}(,\d{3})+\.\d{2}$/.test(t)) return Number(t.replace(/,/g, ""));
  if (/^\d+\.\d{2}$/.test(t)) return Number(t);
  if (/^\d+,\d{2}$/.test(t)) return Number(t.replace(",", "."));
  return null;
}

function findPhrase(words, phrase) {
  const keys = words.map((w) => norm(w.text));
  for (let i = 0; i + phrase.length <= words.length; i++) {
    if (phrase.every((p, k) => keys[i + k] === p)) {
      const hit = words.slice(i, i + phrase.length);
      return { x0: Math.min(...hit.map((w) => w.x0)), y0: Math.min(...hit.map((w) => w.y0)),
        x1: Math.max(...hit.map((w) => w.x1)), y1: Math.max(...hit.map((w) => w.y1)) };
    }
  }
  return null;
}

// Returns { [answerId]: { value, bbox } | null } for the five boxes. null means "not found, ask the person".
export function parseW2(words) {
  const labels = W2_BOXES.map((b) => ({ b, label: findPhrase(words, b.phrase) }));
  const cands = words.map((w) => ({ w, value: moneyWord(w.text) })).filter((c) => c.value !== null);
  const scored = [];
  for (const { b, label } of labels) {
    if (!label) continue;
    const lh = Math.max(1, label.y1 - label.y0);
    for (const c of cands) {
      const cx = (c.w.x0 + c.w.x1) / 2, cy = (c.w.y0 + c.w.y1) / 2;
      const dy = cy - label.y1, dx = cx - label.x0;
      if (dy < -lh * 0.5 || dy > lh * 8 || dx < -lh * 2) continue;
      scored.push({ answer: b.answer, c, cost: dy + 0.3 * Math.abs(dx) });
    }
  }
  scored.sort((a, b) => a.cost - b.cost);
  const out = {}, usedWords = new Set();
  for (const b of W2_BOXES) out[b.answer] = null;
  for (const s of scored) {   // each box and each number is used once, best match first
    if (out[s.answer] || usedWords.has(s.c.w)) continue;
    out[s.answer] = { value: s.c.value, bbox: { x0: s.c.w.x0, y0: s.c.w.y0, x1: s.c.w.x1, y1: s.c.w.y1 } };
    usedWords.add(s.c.w);
  }
  return out;
}

// Adds the confirmed W-2s box by box. Each item is { wages, federalWithholding, ... } in dollars.
export function sumW2s(list) {
  const total = {};
  for (const b of W2_BOXES) total[b.answer] = Math.round(list.reduce((s, w) => s + (w[b.answer] || 0), 0) * 100) / 100;
  return total;
}
