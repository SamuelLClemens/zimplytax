// Small fun and polish helpers: the guide's moods, a confetti burst, a polite announcement.
// Motion is CSS only and is switched off by prefers-reduced-motion (see app.css).
import { h } from "./dom.js";

export const MOODS = {
  happy: "icons/guide.svg",
  cheer: "icons/guide-cheer.svg",
  think: "icons/guide-think.svg",
  calm: "icons/guide-calm.svg",
};

// The guide picture for a mood. Decorative: the words on the screen say everything.
export function guide(mood, size, extra) {
  return h("img", { class: "guide" + (extra ? " " + extra : ""), src: MOODS[mood] || MOODS.happy, alt: "",
    width: String(size), height: String(size), "data-mood": mood });
}

export function setMood(img, mood) {
  img.setAttribute("src", MOODS[mood] || MOODS.happy);
  img.setAttribute("data-mood", mood);
}

// Things that should happen once per page visit (a celebration is a treat, not a nag).
const seen = new Set();
export function once(key) {
  if (seen.has(key)) return false;
  seen.add(key);
  return true;
}
// A flag one screen sets and another takes (the last question sets it, the review takes it).
const flags = new Set();
export const raise = (key) => flags.add(key);
export const take = (key) => flags.delete(key);

export function announce(text) {
  const live = document.getElementById("announce");
  if (!live) return;
  live.textContent = "";
  setTimeout(() => { live.textContent = text; }, 50);
}

// A short burst of paper. aria-hidden, no pointer events, removes itself.
function confetti() {
  const box = h("div", { class: "confetti", "aria-hidden": "true" });
  for (let i = 0; i < 18; i++) box.append(h("i"));
  setTimeout(() => box.remove(), 3200);
  return box;
}

// The band around the guide where a celebration happens. The paper falls behind the guide and stays inside the band,
// so it never crosses a number or a word, and it leaves with the screen.
export function stage(img) {
  return h("div", { class: "stage" }, img);
}
export function celebrate(band) {
  band.prepend(confetti());
  return band;
}
