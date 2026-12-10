// Tests for keeping saved answers (slice ZT-KEEP): browser kind, the persistent-storage request, the advice text.
// Run: `node scripts/test_keep.js` or `jsc -m scripts/test_keep.js` from the repo root. Fictional inputs only.
import { browserKind, requestPersist, keepAdvice, keepTitle, keepSafari, keepFormsIntro, keepFormsButton } from '../site/js/lib/keep.js';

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

const IOS_SAFARI = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
const MAC_SAFARI = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15';
const IOS_CHROME = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/130.0 Mobile/15E148 Safari/604.1';
const DESK_CHROME = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36';
const ANDROID = 'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Mobile Safari/537.36';
const FIREFOX = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:130.0) Gecko/20100101 Firefox/130.0';

check('iPhone Safari tab', browserKind({ userAgent: IOS_SAFARI }, false) === 'safari-tab');
check('Mac Safari tab', browserKind({ userAgent: MAC_SAFARI }, false) === 'safari-tab');
check('iPhone Home Screen app (navigator.standalone)', browserKind({ userAgent: IOS_SAFARI, standalone: true }, false) === 'installed');
check('installed by display-mode', browserKind({ userAgent: IOS_SAFARI }, true) === 'installed');
check('Chrome on iPhone is not a Safari tab', browserKind({ userAgent: IOS_CHROME }, false) === 'other');
check('desktop Chrome', browserKind({ userAgent: DESK_CHROME }, false) === 'other');
check('Android Chrome', browserKind({ userAgent: ANDROID }, false) === 'other');
check('Firefox', browserKind({ userAgent: FIREFOX }, false) === 'other');
check('missing navigator does not throw', browserKind(undefined, false) === 'other');

check('forms screen text names the passcode, the device and next year', /passcode/.test(keepFormsIntro()) && /device/.test(keepFormsIntro()) && /next year/.test(keepFormsIntro()) && keepFormsButton().length > 0);
(async () => {
  check('no storage API: unsupported', (await requestPersist(undefined)) === 'unsupported');
  check('no persist function: unsupported', (await requestPersist({})) === 'unsupported');
  check('already persisted: granted, persist not called', (await requestPersist({ persisted: async () => true, persist: async () => { throw new Error('called'); } })) === 'granted');
  check('persist true: granted', (await requestPersist({ persisted: async () => false, persist: async () => true })) === 'granted');
  check('persist false: denied', (await requestPersist({ persisted: async () => false, persist: async () => false })) === 'denied');
  check('persist without persisted(): granted', (await requestPersist({ persist: async () => true })) === 'granted');
  check('persist throws: error, no throw', (await requestPersist({ persist: async () => { throw new Error('x'); } })) === 'error');
  check('persisted() rejects: error, no throw', (await requestPersist({ persisted: async () => { throw new Error('x'); }, persist: async () => true })) === 'error');

  const s = keepAdvice('safari-tab'), o = keepAdvice('other'), i = keepAdvice('installed');
  check('Safari tab advice mentions Home Screen and 7 days', s.extra === keepSafari() && /Home Screen/.test(s.extra) && /7 days/.test(s.extra));
  check('other and installed show no Safari line', o.extra === '' && i.extra === '');
  check('every kind shows the title and a backup file line', [s, o, i].every((a) => a.title === keepTitle() && /backup file/.test(a.intro)));
  check('texts have no em dash', ![s, o, i].some((a) => (a.title + a.intro + a.extra).includes(String.fromCharCode(8212))));
  check('the page does not promise persistence lifts the 7-day rule', !/guarantee|always keeps|cannot be deleted/i.test(s.intro + s.extra));

  out(failures ? failures + ' FAILED' : 'ALL PASSED');
  if (failures) { if (typeof process !== 'undefined') process.exit(1); else throw new Error('failed'); }
})();
