// In-memory answers and the loaded question graph. Nothing is stored on disk here
// (saving is opt-in and comes in slice T8).
let graph = null;
const answers = {};

export async function loadGraph() {
  if (graph) return graph;
  const res = await fetch("data/interview.json");
  if (!res.ok) throw new Error("interview.json: HTTP " + res.status);
  graph = await res.json();
  return graph;
}

export function getAnswers() { return answers; }
export function setAnswer(id, value) { answers[id] = value; }
export function clearAnswers() { for (const k of Object.keys(answers)) delete answers[k]; }

let figures = null;
export async function loadFigures() {
  if (figures) return figures;
  const res = await fetch("data/tax-2026.json");
  if (!res.ok) throw new Error("tax-2026.json: HTTP " + res.status);
  figures = await res.json();
  return figures;
}
