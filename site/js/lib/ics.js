// A calendar file (.ics) for the filing dates. Pure: no DOM, no storage, no network. All-day events, each with a
// reminder one week before. The dates come from data/tax-2026.json (each carries 3 sources), the words from the caller.
const esc = (s) => String(s).replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
const compact = (iso) => iso.replace(/-/g, "");
const nextDay = (iso) => {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
};

// events: [{ id, date: "YYYY-MM-DD", title, note }]; stamp: "YYYYMMDDTHHMMSSZ" (passed in so tests are exact).
export function buildIcs(events, stamp) {
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//ZimplyTax//Filing dates//EN", "CALSCALE:GREGORIAN"];
  for (const e of events) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(e.date)) continue;
    lines.push("BEGIN:VEVENT", `UID:${e.id}-${compact(e.date)}@zimplytax.com`, `DTSTAMP:${stamp}`,
      `DTSTART;VALUE=DATE:${compact(e.date)}`, `DTEND;VALUE=DATE:${compact(nextDay(e.date))}`,
      `SUMMARY:${esc(e.title)}`, `DESCRIPTION:${esc(e.note)}`,
      "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${esc(e.title)}`, "TRIGGER:-P7D", "END:VALARM", "END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return lines.join("\r\n") + "\r\n";
}
