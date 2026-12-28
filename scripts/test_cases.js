// ZT-CASES: twelve invented people, from the stored answers to the lines on the printed forms.
// answers -> toOptimizerInput -> optimize -> selectForms. The expected figures in fixtures/cases.json
// come from a second calculation made from the IRS forms alone (docs/zt-cases-spec.md).
// Run: `node scripts/test_cases.js` or `jsc -m scripts/test_cases.js` from the repo root.
import { toOptimizerInput, visibleQuestions, firstUnanswered, validate, applyQuestionText } from '../site/js/lib/interview.js';
import { optimize } from '../site/js/tax/optimize.js';
import { selectForms } from '../site/js/forms/select.js';
import { listFindings } from '../site/js/lib/findings.js';
import { setStrings } from '../site/js/lib/i18n.js';

const isJsc = typeof read === 'function' && typeof process === 'undefined';
const fs = isJsc ? null : await import('node:fs');
const out = (s) => (isJsc ? print(s) : console.log(s));
function readText(path) {
  for (const p of ['', '../']) {
    try { return isJsc ? read(p + path) : fs.readFileSync(p + path, 'utf8'); } catch (e) { /* next */ }
  }
  throw new Error('Cannot read ' + path + ' (run from the repo root)');
}
const json = (path) => JSON.parse(readText(path));
setStrings(json('site/data/i18n/en.json'));
const figures = json('site/data/tax-2026.json');
const graph = applyQuestionText(json('site/data/interview.json'));
const people = json('scripts/fixtures/cases.json').people;

// Person 7's 12 months end 2027-02-28, so the date check needs a day after that.
const TODAY = '2027-04-01';

let failures = 0;
function check(name, cond, detail) {
  if (cond) out('PASS ' + name); else { failures++; out('FAIL ' + name + (detail ? ': ' + detail : '')); }
}

// What a person could have typed for a stored value.
const typed = (v) => (typeof v === 'boolean' ? (v ? 'yes' : 'no') : Array.isArray(v) ? v : String(v));

check('there are twelve people', people.length === 12, String(people.length));

for (const p of people) {
  const a = p.answers;
  const asked = visibleQuestions(graph, a).filter((q) => q.type !== 'info');
  const ids = asked.map((q) => q.id);
  const hidden = Object.keys(a).filter((k) => !ids.includes(k));
  const bad = asked.filter((q) => a[q.id] !== undefined && validate(q, typed(a[q.id]), a, TODAY)).map((q) => q.id);
  const open = firstUnanswered(graph, a);
  check(p.id + ' answers: complete, accepted, none for a hidden question', !open && !hidden.length && !bad.length,
    [open && 'open ' + open.id, hidden.length && 'hidden ' + hidden, bad.length && 'refused ' + bad].filter(Boolean).join('; '));

  const input = toOptimizerInput(a);
  const res = optimize(input, figures);
  const option = res.options.find((o) => o.id === res.winner);
  const items = selectForms(option, input.ret, figures);
  const byKey = Object.fromEntries(items.map((i) => [i.key || i.id, i]));
  const e = p.expected;

  const findingsOf = () => listFindings({ option, answers: a, graph, formIds: items.map((i) => i.id) });
  const warn = () => {
    const got2 = findingsOf();
    for (const f of e.findings || []) {
      check(p.id + ' warning ' + f.id, got2.some((x) => x.id === f.id && x.box === f.box),
        got2.map((x) => x.id + ':' + x.box).join(' '));
    }
  };
  // Not covered: the right result is the warning, so no method and no lines are compared.
  if (e.covered === false) { warn(); continue; }

  check(p.id + ' method', res.winner === e.method, 'app ' + res.winner + ', expected ' + e.method);
  const got = Object.keys(byKey).sort().join(' ');
  const want = Object.keys(e.forms).sort().join(' ');
  check(p.id + ' forms', got === want, 'app ' + got + ', expected ' + want);
  const wrong = [];
  for (const [form, lines] of Object.entries(e.forms)) {
    const item = byKey[form];
    for (const [line, value] of Object.entries(lines)) {
      const app = item && !(item.blank || []).includes(line) ? item.values[line] : undefined;
      // null in the fixture: the line must be empty on the printed form.
      // Schedule 1 line 8d: the form prints the parentheses itself, so the printed figure has no sign.
      const printed = form === 'f1040s1' && line === '8d' && app !== undefined ? Math.abs(app) : app;
      if (value === null ? printed !== undefined : printed !== value) wrong.push(form + ' ' + line + ' app ' + app + ', expected ' + value);
    }
  }
  check(p.id + ' form lines', !wrong.length, wrong.join('; '));
  warn();
}

// An answer file from an older version misses a newer question: the interview stays open there.
{
  const { foreignTrust, ...older } = people[0].answers;
  const open = firstUnanswered(graph, older);
  check('older save: a missing answer keeps the interview open', !!open && open.id === 'foreignTrust', String(open && open.id));
}

if (failures) {
  out(failures + ' FAILED');
  throw new Error(failures + ' failed');
}
out('ALL PASS');
