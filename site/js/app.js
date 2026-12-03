// ZimplyTax entry: hash router, strings, update delivery and the version line.
// Nothing here talks to any host other than this site (CSP connect-src 'self').
import { clear } from "./lib/dom.js";
import { loadStrings, t } from "./lib/i18n.js";
import { isDirty, watchInputs } from "./lib/dirty.js";
import { initUpdates } from "./lib/update.js";
import { welcome } from "./screens/welcome.js";
import { start } from "./screens/start.js";
import { privacy, notFound } from "./screens/privacy.js";

const ROUTES = {
  "": welcome,
  "/": welcome,
  "/start": start,
  "/privacy": privacy,
};

const view = document.getElementById("view");

function currentPath() {
  const hash = location.hash.replace(/^#/, "");
  return hash.split("?")[0];
}

function render() {
  const screen = ROUTES[currentPath()] || notFound;
  clear(view).append(screen());
  const heading = view.querySelector("h1");
  document.title = heading ? `${heading.textContent} | ZimplyTax` : "ZimplyTax";
  window.scrollTo(0, 0);
  if (heading) heading.focus({ preventScroll: true });
}

function showVersion(version) {
  const line = document.getElementById("version");
  line.textContent = `${t("version.label")} ${version}`;
}

function showUpdateReady(reload) {
  const bar = document.getElementById("update");
  const go = document.getElementById("update-go");
  bar.hidden = false;
  go.addEventListener("click", reload, { once: true });
}

async function boot() {
  try {
    await loadStrings("en");
  } catch (err) {
    // Strings missing (first visit while offline): screens show their keys.
  }
  watchInputs(view);
  window.addEventListener("hashchange", render);
  render();
  initUpdates({ onVersion: showVersion, onReady: showUpdateReady, isDirty });
}

boot();
