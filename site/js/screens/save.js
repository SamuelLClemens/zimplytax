// "Save my answers": opt-in save on this device (passcode-locked), restore, backup file, delete everything.
import { h } from "../lib/dom.js";
import { getAnswers, replaceAnswers } from "../lib/answers.js";
import { markClean } from "../lib/dirty.js";
import { vault, status } from "../lib/saved.js";
import { guide } from "../lib/ui.js";
import { failed } from "./failed.js";
import { passcodeHint } from "../lib/passhint.js";
import { browserKind, requestPersist, keepAdvice } from "../lib/keep.js";

const WRONG = "That passcode did not work, or the file was changed. Nothing was changed.";
const MESSAGES = {
  weak: "That passcode is too short. Use at least 12 characters. A few words with spaces is easy to remember.",
  locked: "Open your saved answers first, then try again.",
  mismatch: "The two passcodes are not the same.",
  bad: WRONG,
  format: "That is not a ZimplyTax file.",
  newer: "That file is from a newer version of ZimplyTax. Update this page first.",
  none: "Nothing is saved on this device.",
  unsupported: "This browser cannot save here. Your answers on screen are kept. You can still download a backup file.",
  io: "I could not read or write the saved copy. Nothing was saved and your answers on screen are kept. Try again, or download a backup file instead.",
};
const say = (err) => MESSAGES[err && err.code] || "Something went wrong. Nothing was saved and your answers on screen are kept. Try again, or download a backup file instead.";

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

export async function save() {
  let saved;
  try { saved = await vault.hasSaved(); }
  catch (e) {
    return failed(e, "save", { retry: () => window.dispatchEvent(new HashChangeEvent("hashchange")), back: { href: "#/review", text: "Back to my answers" } });
  }
  const blocks = [];
  let root = null;

  // Lock: forget the passcode in memory and stop autosave. The saved copy stays on this device.
  if (vault.isUnlocked()) {
    const lockNote = h("p", { class: "note" }, "Autosave is on while this page is open. Lock turns it off and makes me forget your passcode until you open your saved answers again. Your saved copy stays on this device.");
    const lockBtn = h("button", { type: "button", class: "btn small ghost", id: "lock-btn", onclick: async () => {
      vault.lock();
      const fresh = await save();
      root.replaceWith(fresh);
      fresh.querySelector("h1").focus({ preventScroll: true });
      setTimeout(() => { fresh.querySelector("[data-live]").textContent = "Locked. Autosave is off. Open your saved answers below to unlock again."; }, 60);
    } }, "Lock");
    blocks.push(h("div", { class: "panel", id: "lock-panel" }, h("h2", {}, "Lock my saved answers"), lockNote, lockBtn));
  }

  if (saved && !vault.isUnlocked()) {
    const p1 = passField("restore-pass", "Your passcode", "current-password");
    blocks.push(panel("Open what I saved", "There are answers saved on this device. Type your passcode to open them. This replaces any answers on the screen now.", [p1], "Open my answers",
      async (pass) => {
        const content = await vault.unlock(pass.value);
        replaceAnswers(content.answers);
        location.hash = "#/review";
      }));
  }

  // An older save made with a shorter passcode: offer a change, never force it. The old copy stays until the new one is verified.
  if (saved && vault.isUnlocked() && vault.needsStrongerPasscode()) {
    const n1 = passField("change-pass", "New passcode (12 or more characters)", "new-password");
    const n2 = passField("change-pass2", "Type it again", "new-password");
    blocks.push(panel("Make my passcode stronger",
      "Your saved answers use a shorter passcode than we ask for now. It still works, and you can keep it. If you want, choose a new one of 12 or more characters. Your saved answers stay as they are until the new lock is checked.",
      [n1, n2], "Change my passcode", async (p, q) => {
        await vault.changePasscode(p.value, q.value);
        p.value = ""; q.value = "";
        status.lastSaved = new Date();
        return "Done. Your answers are now locked with the new passcode. Use it the next time you open them.";
      }));
  }

  // A locked save is never replaced from here: open it first, or delete it on purpose below.
  const mayReplace = !saved || vault.isUnlocked();
  const a = passField("save-pass", "Choose a passcode (12 or more characters)", "new-password");
  const b = passField("save-pass2", "Type it again", "new-password");
  if (mayReplace) blocks.push(panel(saved ? "Save again with a new passcode" : "Save on this device",
    "Your answers are locked with this passcode and kept only in this browser. I cannot read them, and I cannot reset the passcode. If you forget it, delete the save and start again.",
    [a, b], "Save my answers", async (p, q) => {
      await vault.save(p.value, q.value, getAnswers());
      status.lastSaved = new Date();
      requestPersist(navigator.storage);   // asks the browser to keep the copy; the answer is not shown as a promise
      p.value = ""; q.value = "";
      return "Saved. I will keep it up to date while this page is open.";
    }));

  if (!mayReplace) blocks.push(h("p", { class: "note" }, "Answers are already saved here. Open them above, or delete everything below to start over."));
  const advice = keepAdvice(browserKind(navigator, standalone()));
  blocks.push(h("div", { class: "panel", id: "keep-panel" },
    h("h2", {}, advice.title), h("p", {}, advice.intro),
    advice.extra ? h("p", { class: "note", id: "keep-safari" }, advice.extra) : null,
    h("button", { type: "button", class: "btn small", id: "keep-go", onclick: () => {
      const f = document.getElementById("export-pass");
      if (f) { f.scrollIntoView({ block: "center" }); f.focus({ preventScroll: true }); }
    } }, "Download my backup file")));
  const e1 = passField("export-pass", "Choose a passcode for the file (12 or more characters)", "new-password");
  const e2 = passField("export-pass2", "Type it again", "new-password");
  blocks.push(panel("Download a backup file",
    "A locked file you keep yourself, for example to move your answers to another device or address. Only the passcode opens it.",
    [e1, e2], "Download the file", async (p, q) => {
      const text = await vault.exportText(p.value, q.value, getAnswers());
      download("zimplytax-backup.json", text);
      p.value = ""; q.value = "";
      return "The file was downloaded.";
    }));

  const file = h("input", { class: "text-in", id: "import-file", type: "file", accept: "application/json,.json" });
  const fileField = { input: file, el: h("label", { class: "field", for: "import-file" }, "Backup file", file) };
  const i1 = passField("import-pass", "The file's passcode", "current-password");
  blocks.push(panel("Open a backup file", "This replaces the answers you see now.", [fileField, i1], "Open the file",
    async (f, pass) => {
      const chosen = f.files && f.files[0];
      if (!chosen) return "Choose a file first.";
      if (chosen.size > 2000000) { const err = new Error("big"); err.code = "format"; throw err; }
      const content = await vault.importText(await chosen.text(), pass.value);
      vault.lock();   // a backup never writes to the saved copy: turn autosave off before the answers change
      replaceAnswers(content.answers);
      location.hash = "#/review";
      return "";
    }));

  const sure = h("button", { type: "button", class: "btn small", hidden: true }, "Yes, delete everything");
  const ask = h("button", { type: "button", class: "btn small ghost" }, "Delete everything");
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
      done.textContent = "Everything is deleted from this device.";
    } catch (err) { fail.textContent = say(err); }
    finally { sure.disabled = false; }
  });
  blocks.push(h("div", { class: "panel" },
    h("h2", {}, "Delete everything"),
    h("p", {}, "Removes your saved answers and the answers on screen from this device. It cannot be undone."),
    fail, done, ask, sure));

  root = h("section", { class: "save" },
    guide("calm", 96),
    h("h1", { tabindex: "-1" }, "Save my answers"),
    h("p", { class: "lead" }, "Saving is your choice. Nothing is saved unless you do it here."),
    h("p", { class: "note", role: "status", "data-live": "1" }),
    blocks,
    h("div", { class: "actions" }, h("a", { class: "link", href: "#/" }, "Back to the start")));
  return root;
}
