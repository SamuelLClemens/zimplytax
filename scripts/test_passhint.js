// Tests for the passcode hint (audit finding E4). Throwaway test strings only.
// Run: `jsc -m scripts/test_passhint.js` or `node scripts/test_passhint.js` from the repo root.
import { passcodeHint } from '../site/js/lib/passhint.js';

const isJsc = typeof read === 'function' && typeof process === 'undefined';
const out = (s) => (isJsc ? print(s) : console.log(s));
let failures = 0;
function check(name, cond, detail) {
  if (cond) out('PASS ' + name); else { failures++; out('FAIL ' + name + (detail ? ': ' + detail : '')); }
}
const lv = (p) => passcodeHint(p).level;
check('empty shows no text', passcodeHint('').text === '');
check('under 12 is short', lv('abc') === 'short' && lv('1234567') === 'short' && lv('elevenchars') === 'short' && lv('47295018') === 'short');
check('12 characters is not short', lv('plumsoupplum') !== 'short');
check('common and repeated and short digit strings are easy', lv('password1234') === 'easy' && lv('aaaaaaaaaaaa') === 'easy' && lv('123456789012') === 'easy' && lv('472950183615') === 'easy');
check('a long phrase is good', lv('blue tram eats seven pears') === 'good');
check('mixed kinds is good, plain lowercase 12 is ok', lv('Tr4m!sunny77') === 'good' && lv('plumsoupplum') === 'ok');
check('non-string input does not throw', lv(undefined) === 'short' && lv(null) === 'short');
if (failures) { out(failures + ' FAILED'); if (typeof process !== 'undefined') process.exit(1); } else out('ALL PASS');
