// "Save my answers": opt-in save on this device (passcode-locked), restore, backup file, delete everything.
import { h } from "../lib/dom.js";
import { getAnswers, replaceAnswers, loadGraph } from "../lib/answers.js";
import { markClean } from "../lib/dirty.js";
import { vault, status, revision, markSaved, saveNow } from "../lib/saved.js";
import { guide } from "../lib/ui.js";
import { t } from "../lib/i18n.js";
import { failed } from "./failed.js";
import { passcodeHint } from "../lib/passhint.js";
import { browserKind, requestPersist, keepAdvice } from "../lib/keep.js";

// Error codes from the vault (js/lib/vault.js) map to save.err.<code>; the raw error text is never shown.
const ERR_CODES = ["weak", "locked", "mismatch", "bad", "format", "newer", "none", "unsupported", "io"];
const say = (err) => t("save.err." + (err && ERR_CODES.includes(err.code) ? err.code : "other"));

function passField(id, label, autocomplete) {
  const input = h("input", { class: "text-in", id, type: "password", autocomplete, spellcheck: "false", autocapitalize: "off" });
  const field = { input, el: h("label", { class: "field", for: id }, label, input) };
  if (autocomplete === "new-password") {
    const hint = h("span", { class: "note pass-hint", id: id + "-hint", role: "status" });
    input.setAttribute("aria-describedby", id + "-hint");
    input.addEventListener("input", () => { hint.textContent = passcodeHint(input.value).text; });
    field.el.append(hint);
  }
  return field;
}

// One small form: fields, a button, and a place for the result. run() gets the field values.
function panel(title, intro, fields, buttonText, run, extra) {
  const msg = h("p", { class: "field-error", role: "alert" });
  const ok = h("p", { class: "note", role: "status", hidden: true });
  const button = h("button", { type: "submit", class: "btn small" }, buttonText);
  const form = h("form", { class: "panel", novalidate: true, onsubmit: async (e) => {
    e.preventDefault();
    msg.textContent = ""; ok.hidden = true; button.disabled = true;
    try {
      const done = await run(...fields.map((f) => f.input));
      if (done) { ok.textContent = done; ok.hidden = false; }
      markClean();
    } catch (err) { msg.textContent = say(err); }
    finally { button.disabled = false; }
  } },
    h("h2", {}, title), h("p", {}, intro), fields.map((f) => f.el), extra || null, msg, ok, button);
  return form;
}

function download(name, text) {
  const url = URL.createObjectURL(new Blob([text], { type: "application/json" }));
  const a = h("a", { href: url, download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}

const standalone = () => { try { return !!(window.matchMedia && window.matchMedia("(display-mode: standalone)").matches); } catch (e) { return false; } };

// "#/save?back=wages" comes from a question page: offer the way back to it. Only a question that exists is accepted.
async function backLink(query) {
  const id = query.get("back");
  if (!id) return null;
  const graph = await loadGraph().catch(() => null);
  if (!graph || !graph.questions.some((q) => q.id === id)) return null;
  return h("div", { class: "link-row" }, h("a", { class: "link", id: "back-question",
    href: "#/interview/" + id + (query.get("edit") === "1" ? "?edit=1" + (query.get("from") === "bring" ? "&from=bring" : "") : "") }, t("save.backQuestion")));
}

export async function save(route) {
  let saved;
  try { saved = await vault.hasSaved(); }
  catch (e) {
    return failed(e, "save", { retry: () => window.dispatchEvent(new HashChangeEvent("hashchange")), back: { href: "#/review", text: t("save.backReview") } });
  }
  const blocks = [];
  let root = null;

  // Lock: forget the passcode in memory and stop autosave. The saved copy stays on this device.
  if (vault.isUnlocked()) {
    const lockNote = h("p", { class: "note" }, t("save.lockNote"));
    const lockBtn = h("button", { type: "button", class: "btn small ghost", id: "lock-btn", onclick: async () => {
      await saveNow();   // the last change first, then forget the key
      vault.lock();
      const fresh = await save(route);
      root.replaceWith(fresh);
      fresh.querySelector("h1").focus({ preventScroll: true });
      setTimeout(() => { fresh.querySelector("[data-live]").textContent = t("save.lockedMsg"); }, 60);
    } }, t("save.lock"));
    blocks.push(h("div", { class: "panel", id: "lock-panel" }, h("h2", {}, t("save.lockTitle")), lockNote, lockBtn));
  }

  if (saved && !vault.isUnlocked()) {
    const p1 = passField("restore-pass", t("save.passLabel"), "current-password");
    blocks.push(panel(t("save.openTitle"), t("save.openIntro"), [p1], t("save.openBtn"),
      async (pass) => {
        const content = await vault.unlock(pass.value);
        replaceAnswers(content.answers);
        markSaved();
        status.openedSavedAt = content.savedAt || "";
        location.hash = "#/review";
      }));
  }

  // An older save made with a shorter passcode: offer a change, never force it. The old copy stays until the new one is verified.
  if (saved && vault.isUnlocked() && vault.needsStrongerPasscode()) {
    const n1 = passField("change-pass", t("save.newPass"), "new-password");
    const n2 = passField("change-pass2", t("save.again"), "new-password");
    blocks.push(panel(t("save.strongTitle"),
      t("save.strongIntro"),
      [n1, n2], t("save.changeBtn"), async (p, q) => {
        await vault.changePasscode(p.value, q.value);
        p.value = ""; q.value = "";
        return t("save.changed");
      }));
  }

  // A locked save is never replaced from here: open it first, or delete it on purpose below.
  const mayReplace = !saved || vault.isUnlocked();
  const a = passField("save-pass", t("save.choose"), "new-password");
  const b = passField("save-pass2", t("save.again"), "new-password");
  if (mayReplace) blocks.push(panel(saved ? t("save.saveAgain") : t("save.saveTitle"),
    t("save.saveIntro"),
    [a, b], t("save.saveBtn"), async (p, q) => {
      const at = revision();
      await vault.save(p.value, q.value, getAnswers());
      markSaved(at);
      requestPersist(navigator.storage);   // asks the browser to keep the copy; the answer is not shown as a promise
      p.value = ""; q.value = "";
      return t("save.savedOk");
    }, h("p", { class: "note", id: "manager-hint" }, t("save.managerHint"))));

  if (!mayReplace) blocks.push(h("p", { class: "note" }, t("save.already")));
  const advice = keepAdvice(browserKind(navigator, standalone()));
  blocks.push(h("div", { class: "panel", id: "keep-panel" },
    h("h2", {}, advice.title), h("p", {}, advice.intro),
    advice.extra ? h("p", { class: "note", id: "keep-safari" }, advice.extra) : null,
    h("button", { type: "button", class: "btn small", id: "keep-go", onclick: () => {
      const f = document.getElementById("export-pass");
      if (f) { f.scrollIntoView({ block: "center" }); f.focus({ preventScroll: true }); }
    } }, t("save.keepBtn"))));
  const e1 = passField("export-pass", t("save.exportPass"), "new-password");
  const e2 = passField("export-pass2", t("save.again"), "new-password");
  blocks.push(panel(t("save.exportTitle"),
    t("save.exportIntro"),
    [e1, e2], t("save.exportBtn"), async (p, q) => {
      const text = await vault.exportText(p.value, q.value, getAnswers());
      download("zimplytax-backup.json", text);
      p.value = ""; q.value = "";
      return t("save.exported");
    }));

  const file = h("input", { class: "text-in", id: "import-file", type: "file", accept: "application/json,.json" });
  const fileField = { input: file, el: h("label", { class: "field", for: "import-file" }, t("save.fileLabel"), file) };
  const i1 = passField("import-pass", t("save.filePass"), "current-password");
  blocks.push(panel(t("save.importTitle"), t("save.importIntro"), [fileField, i1], t("save.importBtn"),
    async (f, pass) => {
      const chosen = f.files && f.files[0];
      if (!chosen) return t("save.chooseFirst");
      if (chosen.size > 2000000) { const err = new Error("big"); err.code = "format"; throw err; }
      const content = await vault.importText(await chosen.text(), pass.value);
      vault.lock();   // a backup never writes to the saved copy: turn autosave off before the answers change
      replaceAnswers(content.answers);
      location.hash = "#/review";
      return "";
    }));

  const sure = h("button", { type: "button", class: "btn small warn", hidden: true }, t("save.sure"));
  const ask = h("button", { type: "button", class: "btn small ghost warn" }, t("save.delete"));
  const done = h("p", { class: "note", role: "status", hidden: true });
  const fail = h("p", { class: "field-error", role: "alert" });
  ask.addEventListener("click", () => { ask.hidden = true; sure.hidden = false; sure.focus(); });
  sure.addEventListener("click", async () => {
    sure.disabled = true; fail.textContent = "";
    try {
      await vault.deleteAll();
      replaceAnswers({});
      status.lastSaved = null;
      markClean();
      sure.hidden = true; ask.hidden = false; done.hidden = false;
      done.textContent = t("save.deleted");
    } catch (err) { fail.textContent = say(err); }
    finally { sure.disabled = false; }
  });
  blocks.push(h("div", { class: "panel" },
    h("h2", {}, t("save.delete")),
    h("p", {}, t("save.deleteIntro")),
    fail, done, ask, sure));

  root = h("section", { class: "save" },
    guide("calm", 96),
    h("h1", { tabindex: "-1" }, t("save.title")),
    h("p", { class: "lead" }, t("save.lead")),
    h("p", { class: "note", role: "status", "data-live": "1" }),
    await backLink(route.query),
    blocks,
    h("div", { class: "actions" }, h("a", { class: "link", href: "#/" }, t("save.backStart"))));
  return root;
}
