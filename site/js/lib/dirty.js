// Tracks whether the person has typed something that is not saved yet.
// The updater reads isDirty() and never reloads while it is true.
let dirty = false;
const listeners = [];
function set(value) {
  if (dirty === value) return;
  dirty = value;
  for (const fn of listeners) fn();
}

export function markDirty() { set(true); }
export function markClean() { set(false); }
export function isDirty() { return dirty; }
export function onDirtyChange(fn) { listeners.push(fn); }

// Any typing inside the main view counts as unsaved until a screen calls markClean().
export function watchInputs(root) {
  root.addEventListener("input", markDirty);
}
