// In-memory answers and the loaded question graph. Nothing is stored on disk here
// (saving is opt-in: js/lib/saved.js listens for changes and re-saves only after the person chose a passcode).
import { applyQuestionText } from "./interview.js";
let graph = null;
const answers = {};

export async function loadGraph() {
  if (graph) return graph;
  const res = await fetch("data/interview.json");
  if (!res.ok) throw new Error("interview.json: HTTP " + res.status);
  graph = applyQuestionText(await res.json());
  return graph;
}

export function getAnswers() { return answers; }
const listeners = [];
export function onAnswersChange(fn) { listeners.push(fn); }
function changed() { for (const fn of listeners) fn(); }
export function setAnswer(id, value) { answers[id] = value; changed(); }
export function clearAnswers() { for (const k of Object.keys(answers)) delete answers[k]; changed(); }
// Replaces everything with answers restored from the device or a backup file (already cleaned by the vault).
export function replaceAnswers(next) {
  for (const k of Object.keys(answers)) delete answers[k];
  for (const k of Object.keys(next)) answers[k] = next[k];
  changed();
}

let figures = null;
export async function loadFigures() {
  if (figures) return figures;
  const res = await fetch("data/tax-2026.json");
  if (!res.ok) throw new Error("tax-2026.json: HTTP " + res.status);
  figures = await res.json();
  return figures;
}
