// W-2 photo helper: pick a picture, the reader runs on this device, then the person confirms each box.
// Typing the numbers (no picture) uses the same confirm screens. Nothing leaves the device.
import { h, clear } from "../lib/dom.js";
import { loadGraph, getAnswers, setAnswer } from "../lib/answers.js";
import { markClean } from "../lib/dirty.js";
import { neighbour, parseAmount } from "../lib/interview.js";
import { W2_BOXES, parseW2, sumW2s } from "../lib/w2.js";
import { readPicture, cropAround } from "../lib/ocr.js";
import { t } from "../lib/i18n.js";

let confirmed = [];   // W-2s already confirmed in this visit, so a second W-2 is added to the first

const money = (n) => "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function w2(params) {
  if (params.query.get("new") === "1") confirmed = [];
  const root = h("section", { class: "w2" });
  const show = (...nodes) => { clear(root).append(...nodes.filter(Boolean)); const head = root.querySelector("h1"); if (head) head.focus({ preventScroll: true }); window.scrollTo(0, 0); };
  let job = null;

  function choose(note, retry) {
    const cam = h("input", { type: "file", accept: "image/*", capture: "environment", class: "file-in", id: "w2-cam", tabindex: "-1", "aria-label": t("w2.camLabel"), onchange: (e) => pick(e.target.files[0]) });
    const lib = h("input", { type: "file", accept: "image/*", class: "file-in", id: "w2-file", tabindex: "-1", "aria-label": t("w2.fileLabel"), onchange: (e) => pick(e.target.files[0]) });
    show(
      h("h1", { tabindex: "-1" }, confirmed.length ? t("w2.addTitle") : t("w2.fillTitle")),
      h("p", { class: "lead" }, t("w2.lead")),
      confirmed.length ? h("p", { class: "note" }, t("w2.saved", { n: confirmed.length })) : null,
      note ? h("p", { class: "field-error", role: "alert" }, note) : null,
      retry ? h("button", { type: "button", class: "btn small", id: "w2-retry", onclick: retry }, t("failed.retry")) : null,
      h("div", { class: "nav" },
        h("button", { type: "button", class: "btn", onclick: () => cam.click() }, t("w2.take")),
        h("button", { type: "button", class: "btn ghost", onclick: () => lib.click() }, t("w2.choose")),
        h("button", { type: "button", class: "link-btn", onclick: () => boxStep(blank(), 0) }, t("w2.type")),
        confirmed.length ? h("button", { type: "button", class: "link-btn", onclick: () => finish(null) }, t("w2.noMore"))
          : h("a", { class: "link", href: "#/interview/wages" }, t("w2.backQ"))),
      cam, lib);
  }

  const blank = () => ({ values: {}, crops: {}, canvas: null });

  function pick(file) {
    if (!file) return;
    const bar = h("progress", { max: "1", value: "0", "aria-label": t("w2.readProgress") });
    const status = h("p", { class: "lead", role: "status" }, t("w2.getting"));
    job = readPicture(file, (s) => { status.textContent = s.text; bar.value = s.progress; });
    show(h("h1", { tabindex: "-1" }, t("w2.readingTitle")), status, bar,
      h("p", { class: "note" }, t("w2.firstTime")),
      h("div", { class: "nav" }, h("button", { type: "button", class: "btn ghost", onclick: () => { job.cancel(); job = null; choose(); } }, t("w2.stop"))));
    const mine = job;
    mine.done.then(({ words, canvas }) => {
      if (job !== mine) return;
      const found = parseW2(words), cur = { values: {}, crops: {}, canvas };
      for (const b of W2_BOXES) {
        if (found[b.answer]) { cur.values[b.answer] = found[b.answer].value; cur.crops[b.answer] = cropAround(canvas, found[b.answer].bbox); }
      }
      boxStep(cur, 0);
    }).catch((err) => {
      if (job !== mine || err.message === "cancelled") return;
      choose(err.readerLoad ? `${t("w2.readerLoad")} ${t("failure.kept")} ${t("failure.load.next1")} ${t("failure.load.next2")}` : t("w2.couldNot"), () => pick(file));
    });
  }

  function boxStep(cur, i) {
    const b = W2_BOXES[i], read = cur.values[b.answer] !== undefined;
    const input = h("input", { class: "text-in", id: "answer", type: "text", inputmode: "decimal", autocomplete: "off", spellcheck: "false",
      value: read ? String(cur.values[b.answer]) : "", "aria-describedby": "answer-error" });
    const error = h("p", { class: "field-error", id: "answer-error", role: "alert" });
    const form = h("form", { class: "question", novalidate: true, onsubmit: (e) => {
      e.preventDefault();
      const n = parseAmount(input.value);
      if (n === null) { error.textContent = t("w2.badNumber"); input.setAttribute("aria-invalid", "true"); input.focus(); return; }
      cur.values[b.answer] = n;
      if (i + 1 < W2_BOXES.length) boxStep(cur, i + 1); else summary(cur);
    } },
      h("label", { class: "field", for: "answer" }, t("w2.whatShows", { box: b.box }), input), error,
      h("div", { class: "nav" }, h("button", { type: "submit", class: "btn" }, read ? t("w2.yes") : t("w2.next")),
        i > 0 ? h("button", { type: "button", class: "link-btn", onclick: () => boxStep(cur, i - 1) }, t("w2.back"))
          : h("button", { type: "button", class: "link-btn", onclick: () => choose() }, t("w2.back"))));
    show(
      h("div", { class: "progress-row" }, h("progress", { max: String(W2_BOXES.length), value: String(i + 1), "aria-label": t("w2.progress") }), h("span", {}, t("w2.boxOf", { i: i + 1, n: W2_BOXES.length }))),
      h("h1", { tabindex: "-1" }, t(b.titleKey)),
      cur.crops[b.answer] ? h("img", { class: "w2-crop", src: cur.crops[b.answer], alt: t("w2.cropAlt", { box: b.box }) }) : null,
      h("p", { class: "lead" }, read ? t("w2.readThis", { box: b.box })
        : t("w2.notRead", { box: b.box, name: t(b.nameKey) })),
      form);
    input.focus({ preventScroll: true });
  }

  function summary(cur) {
    const mine = Object.fromEntries(W2_BOXES.map((b) => [b.answer, cur.values[b.answer]]));
    const total = sumW2s([...confirmed, mine]);
    show(
      h("h1", { tabindex: "-1" }, t("w2.looksRight")),
      h("p", { class: "note" }, t("w2.checkLines")),
      h("ul", { class: "answers" }, W2_BOXES.map((b) => h("li", { class: "answer-row" },
        h("div", {}, h("strong", {}, t("w2.boxName", { box: b.box, name: t(b.nameKey) })), h("span", {}, money(total[b.answer]))),
        h("button", { type: "button", class: "btn small ghost", "aria-label": t("w2.changeBox", { box: b.box }), onclick: () => boxStep(cur, W2_BOXES.indexOf(b)) }, t("w2.change"))))),
      confirmed.length ? h("p", { class: "note" }, t("w2.adds", { n: confirmed.length + 1 })) : null,
      h("div", { class: "nav" },
        h("button", { type: "button", class: "btn", onclick: () => finish(mine) }, t("w2.use")),
        h("button", { type: "button", class: "btn ghost", onclick: () => { confirmed.push(mine); choose(); } }, t("w2.addAnother")),
        h("button", { type: "button", class: "link-btn", onclick: () => boxStep(cur, 0) }, t("w2.again"))));
  }

  async function finish(mine) {
    if (mine) confirmed.push(mine);
    const total = sumW2s(confirmed);
    for (const b of W2_BOXES) setAnswer(b.answer, total[b.answer]);
    confirmed = [];
    markClean();
    const graph = await loadGraph();
    const next = neighbour(graph, getAnswers(), "medicareWages", 1);
    location.hash = next ? "#/interview/" + next.id : "#/review";
  }

  choose();
  return root;
}
