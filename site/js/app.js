// ZimplyTax entry: hash router, strings, update delivery and the version line.
// Nothing here talks to any host other than this site (CSP connect-src 'self').
import { clear, h } from "./lib/dom.js";
import { loadStrings, t, pickLang, getLang, isRtl, longDate } from "./lib/i18n.js";
import { RELEASE_DATE } from "./release.js";
import { isDirty, markClean, watchInputs } from "./lib/dirty.js";
import { getAnswers } from "./lib/answers.js";
import { initUpdates } from "./lib/update.js";
import { welcome } from "./screens/welcome.js";
import { vault } from "./lib/saved.js";
import { initIdleLock } from "./lib/idlelock-dom.js";
import { lostAnswers, syncLeave, watchLeave, leaveOnPurpose } from "./lib/leave.js";
import { announce } from "./lib/ui.js";
import { privacy, notFound } from "./screens/privacy.js";
import { failed } from "./screens/failed.js";

// Screens load on first visit (dynamic import), so the first paint carries only the welcome screen. The service
// worker still stores every file at install, so a screen opened offline later is served from the device.
const lazy = (file, name) => async (route) => (await import(file))[name](route);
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
  "/bring": lazy("./screens/bring.js", "bring"),
  "/privacy": privacy,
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
let sayLost = false;   // the first screen after a reload that dropped unsaved answers says so, once
async function render() {
  const route = currentRoute();
  const screen = ROUTES[route.path] || notFound;
  const mine = ++token;
  let node;
  try {
    node = await screen(route);
  } catch (err) {
    // A screen that threw is a failure, not a missing page: say so and offer a retry (answers stay in memory).
    node = failed(err, undefined, { retry: () => render() });
  }
  if (mine !== token) return; // a newer navigation won
  clear(view).append(node);
  markClean();    // text typed on the screen that just went away is gone with it
  syncLeave();    // a new address is a new history entry: give it its own mark
  if (sayLost) {
    sayLost = false;
    view.prepend(h("p", { class: "lost-note", id: "lost-note" }, t("page.lost")));
    announce(t("page.lost"));
  }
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
  // Each value is isolated, so Hebrew does not pull the day number of the date into the Latin release id.
  line.replaceChildren(`${t("version.label")} `, h("bdi", {}, version), ", ", h("bdi", {}, longDate(RELEASE_DATE)));
  if (info.latest && info.latest !== version) line.append(info.failed ? ` (${t("version.failed")})` : ` (${t("version.newer")})`);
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
// The link at the top switches language and keeps the screen: Hebrew adds ?lang=he, English drops it. The query is read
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
    a.addEventListener("click", (e) => {
      if (!hasWorkInProgress()) return;
      if (window.confirm(t("page.langLeave"))) leaveOnPurpose(); else e.preventDefault();
    });
  }
}

// js/lang.js has already turned the page and hidden the English words, so nothing English shows first and nothing moves.
function applyLanguage() {
  const root = document.documentElement;
  root.lang = getLang();
  root.dir = isRtl() ? "rtl" : "ltr";
  root.classList.remove("wait-words");
  if (getLang() === "en") return;
  for (const el of document.querySelectorAll("[data-i18n]")) el.textContent = t(el.dataset.i18n);
  for (const el of document.querySelectorAll("[data-i18n-content]")) el.setAttribute("content", t(el.dataset.i18nContent));
  document.title = t("page.title");
}

async function boot() {
  const want = pickLang(location.search);
  try {
    await loadStrings(want);
  } catch (err) {
    // No words, no screens: main stays empty and css/app.css shows the "Try again" box of index.html, in the language asked for.
    document.documentElement.classList.remove("wait-words");
    document.documentElement.classList.add("start-failed");
    return;
  }
  applyLanguage();
  setLangLink();
  watchInputs(view);
  watchLeave();
  initIdleLock();
  if (lostAnswers) sayLost = !(await vault.hasSaved().catch(() => true));   // with a saved copy, "Welcome back" is the message
  window.addEventListener("hashchange", () => { setLangLink(); render(); });
  render();
  initUpdates({ onVersion: showVersion, onReady: showUpdateReady, isDirty: hasWorkInProgress });
}

boot();
