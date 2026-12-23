// On-device reading of a W-2 picture. The reader (Tesseract.js, self-hosted) is loaded only when a
// picture has been chosen. Nothing is sent anywhere: every file below is served by this site.
import { t } from "./i18n.js";

const BASE = "js/vendor/tesseract-7.0.0/";
const MAX_SIDE = 2400, MIN_SIDE = 1600;
// A reader file that does not arrive gives no error, only silence. After this long with no news, say so.
const STALL_MS = 90000;

const loadError = () => Object.assign(new Error(t("w2.readerLoad")), { readerLoad: true });

// Waits for the reader to start. make(alive, failed) returns the promise; alive() restarts the clock.
function withWatch(make) {
  return new Promise((resolve, reject) => {
    let timer = 0, over = false;
    const end = (done, value) => { if (over) return; over = true; clearTimeout(timer); done(value); };
    const failed = () => end(reject, loadError());
    const alive = () => { if (over) return; clearTimeout(timer); timer = setTimeout(failed, STALL_MS); };
    alive();
    make(alive, failed).then((w) => { if (over) w.terminate(); else end(resolve, w); }, failed);
  });
}

let loading = null;
function loadReader() {
  if (window.Tesseract) return Promise.resolve();
  if (!loading) {
    loading = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = BASE + "tesseract.min.js";
      s.onload = () => resolve();
      s.onerror = () => { loading = null; reject(loadError()); };
      document.head.append(s);
    });
  }
  return loading;
}

// Draws the picture upright onto a canvas of a sensible size.
async function toCanvas(file) {
  const bmp = await createImageBitmap(file, { imageOrientation: "from-image" });
  const long = Math.max(bmp.width, bmp.height);
  const scale = long > MAX_SIDE ? MAX_SIDE / long : long < MIN_SIDE ? MIN_SIDE / long : 1;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  bmp.close();
  return canvas;
}

function flattenWords(blocks) {
  const words = [];
  for (const b of blocks || []) for (const p of b.paragraphs || []) for (const l of p.lines || []) for (const w of l.words || []) {
    words.push({ text: w.text, x0: w.bbox.x0, y0: w.bbox.y0, x1: w.bbox.x1, y1: w.bbox.y1 });
  }
  return words;
}

// Returns { words, canvas, cancel }. onStatus gets { text, progress 0..1 }. Rejects with a plain Error.
export function readPicture(file, onStatus) {
  let worker = null, cancelled = false;
  const cancel = () => { cancelled = true; if (worker) worker.terminate(); };
  const done = (async () => {
    onStatus({ text: t("w2.getting"), progress: 0 });
    const canvas = await toCanvas(file);
    onStatus({ text: t("w2.loadingReader"), progress: 0 });
    await loadReader();
    const abs = (p) => new URL(BASE + p, document.baseURI).href.replace(/\/$/, "");
    worker = await withWatch((alive, failed) => window.Tesseract.createWorker("eng", 1, {
      workerPath: abs("worker.min.js"), corePath: abs("core"), langPath: abs("lang"),
      gzip: true, workerBlobURL: false, cacheMethod: "none", errorHandler: failed,
      logger: (m) => { alive(); if (!cancelled) onStatus({ text: m.status === "recognizing text" ? t("w2.reading") : t("w2.loadingShort"), progress: m.progress || 0 }); },
    }));
    if (cancelled) throw new Error("cancelled");
    await worker.setParameters({ tessedit_pageseg_mode: "11" });   // sparse text: a form is boxes of short labels, not paragraphs
    const blob = await new Promise((res) => canvas.toBlob(res, "image/png"));
    const { data } = await worker.recognize(blob, {}, { blocks: true });
    await worker.terminate();
    worker = null;
    return { words: flattenWords(data.blocks), canvas };
  })();
  return { done, cancel };
}

// A small picture of the part of the page around one number, as a data: URL, so the person can compare.
export function cropAround(canvas, bbox) {
  const padX = Math.max(40, (bbox.x1 - bbox.x0) * 0.5), padY = Math.max(30, (bbox.y1 - bbox.y0) * 0.8);
  const x = Math.max(0, bbox.x0 - padX), y = Math.max(0, bbox.y0 - padY);
  const w = Math.min(canvas.width - x, bbox.x1 - bbox.x0 + padX * 2), hgt = Math.min(canvas.height - y, bbox.y1 - bbox.y0 + padY * 2);
  const c = document.createElement("canvas");
  c.width = Math.round(w); c.height = Math.round(hgt);
  c.getContext("2d").drawImage(canvas, x, y, w, hgt, 0, 0, c.width, c.height);
  return c.toDataURL("image/png");
}
