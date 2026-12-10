// Tests for the honest error screen text (slice ZT-P2, backlog F). Forces each failure kind.
// Run: `jsc -m scripts/test_failure.js` or `node scripts/test_failure.js` from the repo root.
import { describeFailure, classify, KINDS } from '../site/js/lib/failure.js';

const isJsc = typeof read === 'function' && typeof process === 'undefined';
const out = (s) => (isJsc ? print(s) : console.log(s));
import { setStrings } from '../site/js/lib/i18n.js';
// The page words live in the strings file; the tests read the English copy the same way the page does.
const __fs = isJsc ? null : await import('node:fs');
for (const pre of ['', '../']) {
  try { setStrings(JSON.parse(isJsc ? read(pre + 'site/data/i18n/en.json') : __fs.readFileSync(pre + 'site/data/i18n/en.json', 'utf8'))); break; } catch (e) { /* next */ }
}
let failures = 0;
function check(name, cond, detail) {
  if (cond) out('PASS ' + name); else { failures++; out('FAIL ' + name + (detail ? ': ' + detail : '')); }
}

const RAW = 'interview.json: HTTP 500 at /secret/path';
const forced = {
  'load: a data file answers HTTP 500': [new Error(RAW), undefined, 'load'],
  'load: the network drops (TypeError Failed to fetch)': [new TypeError('Failed to fetch'), undefined, 'load'],
  'load: a data file arrives broken (SyntaxError)': [new SyntaxError('Unexpected token < in JSON'), undefined, 'load'],
  'calc: the engine throws': [new Error('wages must be a number: 1234 internal'), 'calc', 'calc'],
  'save: storage is blocked': [Object.assign(new Error('idb blocked'), { code: 'io' }), 'save', 'save'],
  'other: an unknown throw': [new Error('x is undefined'), undefined, 'other'],
  'other: a thrown string': ['boom', undefined, 'other'],
  'other: undefined': [undefined, undefined, 'other'],
};
for (const [name, [err, hint, want]] of Object.entries(forced)) {
  const f = describeFailure(err, hint);
  const all = [f.title, f.what, f.kept, ...f.next].join(' ');
  check(name + ' is sorted as ' + want, f.kind === want, f.kind);
  check(name + ': says what failed', f.title.length > 5 && f.what.length > 10);
  check(name + ': says the entries are kept', /answers are kept/i.test(f.kept));
  check(name + ': says what to do next', f.next.length >= 1 && f.next.every((s) => s.length > 5));
  const raw = err && err.message ? err.message : '';
  check(name + ': no raw error text shown', !raw || !all.includes(raw));
  check(name + ': no em dash and no "not found"', !all.includes(String.fromCharCode(0x2014)) && !/not found|404/i.test(all));
}
check('explicit kind on the error wins', classify(Object.assign(new Error('x'), { failureKind: 'save' })) === 'save');
check('an unknown hint is ignored', classify(new Error('x'), 'bogus') === 'other');
check('every kind has text', KINDS.every((k) => describeFailure(null, k).title));
if (failures) { out(failures + ' FAILED'); if (typeof process !== 'undefined') process.exit(1); } else out('ALL PASS');
