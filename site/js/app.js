// ZimplyTax entry: hash router, strings, update delivery and the version line.
// Nothing here talks to any host other than this site (CSP connect-src 'self').
import { clear } from "./lib/dom.js";
import { loadStrings, t, pickLang, getLang, isRtl } from "./lib/i18n.js";
import { isDirty, watchInputs } from "./lib/dirty.js";
import { getAnswers } from "./lib/answers.js";
import { initUpdates } from "./lib/update.js";
import { welcome } from "./screens/welcome.js";
import "./lib/saved.js";

// ZT-A17: only the welcome screen is loaded up front. Every other screen (and the tax engine behind result and
// forms) is fetched by import() when its route is opened. The files are all in the service worker's install list
// (asset-manifest.json), so offline use is unchanged.
const lazy = (path, name) => (route) => import(path).then((m) => m[name](route));
const ROUTES = {
  "": welcome,
  "/": welcome,
  "/start": lazy("./screens/interview.js", "interview"),
  "/interview": lazy("./screens/interview.js", "interview"),
  "/review": lazy("./screens/review.js", "review"),
  "/result": lazy("./screens/result.js", "result"),
  "/forms": lazy("./screens/forms.js", "forms"),
  "/w2": lazy("./screens/w2.js", "w2"),
  "/save": lazy("./screens/save.js", "save"),
  "/privacy": lazy("./screens/privacy.js", "privacy"),
  "/disclaimer": lazy("./screens/disclaimer.js", "disclaimer"),
};

const view = document.getElementById("view");

// "#/interview/wages?edit=1" gives path "/interview", id "wages", query edit=1.
function currentRoute() {
  const [path, query = ""] = location.hash.replace(/^#/, "").split("?");
  const m = path.match(/^(\/[^/]*)(?:\/(.+))?$/);
  return { path: m ? m[1] : path, id: m ? m[2] : undefined, query: new URLSearchParams(query) };
}

let token = 0;
async function render() {
  const route = currentRoute();
  const screen = ROUTES[route.path] || lazy("./screens/privacy.js", "notFound");
  const mine = ++token;
  let node;
  try {
    node = await screen(route);
  } catch (err) {
    // A screen that threw is a failure, not a missing page: say so and offer a retry (answers stay in memory).
    node = (await import("./screens/failed.js")).failed(err, undefined, { retry: () => render() });
  }
  if (mine !== token) return; // a newer navigation won
  clear(view).append(node);
  view.dataset.route = location.hash;   // the address this view was drawn for: lets a proof wait on state, not on a timer
  const heading = view.querySelector("h1");
  document.title = heading ? `${heading.textContent} | ${t("page.title")}` : t("page.title");
  window.scrollTo(0, 0);
  if (heading) heading.focus({ preventScroll: true });
}

// Shows the release this page is running. A newer one on the server, or one that failed its file
// check, is added as a short note: the running copy stays untouched either way.
function showVersion(version, info = {}) {
  const line = document.getElementById("version");
  let text = `${t("version.label")} ${version}`;
  if (info.latest && info.latest !== version) {
    text += info.failed ? ` (${t("version.failed")})` : ` (${t("version.newer")})`;
  }
  line.textContent = text;
}

// Answers live only in memory (saving is opt-in), so a reload would start the interview over.
// With any answer given, or text typed and not yet stored, the update waits for the person's tap.
function hasWorkInProgress() {
  return isDirty() || Object.keys(getAnswers()).length > 0;
}

function showUpdateReady(reload) {
  const bar = document.getElementById("update");
  const go = document.getElementById("update-go");
  bar.hidden = false;
  go.addEventListener("click", reload, { once: true });
}

// Hebrew only: the page text that sits in index.html is swapped for the Hebrew words, and the page turns right to left.
// English is the default and is never touched, so the first paint stays as it is.
// The footer link switches language and keeps the screen: Hebrew adds ?lang=he, English drops it. The query is read
// once per load, so the link is a normal page load; typed answers are guarded by the same update rules as a reload.
function setLangLink() {
  const a = document.getElementById("lang-link");
  if (!a) return;
  const he = getLang() === "he";
  a.href = (he ? "./" : "?lang=he") + location.hash;
  a.textContent = t("page.langLink");
  a.lang = he ? "en" : "he";
  if (!a.dataset.guard) {
    a.dataset.guard = "1";   // answers typed and not saved are lost by a page load: ask first
    a.addEventListener("click", (e) => { if (hasWorkInProgress() && !window.confirm(t("page.langLeave"))) e.preventDefault(); });
  }
}

function applyLanguage() {
  if (getLang() === "en") return;
  const root = document.documentElement;
  root.lang = getLang();
  root.dir = isRtl() ? "rtl" : "ltr";
  for (const el of document.querySelectorAll("[data-i18n]")) el.textContent = t(el.dataset.i18n);
  for (const el of document.querySelectorAll("[data-i18n-content]")) el.setAttribute("content", t(el.dataset.i18nContent));
  document.title = t("page.title");
  // A machine draft: say so on every Hebrew screen, right under the practice banner.
  const note = document.createElement("div");
  note.className = "practice draft-note";
  note.setAttribute("role", "note");
  note.textContent = t("page.hebrewDraft");
  document.querySelector(".practice").after(note);
}

async function boot() {
  const want = pickLang(location.search);
  try {
    await loadStrings(want);
  } catch (err) {
    // Strings missing (first visit while offline): screens show their keys.
  }
  applyLanguage();
  setLangLink();
  watchInputs(view);
  window.addEventListener("hashchange", () => { setLangLink(); render(); });
  render();
  initUpdates({ onVersion: showVersion, onReady: showUpdateReady, isDirty: hasWorkInProgress });
}

boot();
