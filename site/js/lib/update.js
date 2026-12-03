// Update delivery: check on return to the app, never reload over unsaved input.
// The service worker URL carries the version, so a new manifest means a new worker.
const MANIFEST_URL = "asset-manifest.json";

async function latestVersion() {
  const res = await fetch(MANIFEST_URL, { cache: "no-store" });
  if (!res.ok) throw new Error(`manifest HTTP ${res.status}`);
  const data = await res.json();
  return data.version;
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
      const version = await latestVersion();
      onVersion(version);
      await sw.register(`sw.js?v=${version}`);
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
