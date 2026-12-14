// ZT-RETURN: the calendar file is exact. Runs under JavaScriptCore (`jsc -m scripts/test_ics.js`) and node.
import { buildIcs } from '../site/js/lib/ics.js';
const isJsc = typeof read === 'function' && typeof process === 'undefined';
const out = (s) => (isJsc ? print(s) : console.log(s));
let failures = 0;
function check(name, got, want) {
  if (got === want) out('PASS ' + name); else { failures++; out('FAIL ' + name + '\n  got:  ' + JSON.stringify(got) + '\n  want: ' + JSON.stringify(want)); }
}
const s = buildIcs([{ id: "due", date: "2027-04-15", title: "A, b; c", note: "line1\nline2" }, { id: "bad", date: "April 15", title: "x", note: "y" }], "20261215T100000Z");
const want = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//ZimplyTax//Filing dates//EN", "CALSCALE:GREGORIAN",
  "BEGIN:VEVENT", "UID:due-20270415@zimplytax.com", "DTSTAMP:20261215T100000Z", "DTSTART;VALUE=DATE:20270415", "DTEND;VALUE=DATE:20270416",
  "SUMMARY:A\\, b\; c", "DESCRIPTION:line1\\nline2", "BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:A\\, b\; c", "TRIGGER:-P7D", "END:VALARM", "END:VEVENT",
  "END:VCALENDAR", ""].join("\r\n");
check('one event, escaped text, invalid date skipped', s, want);
check('month and year end roll over', buildIcs([{ id: "e", date: "2027-12-31", title: "t", note: "n" }], "S").includes("DTEND;VALUE=DATE:20280101"), true);
check('no events gives an empty calendar', buildIcs([], "S"), "BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//ZimplyTax//Filing dates//EN\r\nCALSCALE:GREGORIAN\r\nEND:VCALENDAR\r\n");
out(failures ? failures + ' FAILED' : 'ALL PASS');
if (failures) { if (isJsc) throw new Error('failed'); else process.exit(1); }
