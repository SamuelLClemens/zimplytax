// ZT-SCOPE: the findings list is the only source for warnings. Run: jsc -m scripts/test_findings.js (node in CI).
const node = typeof process !== 'undefined' && process.versions && process.versions.node;
const fs = node ? await import('node:fs') : null;
const readText = node ? (p) => fs.readFileSync(p, 'utf8') : (p) => readFile(p);
const out = node ? (s) => console.log(s) : (s) => print(s);
const root = '../';
const { ROWS, LEVELS, BOXES, BLANK, listFindings } = await import(root + 'site/js/lib/findings.js');
const { blankLines } = await import(root + 'site/js/forms/select.js');

let failures = 0;
const check = (name, ok, detail = '') => { if (!ok) { failures += 1; out('FAIL ' + name + ' ' + detail); } else out('ok   ' + name); };

const graph = JSON.parse(readText('site/data/interview.json'));
const en = JSON.parse(readText('site/data/i18n/en.json'));
const he = JSON.parse(readText('site/data/i18n/he.json'));
const ids = new Set(graph.questions.map((q) => q.id));

// Every code any engine file can raise has a row, with the engine's level where it matters.
const codes = new Map();
for (const file of ['federal', 'feie', 'ftc', 'optimize']) {
  const src = readText('site/js/tax/' + file + '.js');
  for (const m of src.matchAll(/^\s+([A-Z0-9_]{8,}): '(review|info|estimated)'/gm)) codes.set(m[1], m[2]);
  for (const m of src.matchAll(/code: '([A-Z0-9_]+)', level: '(\w+)'/g)) codes.set(m[1], m[2]);
  for (const m of src.matchAll(/(?:addFlag|flag)\(\w+(?:\.flags)?, '([A-Z0-9_]+)'/g)) if (!codes.has(m[1])) codes.set(m[1], 'unknown');
  for (const m of src.matchAll(/'(SPOUSE_RESIDENCY_UNCLEAR|HOUSING_SHARED_NOT_SPLIT)'/g)) codes.set(m[1], 'review');
}
check('the scan finds the flags of federal.js and the others', codes.size >= 38, String(codes.size));
check('every flag code has a row', [...codes.keys()].every((c) => ROWS[c]), [...codes.keys()].filter((c) => !ROWS[c]).join(' '));
check('no row without a flag', Object.keys(ROWS).every((c) => codes.has(c)), Object.keys(ROWS).filter((c) => !codes.has(c)).join(' '));
const shown = [...codes].filter(([, level]) => level === 'review').map(([c]) => c);
check('every review flag is shown as stop or look', shown.every((c) => ['stop', 'look'].includes(ROWS[c].box)), shown.filter((c) => !['stop', 'look'].includes(ROWS[c].box)).join(' '));
check('every estimated flag is shown', [...codes].filter(([, l]) => l === 'estimated').every(([c]) => ROWS[c].box === 'estimated'));
check('every level and box is known', Object.values(ROWS).every((r) => LEVELS[r.level] && (r.box === null || BOXES.includes(r.box))));
check('owner decision: no level blocks printing', Object.values(LEVELS).every((l) => l.blocksPrint === false));

// Every text exists in both languages; every fix is a real question.
const keys = [...Object.entries(ROWS).filter(([, r]) => r.box).map(([c]) => 'flag.' + c), ...BLANK.map((b) => b.key),
  'q.stateNote.body', 'result.fbarText', 'forms.f8938.need', 'find.stop.title', 'find.stop.next', 'find.missing.title', 'find.answers',
  'find.none', 'find.who.you', 'find.who.spouse', 'find.blocked', 'result.look', 'result.estimated', 'result.estimatedNote', 'result.fbarTitle', 'forms.blankTitle', 'failed.retry'];
for (const [name, d] of [['en', en], ['he', he]]) {
  const missing = keys.filter((k) => !(k in d) && !(k.startsWith('q.') && graph.questions.some((q) => 'q.' + q.id + '.body' === k && q.body)));
  check('all finding texts exist in ' + name, missing.length === 0, missing.join(' '));
}
check('every fix names a question', Object.values(ROWS).every((r) => !r.fix || ids.has(r.fix)), Object.values(ROWS).filter((r) => r.fix && !ids.has(r.fix)).map((r) => r.fix).join(' '));

// The form lines left blank are unchanged.
check('blank lines come from the list', JSON.stringify(blankLines([{ code: 'EIC_NOT_COMPUTED' }, { code: 'SCHEDULE_1A_NOT_COMPUTED' }, { code: 'MEALS_LODGING_NOT_COMPUTED' }, { code: 'DEPENDENT_FILER' }])) === '["27a","13a","25"]');

// Listing.
const flag = (code) => ({ code, level: 'review' });
const answers = { status: 'mfj', spouseHasW2: true, otherIncome: true, spouseOtherIncome: true, taxHomeForeign: true, sp_taxHomeForeign: true, citizenship: 'citizen', sp_citizenship: 'citizen', usDays: [] };
const option = { result: { flags: [flag('MEDICARE_WITHHOLDING_MISMATCH'), flag('OTHER_INCOME_NOT_COMPUTED'), flag('MFJ_SPOUSE_OTHER_INCOME_NOT_COMPUTED')] },
  form2555: { flags: [flag('NO_TEST_MET')] }, spouseForm2555: { flags: [flag('NO_TEST_MET')] } };
const list = listFindings({ option, answers, graph, fbar: { required: true, total: 18000 }, f8938: { verdict: 'ok' }, formIds: ['f2555', 'f1116'] });
const got = (id, who = null) => list.find((f) => f.id === id && f.who === who);
check('stop comes first', list[0].box === 'stop' && list.findIndex((f) => f.box === 'look') > list.findLastIndex((f) => f.box === 'stop'));
check('both people get their own line, the spouse line opens the sp_ question', got('NO_TEST_MET', 'you') && got('NO_TEST_MET', 'spouse') && got('NO_TEST_MET', 'you').fix === 'test' && got('NO_TEST_MET', 'spouse').fix === 'sp_test', JSON.stringify([got('NO_TEST_MET', 'you'), got('NO_TEST_MET', 'spouse')]));
check('the spouse income line opens the spouse question', got('MFJ_SPOUSE_OTHER_INCOME_NOT_COMPUTED').fix === 'spouseOtherIncome');
check('blank items follow the forms in the file', got('forms.blank.3') && got('forms.blank.5') && !got('forms.blank.4') && !got('forms.blank.6'));
check('the FBAR line carries its total', got('FBAR').params.amount === 18000);
const after = listFindings({ option: { result: { flags: [] } }, answers: { ...answers, otherIncome: false }, graph, fbar: { required: false }, formIds: [] });
check('a finding goes when the answer changes', !after.some((f) => f.id === 'OTHER_INCOME_NOT_COMPUTED' || f.id === 'FBAR'));
check('no option, no crash and no findings', listFindings({ option: null, answers: {}, graph, formIds: [] }).length === 0);
const hiddenFix = listFindings({ option: { result: { flags: [flag('HOUSING_SHARED_NOT_SPLIT')] } }, answers: {}, graph, formIds: [] });
check('no link to a hidden question', hiddenFix.find((f) => f.id === 'HOUSING_SHARED_NOT_SPLIT').fix === null);
const unknown = listFindings({ option: { result: { flags: [flag('SOMETHING_NEW_HERE')] } }, answers: {}, graph, formIds: [] });
check('an unknown code is never dropped', unknown.some((f) => f.id === 'SOMETHING_NEW_HERE' && f.box === 'look'));
const all = listFindings({ option: { result: { flags: Object.keys(ROWS).map(flag) } }, answers, graph, fbar: { required: true, total: 1 }, f8938: { verdict: 'check', yearEnd: 1, anyTime: 2 }, formIds: [] });
check('twenty and more findings are all listed', all.filter((f) => f.box === 'stop' || f.box === 'look').length >= 20, String(all.length));

// Form 8960 warnings sit with the stops, above the total.
const niit = listFindings({ option: { result: { flags: ['NIIT_NOT_COMPUTED', 'NIIT_NOT_COMPUTED_SPOUSE', 'NIIT_SPOUSE_ASSUMED_US'].map(flag) } }, answers, graph, formIds: [] });
const row = (id) => niit.find((f) => f.id === id);
check('the three NIIT warnings are stops', niit.filter((f) => f.id.startsWith('NIIT_') && f.box === 'stop').length === 3);
check('spouse-only other income opens the spouse question', row('NIIT_NOT_COMPUTED_SPOUSE').fix === 'spouseOtherIncome' && row('NIIT_NOT_COMPUTED').fix === 'otherIncome');
check('the not-computed texts say the 3.8% tax is not included', ['flag.NIIT_NOT_COMPUTED', 'flag.NIIT_NOT_COMPUTED_SPOUSE'].every((k) => en[k].includes('do not include the 3.8%') && he[k].includes('3.8%')));

// The stock option warning has its own box, drawn beside the total on the result and forms screens.
const iso = listFindings({ option: { result: { flags: [flag('AMT_OPTIONS_NOT_ASKED')] } }, answers, graph, formIds: [] });
check('the stock option warning sits beside the total, not with the stops', iso.some((f) => f.id === 'AMT_OPTIONS_NOT_ASKED' && f.box === 'total'), JSON.stringify(iso));
check('its text says it is not in the total, in both languages', en['flag.AMT_OPTIONS_NOT_ASKED'].includes('not in this total') && !!he['flag.AMT_OPTIONS_NOT_ASKED']);

out(failures === 0 ? 'ALL PASS' : failures + ' FAILED');
if (node && failures) process.exitCode = 1;
