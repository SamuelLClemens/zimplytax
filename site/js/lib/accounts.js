// Bank account list for the FBAR question: bank name, country, highest balance in US dollars.
import { h } from "./dom.js";
import { parseAmount } from "./interview.js";

export function buildAccounts(rows) {
  const list = h("div", { class: "acct-list" });
  const live = h("p", { class: "cal-count", role: "status" });
  const refresh = () => {
    live.textContent = rows.length === 0 ? "No accounts added. Tap Next if you have none." : rows.length + " account" + (rows.length === 1 ? "" : "s") + " added";
  };
  const draw = () => {
    list.replaceChildren(...rows.map((row, i) => {
      const id = "acct" + i;
      return h("fieldset", { class: "acct" },
        h("legend", {}, "Account " + (i + 1)),
        h("label", { class: "field", for: id + "n" }, "Bank name",
          h("input", { class: "text-in", id: id + "n", type: "text", autocomplete: "off", value: row.name || "",
            oninput: (e) => { row.name = e.target.value; } })),
        h("label", { class: "field", for: id + "c" }, "Country",
          h("input", { class: "text-in", id: id + "c", type: "text", autocomplete: "off", value: row.country || "Israel",
            oninput: (e) => { row.country = e.target.value; } })),
        h("label", { class: "field", for: id + "m" }, "Highest balance in 2026, in US dollars",
          h("input", { class: "text-in", id: id + "m", type: "text", inputmode: "decimal", autocomplete: "off",
            value: row.maxBalance === undefined ? "" : String(row.maxBalance),
            oninput: (e) => { const v = parseAmount(e.target.value); row.maxBalance = v === null ? NaN : v; } })),
        h("button", { type: "button", class: "btn small ghost", onclick: () => { rows.splice(i, 1); draw(); refresh(); } }, "Remove account " + (i + 1)));
    }));
  };
  const add = h("button", { type: "button", class: "btn small", onclick: () => {
    rows.push({ name: "", country: "Israel", maxBalance: NaN });
    draw(); refresh();
    const last = list.querySelector("fieldset:last-child input");
    if (last) last.focus();
  } }, "Add another account");
  draw(); refresh();
  return { el: h("div", {}, list, live, add), read: () => rows.map((r) => ({ name: r.name || "", country: r.country || "", maxBalance: r.maxBalance })) };
}
