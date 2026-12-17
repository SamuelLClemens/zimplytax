// Day counter: a year of tappable days. state is a Set of ISO dates (YYYY-MM-DD) spent in the US.
import { h } from "./dom.js";
import { t } from "./i18n.js";

// Month and weekday names come from the strings file: cal.month.1 to cal.month.12, cal.wd.1 (Monday) to cal.wd.7.
const MONTHS = Array.from({ length: 12 }, (_, i) => () => t("cal.month." + (i + 1)));
// The week starts on Sunday, as on calendars in the US and in Israel (ZT-FIT).
const WEEK = [7, 1, 2, 3, 4, 5, 6].map((i) => () => t("cal.wd." + i));

function iso(year, month, day) {
  return year + "-" + String(month + 1).padStart(2, "0") + "-" + String(day).padStart(2, "0");
}

// All ISO dates from a to b inclusive (both in the given year). Empty when invalid.
export function rangeDays(year, a, b) {
  const start = Date.UTC(...a.split("-").map((x, i) => (i === 1 ? Number(x) - 1 : Number(x))));
  const end = Date.UTC(...b.split("-").map((x, i) => (i === 1 ? Number(x) - 1 : Number(x))));
  if (Number.isNaN(start) || Number.isNaN(end) || end < start) return [];
  const out = [];
  for (let t = start; t <= end; t += 86400000) {
    const d = new Date(t);
    if (d.getUTCFullYear() === year) out.push(iso(year, d.getUTCMonth(), d.getUTCDate()));
  }
  return out;
}

export function buildCalendar(year, selected, onChange) {
  const count = h("p", { class: "cal-count", role: "status", "aria-live": "polite" });
  const buttons = new Map();
  const paint = () => {
    for (const [key, btn] of buttons) btn.setAttribute("aria-pressed", selected.has(key) ? "true" : "false");
    count.textContent = t(selected.size === 1 ? "cal.day1" : "cal.days", { n: selected.size });
  };
  const toggle = (key) => {
    if (selected.has(key)) selected.delete(key); else selected.add(key);
    paint();
    onChange();
  };

  const from = h("input", { type: "date", id: "cal-from", min: year + "-01-01", max: year + "-12-31" });
  const to = h("input", { type: "date", id: "cal-to", min: year + "-01-01", max: year + "-12-31" });
  const note = h("p", { class: "field-error", role: "alert" });
  const addTrip = h("button", { type: "button", class: "btn small", onclick: () => {
    const days = rangeDays(year, from.value, to.value);
    note.textContent = days.length ? "" : t("cal.badTrip", { year });
    days.forEach((d) => selected.add(d));
    if (days.length) { paint(); onChange(); show(Number(days[0].slice(5, 7)) - 1); }   // show the month just added (ZT-M9)
  } }, t("cal.add"));
  const clearBtn = h("button", { type: "button", class: "btn small ghost", onclick: () => { selected.clear(); paint(); onChange(); } }, t("cal.clear"));

  const trip = h("div", { class: "trip" },
    h("label", { for: "cal-from" }, t("cal.first"), from),
    h("label", { for: "cal-to" }, t("cal.last"), to),
    h("div", { class: "trip-actions" }, addTrip, clearBtn), note);

  const months = MONTHS.map((monthName, m) => {
    const name = monthName();
    const first = new Date(Date.UTC(year, m, 1)).getUTCDay(); // 0 is Sunday, the first column
    const n = new Date(Date.UTC(year, m + 1, 0)).getUTCDate();
    const cells = [];
    for (let i = 0; i < first; i++) cells.push(h("span", { class: "cal-pad" }));
    for (let d = 1; d <= n; d++) {
      const key = iso(year, m, d);
      const btn = h("button", { type: "button", class: "cal-day", "aria-pressed": "false",
        "aria-label": t("cal.dayLabel", { month: name, day: d }), onclick: () => toggle(key) }, String(d));
      buttons.set(key, btn);
      cells.push(btn);
    }
    return h("section", { class: "cal-month", hidden: true, "aria-label": t("cal.monthLabel", { month: name, year }) },
      h("div", { class: "cal-grid" }, WEEK.map((w) => h("span", { class: "cal-wd", "aria-hidden": "true" }, w())), cells));
  });

  // One month on screen at a time: the page stays short. Opens on the first month that has days in it.
  const firstPicked = [...selected].sort()[0];
  let shown = firstPicked && firstPicked.startsWith(year + "-") ? Number(firstPicked.slice(5, 7)) - 1 : 0;
  const monthTitle = h("h2", { class: "cal-title", role: "status", "aria-live": "polite" });
  const prev = h("button", { type: "button", class: "btn small ghost", onclick: () => show(shown - 1) }, t("cal.earlier"));
  const next = h("button", { type: "button", class: "btn small ghost", onclick: () => show(shown + 1) }, t("cal.later"));
  function show(m) {
    shown = Math.min(11, Math.max(0, m));
    months.forEach((sec, i) => { sec.hidden = i !== shown; });
    monthTitle.textContent = t("cal.monthLabel", { month: MONTHS[shown](), year });
    prev.disabled = shown === 0;
    next.disabled = shown === 11;
  }
  show(shown);
  paint();
  return h("div", { class: "calendar" }, trip, count,
    h("div", { class: "cal-nav" }, prev, monthTitle, next), h("div", { class: "cal-months" }, months));
}
