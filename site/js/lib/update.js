// Update delivery: check on return to the app, never reload over unsaved input.
// The service worker URL carries the version, so a new manifest means a new worker.
const MANIFEST_URL = "asset-manifest.json";

async function latestVersion() {
  const res = await fetch(MANIFEST_URL, { cache: "no-store" });
  if (!res.ok) throw new Error(`manifest HTTP ${res.status}`);
  const data = await res.json();
  return data.version;
}

// The release this page runs is the one named in the controlling worker's URL (sw.js?v=...), not
// the newest one on the server. With no worker yet, the page was just fetched, so it is the newest.
export function runningVersion(controller, latest) {
  if (!controller) return latest;
  try { return new URL(controller.scriptURL).searchParams.get("v") || latest; } catch (err) { return latest; }
}

export function initUpdates({ onVersion, onReady, isDirty }) {
  if (!("serviceWorker" in navigator)) return;
  const sw = navigator.serviceWorker;
  let hadController = Boolean(sw.controller);
  let reloading = false;

  const reload = () => {
    if (reloading) return;
    reloading = true;
    location.reload();
  };

  async function check() {
    try {
      const latest = await latestVersion();
      const running = runningVersion(sw.controller, latest);
      onVersion(running, { latest, failed: false });
      const reg = await sw.register(`sw.js?v=${latest}`);
      // An install that fails its hash check ends "redundant": the old copy keeps running.
      const worker = reg.installing;
      if (worker && latest !== running) {
        const failed = () => { if (worker.state === "redundant") onVersion(running, { latest, failed: true }); };
        worker.addEventListener("statechange", failed);
        failed();
      }
    } catch (err) {
      // Offline or the manifest is unreachable: keep running the cached copy.
    }
  }

  sw.addEventListener("controllerchange", () => {
    if (!hadController) {
      // First install on this device: nothing old to replace.
      hadController = true;
      return;
    }
    if (isDirty()) onReady(reload);
    else reload();
  });

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") check();
  });

  check();
}
