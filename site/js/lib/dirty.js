// Tracks whether the person has typed something that is not saved yet.
// The updater reads isDirty() and never reloads while it is true.
let dirty = false;

export function markDirty() { dirty = true; }
export function markClean() { dirty = false; }
export function isDirty() { return dirty; }

// Any typing inside the main view counts as unsaved until a screen calls markClean().
export function watchInputs(root) {
  root.addEventListener("input", markDirty);
}
