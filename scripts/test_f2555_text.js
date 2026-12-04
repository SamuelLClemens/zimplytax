// Tests for the Form 2555 words and dates (audit finding F2): trips from the calendar, the lines each test fills.
// Run: `jsc -m scripts/test_f2555_text.js` or `node scripts/test_f2555_text.js` from the repo root. Fictional data only.
import { usTrips, mdy, part23Texts } from '../site/js/forms/f2555-text.js';

const isJsc = typeof read === 'function' && typeof process === 'undefined';
const fs = isJsc ? null : await import('node:fs');
const out = (s) => (isJsc ? print(s) : console.log(s));
let failures = 0;
function check(name, cond, detail) {
  if (cond) out('PASS ' + name); else { failures++; out('FAIL ' + name + (detail ? ': ' + detail : '')); }
}
const text = (p) => { for (const pre of ['', '../']) { try { return isJsc ? read(pre + p) : fs.readFileSync(pre + p, 'utf8'); } catch (e) { /* next */ } } throw new Error('Cannot read ' + p); };
const maps = JSON.parse(text('site/data/form-maps.json'));

check('mdy: ISO to month/day/year', mdy('2026-03-02') === '03/02/2026');
const days = ['2026-03-04', '2026-03-02', '2026-03-03', '2026-03-03', '2026-12-31', '2027-01-01'];
const trips = usTrips(days);
check('usTrips: consecutive days join (also across New Year), duplicates drop', JSON.stringify(trips) === JSON.stringify([{ from: '2026-03-02', to: '2026-03-04' }, { from: '2026-12-31', to: '2027-01-01' }]), JSON.stringify(trips));
check('usTrips: month and leap-day boundaries join', usTrips(['2026-02-28', '2026-03-01']).length === 1 && usTrips(['2026-02-27', '2026-03-01']).length === 2);
check('usTrips: nothing in, nothing out', usTrips([]).length === 0 && usTrips(undefined).length === 0);

const base = { citizenship: 'citizen', year: 2026, days: ['2026-03-02', '2026-03-03', '2026-09-10'] };
const ppt = part23Texts({ ...base, test: 'ppt' });
check('ppt: period, country, citizenship and the US trips (arrived and left dates)', ppt['16.from'] === '01/01/2026' && ppt['16.through'] === '12/31/2026' && ppt['17'] === 'Israel' && ppt['7'] === 'United States' && ppt['18.1.a'] === 'United States' && ppt['18.1.b'] === '03/02/2026' && ppt['18.1.c'] === '03/03/2026' && ppt['18.2.b'] === '09/10/2026' && ppt['18.2.c'] === '09/10/2026', JSON.stringify(ppt));
check('ppt: no US trips writes the 12-month sentence in the first row', part23Texts({ ...base, test: 'ppt', days: [] })['18.1.a'].startsWith('Physically present in a foreign country'));
check('ppt: more than 4 trips fills the first 4 only', Object.keys(part23Texts({ ...base, test: 'ppt', days: ['2026-01-01', '2026-02-01', '2026-03-01', '2026-04-01', '2026-05-01'] })).filter((k) => k.endsWith('.a') && k.startsWith('18.')).length === 4);
const bfr = part23Texts({ ...base, test: 'bfr' });
check('bfr: line 14 rows hold the trip dates; no Part III lines', bfr['14.1.a'] === '03/02/2026' && bfr['14.1.b'] === '03/03/2026' && bfr['14.2.a'] === '09/10/2026' && !('16.from' in bfr) && !('17' in bfr));
check('bfr: line 10 (date residence began) is never invented', !Object.keys(bfr).some((k) => k.startsWith('10')));
check('a green card holder gets no citizenship text (the country is not asked)', !('7' in part23Texts({ ...base, citizenship: 'greencard-treaty', test: 'ppt' })));
check('no info, no tax-home test: nothing', Object.keys(part23Texts(undefined)).length === 0 && !('17' in part23Texts({ ...base, test: 'none' })));
const keys = new Set([...Object.keys(ppt), ...Object.keys(bfr), ...Object.keys(part23Texts({ ...base, test: 'ppt', days: [] }))]);
check('every key the module can write has a field in the map', [...keys].every((k) => maps.f2555.strings[k]), [...keys].filter((k) => !maps.f2555.strings[k]).join(','));
check('the long sentence field is set in the small font', maps.f2555.smallStrings.includes('18.1.a'));
if (failures) { out(failures + ' FAILED'); if (typeof process !== 'undefined') process.exit(1); } else out('ALL PASS');
