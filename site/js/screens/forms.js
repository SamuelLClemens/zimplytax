// "Your forms": fills the IRS PDFs on this device, one combined file, then how to sign and mail it,
// plus the FBAR worksheet (the FBAR is filed online by the person, never by this app).
import { h } from "../lib/dom.js";
import { loadGraph, loadFigures, getAnswers } from "../lib/answers.js";
import { firstUnanswered, toOptimizerInput, fbarSummary, effectiveTest } from "../lib/interview.js";
import { form8938Check, livesAbroad } from "../tax/form8938.js";
import { optimize } from "../tax/optimize.js";
import { guide, setMood, stage } from "../lib/ui.js";
import { t } from "../lib/i18n.js";
import { buildPdfs, formItems, formEntry } from "../forms/fill.js";
import { findingsFor, findingBoxes, openStops, blocksPrint } from "../lib/checklist.js";
import { describeFailure } from "../lib/failure.js";
import { keepTitle, keepFormsIntro, keepFormsButton } from "../lib/keep.js";

// The IRS mailing addresses are kept in the strings files, written as the IRS prints them in every language.
const address = (city) => [1, 2, 3, 4].map((i) => t("forms.addr." + city + "." + i));
const money = (n) => "$" + n.toLocaleString("en-US");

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
  return h("section", { class: s.required ? "alert-box" : "note-box" },
    h("h2", {}, t("forms.fbar.title")),
    s.count === 0 ? h("p", {}, t("forms.fbar.none")) : [
      h("table", { class: "grid" }, h("thead", {}, h("tr", {}, h("th", {}, t("forms.fbar.bank")), h("th", {}, t("forms.fbar.country")), h("th", { class: "num" }, t("forms.fbar.high")))), h("tbody", {}, rows),
        h("tfoot", {}, h("tr", {}, h("th", { colspan: "2" }, t("forms.fbar.all")), h("th", { class: "num" }, money(s.total))))),
      h("p", {}, s.required ? t("forms.fbar.required") : t("forms.fbar.notRequired")),
      s.required ? h("p", {}, t("forms.fbar.due")) : null],
    h("p", {}, h("a", { class: "link", href: "https://www.fincen.gov/report-foreign-bank-and-financial-accounts", rel: "noopener" }, t("forms.fbar.link"))));
}

function form8938Worksheet(answers, figures) {
  const c = form8938Check(answers.accounts, answers.status, livesAbroad(answers.taxHomeForeign, effectiveTest(answers)), figures);
  const usd = (n) => "$" + n.toLocaleString("en-US");
  const need = c.verdict === "check";
  return h("section", { class: need ? "alert-box" : "note-box" },
    h("h2", {}, t("forms.f8938.title")),
    h("p", {}, t("forms.f8938.intro")),
    h("p", {}, t(c.abroad ? "forms.f8938.limitAbroad" : "forms.f8938.limitUs", { yearEnd: usd(c.yearEnd), anyTime: usd(c.anyTime) })),
    h("p", {}, c.count === 0
      ? t("forms.f8938.noAccounts")
      : t("forms.f8938.held", { total: usd(c.total) })),
    h("p", {}, need
      ? t("forms.f8938.need", { yearEnd: usd(c.yearEnd), anyTime: usd(c.anyTime) })
      : t("forms.f8938.noNeed")),
    h("p", { class: "practice-note" }, t("forms.f8938.note")),
    h("p", {}, h("a", { class: "link", href: "https://www.irs.gov/instructions/i8938", rel: "noopener" }, t("forms.f8938.link"))));
}

export async function forms() {
  const graph = await loadGraph();
  const answers = getAnswers();
  if (firstUnanswered(graph, answers)) {
    return h("section", {}, h("h1", { tabindex: "-1" }, t("forms.missing")),
      findingBoxes(openStops(answers, graph), graph, ["stop"]),
      h("div", { class: "actions" }, h("a", { class: "btn", href: "#/review" }, t("forms.check"))));
  }
  const figures = await loadFigures();
  const input = toOptimizerInput(answers);
  const r = optimize(input, figures);
  const option = r.options.find((o) => o.id === r.winner);
  const owed = option.result.lines["37"];
  const status = h("p", { role: "status", class: "cal-count", tabindex: "-1" }, t("forms.filling"));
  const mascot = guide("think", 96, "");
  const band = stage(mascot);
  const fbar = fbarSummary(answers.accounts);
  // The FBAR and Form 8938 have their own worksheets on this page.
  const found = findingsFor(option, input, answers, graph, figures).filter((f) => f.id !== "FORM_8938" && f.box !== "fbar");
  const blocked = blocksPrint(found);
  // The page is drawn complete: the forms of this return are known before a PDF is read, so their list and
  // the room for the download button are there from the start and nothing below them moves.
  const link = h("a", { class: "btn wide waiting" }, t("forms.download"));
  const out = h("div", {});
  // After a failure the list goes out of sight but keeps its room, so the page does not jump.
  const problem = h("div", {});
  const fail = (err) => {
    setMood(mascot, "calm");
    const f = describeFailure(err);
    status.textContent = f.title;
    out.classList.add("waiting");
    problem.replaceChildren(h("p", {}, f.kept), h("p", {}, f.next[0]),
      h("button", { type: "button", class: "btn small", id: "forms-retry", onclick: fill }, t("failed.retry")));
  };
  const formTitle = (f) => {
    const title = f.who === "spouse" ? t("forms.spouse", { title: f.title }) : f.title;
    return f.edition !== "2026" ? t("forms.draftEdition", { title, edition: f.edition }) : title;
  };
  const build = async () => {
    // Which forms are in the file needs no download, so the lists are drawn now. Only the titles wait.
    const items = formItems(option, input.ret, figures);
    const ids = items.map((item) => item.key || item.id);
    const rows = ids.map((id) => h("li", { class: "waiting" }, id));
    out.replaceChildren(link, h("h2", {}, t("forms.inFile")), h("ul", { class: "list" }, rows));
    const maps = JSON.parse(new TextDecoder().decode(await loadBytes("data/form-maps.json")));
    items.forEach((item, i) => {
      rows[i].textContent = formTitle(formEntry(item, maps));
      rows[i].classList.remove("waiting");
    });
    const res = await buildPdfs({ option, input: input.ret, fbarRequired: answers.accounts ? fbar.required : undefined, countries: (answers.accounts || []).map((a) => a.country), loadBytes, figures, maps });
    link.href = URL.createObjectURL(new Blob([res.combined], { type: "application/pdf" }));
    link.download = "zimplytax-2026-practice-forms.pdf";
    link.classList.remove("waiting");
    setMood(mascot, found.some((f) => f.box === "stop") ? "calm" : "cheer");
    status.textContent = t("forms.done", { n: res.forms.length, kb: Math.round(res.combined.length / 1024) });
  };
  function fill() {
    // Try again goes away with the message, so keyboard focus moves to the status line.
    const fromRetry = document.activeElement?.id === "forms-retry";
    problem.replaceChildren();
    out.classList.remove("waiting");
    status.textContent = t("forms.filling");
    if (fromRetry) status.focus({ preventScroll: true });
    build().catch(fail);
  }
  if (blocked) status.textContent = t("find.blocked"); else fill();
  return h("section", { class: "result" },
    band,
    h("h1", { tabindex: "-1" }, t("forms.title")),
    h("div", { class: "cols" },
    h("div", { class: "col" },
    h("p", { class: "practice-note" }, t("forms.practice")),
    findingBoxes(found, graph, ["stop"]),
    // On a narrow page the second column is far down, so the amount is said here too (hidden when wide).
    owed > 0 ? h("p", { class: "big owe owe-top" }, t("result.owe", { amount: money(owed) })) : null,
    findingBoxes(found, graph, ["total", "look", "estimated"]),
    status, problem, out,
    findingBoxes(found, graph, ["blank"]),
    h("h2", {}, t("forms.signTitle")),
    h("ol", { class: "list" },
      h("li", {}, t("forms.step1")),
      h("li", {}, t("forms.step2")),
      h("li", {}, t("forms.step3")),
      h("li", {}, t("forms.step4")),
      h("li", {}, t("forms.step5")))),
    h("div", { class: "col" },
    h("h2", {}, owed > 0 ? t("forms.whereOwe", { amount: money(owed) }) : t("forms.whereNone")),
    owed > 0 ? h("p", {}, t("forms.check_money")) : null,
    addressBlock(address(owed > 0 ? "charlotte" : "austin")),
    h("p", { class: "practice-note" }, t("forms.addrNote")),
    fbarWorksheet(answers),
    form8938Worksheet(answers, figures),
    h("section", { class: "panel", id: "keep-forms" },
      h("h2", {}, keepTitle()), h("p", {}, keepFormsIntro()),
      h("a", { class: "btn", id: "keep-forms-go", href: "#/save" }, keepFormsButton()))),
    ),
    h("div", { class: "actions" }, h("a", { class: "link", href: "#/result" }, t("forms.back"))));
}
