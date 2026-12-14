// ZimplyTax entry: hash router, strings, update delivery and the version line.
// Nothing here talks to any host other than this site (CSP connect-src 'self').
import { clear } from "./lib/dom.js";
import { loadStrings, t, pickLang, getLang, isRtl } from "./lib/i18n.js";
import { isDirty, watchInputs } from "./lib/dirty.js";
import { getAnswers } from "./lib/answers.js";
import { initUpdates } from "./lib/update.js";
import { welcome } from "./screens/welcome.js";
import { interview } from "./screens/interview.js";
import { review } from "./screens/review.js";
import { result } from "./screens/result.js";
import { forms } from "./screens/forms.js";
import { w2 } from "./screens/w2.js";
import { save } from "./screens/save.js";
import "./lib/saved.js";
import { privacy, notFound } from "./screens/privacy.js";
import { failed } from "./screens/failed.js";
import { disclaimer } from "./screens/disclaimer.js";

const ROUTES = {
  "": welcome,
  "/": welcome,
  "/start": interview,
  "/interview": interview,
  "/review": review,
  "/result": result,
  "/forms": forms,
  "/w2": w2,
  "/save": save,
  "/privacy": privacy,
  "/disclaimer": disclaimer,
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
