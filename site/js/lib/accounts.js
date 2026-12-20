// Bank account list for the FBAR question: bank name, country, highest balance in US dollars.
import { h } from "./dom.js";
import { t } from "./i18n.js";
import { parseAmount } from "./interview.js";

export function buildAccounts(rows) {
  const list = h("div", { class: "acct-list" });
  const live = h("p", { class: "cal-count", role: "status" });
  const refresh = () => {
    live.textContent = rows.length === 0 ? t("acct.none") : t(rows.length === 1 ? "acct.one" : "acct.many", { n: rows.length });
  };
  const draw = () => {
    list.replaceChildren(...rows.map((row, i) => {
      const id = "acct" + i;
      return h("fieldset", { class: "acct" },
        h("legend", {}, t("acct.legend", { n: i + 1 })),
        h("label", { class: "field", for: id + "n" }, t("acct.bank"),
          h("input", { class: "text-in", id: id + "n", type: "text", autocomplete: "off", spellcheck: "false", value: row.name || "",
            oninput: (e) => { row.name = e.target.value; } })),
        h("label", { class: "field", for: id + "c" }, t("acct.country"),
          h("input", { class: "text-in", id: id + "c", type: "text", autocomplete: "off", spellcheck: "false", value: row.country || t("acct.defaultCountry"),
            oninput: (e) => { row.country = e.target.value; } })),
        h("label", { class: "field", for: id + "m" }, t("acct.balance"),
          h("input", { class: "text-in", id: id + "m", type: "text", inputmode: "decimal", autocomplete: "off", spellcheck: "false",
            value: row.maxBalance === undefined ? "" : String(row.maxBalance),
            oninput: (e) => { const v = parseAmount(e.target.value); row.maxBalance = v === null ? NaN : v; } })),
        h("button", { type: "button", class: "btn small ghost", onclick: () => { rows.splice(i, 1); draw(); refresh(); } }, t("acct.remove", { n: i + 1 })));
    }));
  };
  const add = h("button", { type: "button", class: "btn small", onclick: () => {
    rows.push({ name: "", country: t("acct.defaultCountry"), maxBalance: NaN });
    draw(); refresh();
    const last = list.querySelector("fieldset:last-child input");
    if (last) last.focus();
  } }, t("acct.add"));
  draw(); refresh();
  return { el: h("div", {}, list, live, add), read: () => rows.map((r) => ({ name: r.name || "", country: r.country || "", maxBalance: r.maxBalance })) };
}
