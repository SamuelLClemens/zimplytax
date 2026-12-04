// W-2 photo helper: pick a picture, the reader runs on this device, then the person confirms each box.
// Typing the numbers (no picture) uses the same confirm screens. Nothing leaves the device.
import { h, clear } from "../lib/dom.js";
import { loadGraph, getAnswers, setAnswer } from "../lib/answers.js";
import { markClean } from "../lib/dirty.js";
import { neighbour, parseAmount } from "../lib/interview.js";
import { W2_BOXES, parseW2, sumW2s } from "../lib/w2.js";
import { readPicture, cropAround } from "../lib/ocr.js";

let confirmed = [];   // W-2s already confirmed in this visit, so a second W-2 is added to the first

const money = (n) => "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function w2(params) {
  if (params.query.get("new") === "1") confirmed = [];
  const root = h("section", { class: "w2" });
  const show = (...nodes) => { clear(root).append(...nodes.filter(Boolean)); const t = root.querySelector("h1"); if (t) t.focus({ preventScroll: true }); window.scrollTo(0, 0); };
  let job = null;

  function choose(note) {
    const cam = h("input", { type: "file", accept: "image/*", capture: "environment", class: "file-in", id: "w2-cam", tabindex: "-1", "aria-label": "Take a picture of your W-2", onchange: (e) => pick(e.target.files[0]) });
    const lib = h("input", { type: "file", accept: "image/*", class: "file-in", id: "w2-file", tabindex: "-1", "aria-label": "Choose a picture of your W-2", onchange: (e) => pick(e.target.files[0]) });
    show(
      h("h1", { tabindex: "-1" }, confirmed.length ? "Add another W-2" : "Fill in your W-2 numbers"),
      h("p", { class: "lead" }, "Take a picture of your W-2 and I will read the numbers for you. The picture stays on this device. It is never sent anywhere."),
      confirmed.length ? h("p", { class: "note" }, confirmed.length + " W-2 saved so far. The new numbers will be added to it.") : null,
      note ? h("p", { class: "field-error", role: "alert" }, note) : null,
      h("div", { class: "nav" },
        h("button", { type: "button", class: "btn", onclick: () => cam.click() }, "Take a picture"),
        h("button", { type: "button", class: "btn ghost", onclick: () => lib.click() }, "Choose a picture I already have"),
        h("button", { type: "button", class: "link-btn", onclick: () => boxStep(blank(), 0) }, "I will type the numbers myself"),
        confirmed.length ? h("button", { type: "button", class: "link-btn", onclick: () => finish(null) }, "No more W-2s, use what I have")
          : h("a", { class: "link", href: "#/interview/wages" }, "Back to the question")),
      cam, lib);
  }

  const blank = () => ({ values: {}, crops: {}, canvas: null });

  function pick(file) {
    if (!file) return;
    const bar = h("progress", { max: "1", value: "0", "aria-label": "Reading progress" });
    const status = h("p", { class: "lead", role: "status" }, "Getting the picture ready");
    job = readPicture(file, (s) => { status.textContent = s.text; bar.value = s.progress; });
    show(h("h1", { tabindex: "-1" }, "Reading your W-2"), status, bar,
      h("p", { class: "note" }, "This happens on your device. The first time can take a minute."),
      h("div", { class: "nav" }, h("button", { type: "button", class: "btn ghost", onclick: () => { job.cancel(); choose(); } }, "Stop")));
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
      choose("I could not read that picture (" + err.message + "). Try another picture, or type the numbers yourself.");
    });
  }

  function boxStep(cur, i) {
    const b = W2_BOXES[i], read = cur.values[b.answer] !== undefined;
    const input = h("input", { class: "text-in", id: "answer", type: "text", inputmode: "decimal", autocomplete: "off",
      value: read ? String(cur.values[b.answer]) : "", "aria-describedby": "answer-error" });
    const error = h("p", { class: "field-error", id: "answer-error", role: "alert" });
    const form = h("form", { class: "question", novalidate: true, onsubmit: (e) => {
      e.preventDefault();
      const n = parseAmount(input.value);
      if (n === null) { error.textContent = "Please type a number, like 1200. Type 0 if the box is empty."; input.setAttribute("aria-invalid", "true"); input.focus(); return; }
      cur.values[b.answer] = n;
      if (i + 1 < W2_BOXES.length) boxStep(cur, i + 1); else summary(cur);
    } },
      h("label", { class: "field", for: "answer" }, "What box " + b.box + " shows, in US dollars", input), error,
      h("div", { class: "nav" }, h("button", { type: "submit", class: "btn" }, read ? "Yes, that is right" : "Next"),
        i > 0 ? h("button", { type: "button", class: "link-btn", onclick: () => boxStep(cur, i - 1) }, "Back")
          : h("button", { type: "button", class: "link-btn", onclick: () => choose() }, "Back")));
    show(
      h("div", { class: "progress-row" }, h("progress", { max: String(W2_BOXES.length), value: String(i + 1), "aria-label": "Progress" }), h("span", {}, "Box " + (i + 1) + " of " + W2_BOXES.length)),
      h("h1", { tabindex: "-1" }, b.title),
      cur.crops[b.answer] ? h("img", { class: "w2-crop", src: cur.crops[b.answer], alt: "The part of your picture where I found box " + b.box }) : null,
      h("p", { class: "lead" }, read ? "I read this number. Look at box " + b.box + " on your W-2. Is it the same? If not, fix it."
        : "I could not read box " + b.box + ". Look at your W-2 and type the " + b.name + " from box " + b.box + ". Type 0 if the box is empty."),
      form);
    input.focus({ preventScroll: true });
  }

  function summary(cur) {
    const mine = Object.fromEntries(W2_BOXES.map((b) => [b.answer, cur.values[b.answer]]));
    const total = sumW2s([...confirmed, mine]);
    show(
      h("h1", { tabindex: "-1" }, "Do these look right?"),
      h("ul", { class: "answers" }, W2_BOXES.map((b) => h("li", { class: "answer-row" },
        h("div", {}, h("strong", {}, "Box " + b.box + ": " + b.name), h("span", {}, money(total[b.answer]))),
        h("button", { type: "button", class: "btn small ghost", "aria-label": "Change box " + b.box, onclick: () => boxStep(cur, W2_BOXES.indexOf(b)) }, "Change")))),
      confirmed.length ? h("p", { class: "note" }, "This adds up " + (confirmed.length + 1) + " W-2s.") : null,
      h("div", { class: "nav" },
        h("button", { type: "button", class: "btn", onclick: () => finish(mine) }, "Use these numbers"),
        h("button", { type: "button", class: "btn ghost", onclick: () => { confirmed.push(mine); choose(); } }, "Add another W-2"),
        h("button", { type: "button", class: "link-btn", onclick: () => boxStep(cur, 0) }, "Go through the boxes again")));
  }

  async function finish(mine) {
    if (mine) confirmed.push(mine);
    const total = sumW2s(confirmed);
    for (const b of W2_BOXES) setAnswer(b.answer, total[b.answer]);
    confirmed = [];
    markClean();
    const graph = await loadGraph();
    const next = neighbour(graph, getAnswers(), "medicareTaxWithheld", 1);
    location.hash = next ? "#/interview/" + next.id : "#/review";
  }

  choose();
  return root;
}
