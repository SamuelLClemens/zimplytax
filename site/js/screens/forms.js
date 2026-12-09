// "Your forms": fills the IRS PDFs on this device, one combined file, then how to sign and mail it,
// plus the FBAR worksheet (the FBAR is filed online by the person, never by this app).
import { h } from "../lib/dom.js";
import { loadGraph, loadFigures, getAnswers } from "../lib/answers.js";
import { firstUnanswered, toOptimizerInput, fbarSummary, effectiveTest } from "../lib/interview.js";
import { form8938Check, livesAbroad } from "../tax/form8938.js";
import { optimize } from "../tax/optimize.js";
import { guide, setMood, confetti } from "../lib/ui.js";
import { buildPdfs } from "../forms/fill.js";
import { KEEP_TITLE, KEEP_FORMS_INTRO, KEEP_FORMS_BUTTON } from "../lib/keep.js";

const AUSTIN = ["Department of the Treasury", "Internal Revenue Service", "Austin, TX 73301-0215", "USA"];
const CHARLOTTE = ["Internal Revenue Service", "P.O. Box 1303", "Charlotte, NC 28201-1303", "USA"];
const money = (n) => "$" + n.toLocaleString("en-US");

// Each item names the form it belongs to (a form id from data/form-maps.json), or null when it
// applies to every file. Only the items whose form is in the file are shown.
const BLANK = [
  [null, "Your name, Social Security number and home address at the top of each form (I do not ask for them, so they never sit on this device). On a joint return, your spouse's name and Social Security number go on Form 1040 too."],
  [null, "Your children's names and Social Security numbers on page 1 of Form 1040, if you have any."],
  ["f2555", "On Form 2555: Part I (address, employer and the other questions), the start date of your home abroad (line 10), lines 11 to 15, the foreign country rows and day counts of line 18, and the business-day and income columns beside each US trip. If you had more US trips than the table has rows, add them on a sheet. If you chose other 12 months, also the US trips in the part of your 12 months that is not in 2026."],
  ["f2555-spouse", "On the second Form 2555 (your spouse's): your spouse's name and Social Security number at the top, and everything listed above for Form 2555, about your spouse. Each of you who excludes pay files an own Form 2555."],
  ["f1116", "On Form 1116: the foreign country name and the income details at the top."],
  ["f1040sb", "On Schedule B: the list of banks that paid you interest, if it is filled in."],
  [null, "Any line on a form that I did not fill and that applies to you."]
];
export const blankItems = (formIds) => BLANK.filter(([id]) => id === null || formIds.includes(id)).map(([, text]) => text);

async function loadBytes(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(url + ": HTTP " + res.status);
  return new Uint8Array(await res.arrayBuffer());
}

function addressBlock(lines) {
  return h("p", { class: "address" }, lines.flatMap((l, i) => (i ? [h("br"), l] : [l])));
}

function fbarWorksheet(answers) {
  const s = fbarSummary(answers.accounts);
  const rows = (answers.accounts || []).map((a) => h("tr", {}, h("td", {}, a.name), h("td", {}, a.country), h("td", { class: "num" }, money(a.maxBalance))));
  return h("section", { class: "alert-box" },
    h("h2", {}, "FBAR worksheet"),
    s.count === 0 ? h("p", {}, "You listed no accounts outside the US, so there are no FBAR values.") : [
      h("table", { class: "grid" }, h("thead", {}, h("tr", {}, h("th", {}, "Bank"), h("th", {}, "Country"), h("th", { class: "num" }, "Highest balance"))), h("tbody", {}, rows),
        h("tfoot", {}, h("tr", {}, h("th", { colspan: "2" }, "All accounts together"), h("th", { class: "num" }, money(s.total))))),
      h("p", {}, s.required
        ? "This is more than $10,000, so you must file the FBAR (FinCEN Form 114). It is filed online only, not with your tax return."
        : "This is $10,000 or less, so an FBAR is not needed. Check again if any balance was higher during the year."),
      s.required ? h("p", {}, "Due April 15, 2027. FinCEN extends it automatically to October 15, 2027, with no request. Use the figures above, and use the highest balance of each account in US dollars.") : null],
    h("p", {}, h("a", { class: "link", href: "https://www.fincen.gov/report-foreign-bank-and-financial-accounts", rel: "noopener" }, "FinCEN: how to file the FBAR")));
}

function form8938Worksheet(answers, figures) {
  const c = form8938Check(answers.accounts, answers.status, livesAbroad(answers.taxHomeForeign, effectiveTest(answers)), figures);
  const usd = (n) => "$" + n.toLocaleString("en-US");
  const need = c.verdict === "check";
  return h("section", { class: "alert-box" },
    h("h2", {}, "Form 8938 check"),
    h("p", {}, "Form 8938 lists foreign bank accounts and other foreign assets. It goes with your tax return. It is needed only when the total is above a limit."),
    h("p", {}, "Your limit is " + usd(c.yearEnd) + " on the last day of 2026, or " + usd(c.anyTime) + " at any time in 2026" + (c.abroad ? " (the higher limit for people who live outside the US)." : " (the limit for people who live in the US).")),
    h("p", {}, c.count === 0
      ? "You listed no accounts outside the US."
      : "Your listed accounts held up to " + usd(c.total) + " in all, adding each account's highest balance."),
    h("p", {}, need
      ? "That is above the year-end limit, so I cannot rule the form out. Form 8938 may be needed. Use the last-day balances to check: the form is needed if the last-day total is above " + usd(c.yearEnd) + " or the highest total at any moment was above " + usd(c.anyTime) + ". I have not filled in Form 8938 for you."
      : "That is at or below the year-end limit, so Form 8938 is not needed for these accounts."),
    h("p", { class: "practice-note" }, "This counts only the bank accounts you listed. Foreign shares, foreign pension and deferred pay plans, and other foreign assets also count toward the limit. Add them yourself."),
    h("p", {}, h("a", { class: "link", href: "https://www.irs.gov/instructions/i8938", rel: "noopener" }, "IRS: instructions for Form 8938")));
}

export async function forms() {
  const graph = await loadGraph();
  const answers = getAnswers();
  if (firstUnanswered(graph, answers)) {
    return h("section", {}, h("h1", { tabindex: "-1" }, "A few answers are still missing"),
      h("div", { class: "actions" }, h("a", { class: "btn", href: "#/review" }, "Check my answers")));
  }
  const figures = await loadFigures();
  const input = toOptimizerInput(answers);
  const r = optimize(input, figures);
  const option = r.options.find((o) => o.id === r.winner);
  const owed = option.result.lines["37"];
  const status = h("p", { role: "status", class: "cal-count" }, "Filling the forms on this device...");
  const out = h("div", {});
  const mascot = guide("think", 96, "bob");
  const fbar = fbarSummary(answers.accounts);
  const blank = h("ul", { class: "list" }, blankItems([]).map((b) => h("li", {}, b)));
  (async () => {
    try {
      const res = await buildPdfs({ option, input: input.ret, fbarRequired: answers.accounts ? fbar.required : undefined, countries: (answers.accounts || []).map((a) => a.country), loadBytes, figures,
        maps: await (await fetch("data/form-maps.json")).json() });
      const url = URL.createObjectURL(new Blob([res.combined], { type: "application/pdf" }));
      setMood(mascot, "cheer"); mascot.classList.remove("bob"); mascot.classList.add("pop"); confetti();
      blank.replaceChildren(...blankItems(res.forms.map((f) => f.id)).map((b) => h("li", {}, b)));
      status.textContent = "Done. " + res.forms.length + " forms, one file, " + Math.round(res.combined.length / 1024) + " KB.";
      out.append(
        h("a", { class: "btn wide", href: url, download: "zimplytax-2026-practice-forms.pdf" }, "Download my forms (PDF)"),
        h("h2", {}, "What is in the file"),
        h("ul", { class: "list" }, res.forms.map((f) => h("li", {}, f.title + (f.edition !== "2026" ? ", " + f.edition + " edition (the 2026 edition is not published yet), still a draft" : "")))));
    } catch (err) {
      setMood(mascot, "calm");
      status.textContent = "I could not make the forms: " + err.message;
    }
  })();
  return h("section", { class: "result" },
    mascot,
    h("h1", { tabindex: "-1" }, "Your forms"),
    h("p", { class: "practice-note" }, "Practice version. The pages carry no mark, so check every line yourself before you sign and mail."),
    status, out,
    h("h2", {}, "What I left blank for you"),
    blank,
    h("h2", {}, "Sign and mail it"),
    h("ol", { class: "list" },
      h("li", {}, "Print the file. Check every line against your own papers."),
      h("li", {}, "Write the blank items above by hand, in ink."),
      h("li", {}, "Sign and date the 1040 on page 2. If you file together, your spouse signs too."),
      h("li", {}, "Attach your W-2 copy (Copy B) to the front of the 1040."),
      h("li", {}, "Mail it. The due date for people who live abroad is June 15, 2027 (interest still runs from April 15 on any tax you owe).")),
    h("h2", {}, owed > 0 ? "Where to mail it (you owe " + money(owed) + ")" : "Where to mail it (no payment)"),
    owed > 0 ? h("p", {}, "Put a check or money order inside, made out to the United States Treasury.") : null,
    addressBlock(owed > 0 ? CHARLOTTE : AUSTIN),
    h("p", { class: "practice-note" }, "Mailing addresses are from the IRS page for taxpayers abroad. Check them against the 2026 Form 1040 instructions before you mail."),
    fbarWorksheet(answers),
    form8938Worksheet(answers, figures),
    h("section", { class: "panel", id: "keep-forms" },
      h("h2", {}, KEEP_TITLE), h("p", {}, KEEP_FORMS_INTRO),
      h("a", { class: "btn", id: "keep-forms-go", href: "#/save" }, KEEP_FORMS_BUTTON)),
    h("div", { class: "actions" }, h("a", { class: "link", href: "#/result" }, "Back to my result")));
}
