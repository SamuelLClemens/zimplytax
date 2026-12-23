"""ZT-A2 proof: every screen in English and in Hebrew (right to left) at 375 and 1440 px.
For each language, width and screen it records the visible words (page text plus aria-label, alt, placeholder, title
and the page title) and checks: no sideways scroll, no element sticking out of the window, the page direction.
The English words can be compared between two site folders (before and after a change):
  python3 -I scripts/verify_i18n.py <site_dir> <out_dir> [--shots]
  python3 -I scripts/verify_i18n.py --compare <out_dir_before> <out_dir_after>
Fictional answers only. Needs the tool sandbox off and a quiet machine (read uptime first)."""
import atexit, json, subprocess, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from cdp import start_chrome, stop_chrome, free_port, wait_http

if sys.argv[1] == "--compare":
    import re
    norm = lambda d: {k: re.sub(r"version [0-9a-f]{8,10}", "version RELEASE", v) for k, v in d.items()}   # the release id changes on purpose
    a, b = (norm(json.loads((Path(p) / "words-en.json").read_text())) for p in sys.argv[2:4])
    diff = [k for k in sorted(set(a) | set(b)) if a.get(k) != b.get(k)]
    print(f"English words compared: {len(a)} records before, {len(b)} after, {len(diff)} differ")
    for k in diff[:40]:
        print("  DIFF", k, "\n    before:", repr(a.get(k))[:300], "\n    after: ", repr(b.get(k))[:300])
    sys.exit(1 if diff else 0)

SITE, OUT = Path(sys.argv[1]).resolve(), Path(sys.argv[2])
SHOTS = "--shots" in sys.argv
OUT.mkdir(parents=True, exist_ok=True)
(OUT / "shots").mkdir(exist_ok=True)


port = free_port()
BASE = f"http://127.0.0.1:{port}/"
# the real Cloudflare Pages headers (CSP included) are applied, as in every other proof
server = subprocess.Popen([sys.executable, "-I", str(Path(__file__).resolve().parent / "headers_server.py"), str(port), str(SITE), str(SITE / "_headers")],
                          stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
atexit.register(server.terminate)
wait_http(BASE)
chrome, prof, own, c = start_chrome(extra=["--disable-background-networking", "--disable-component-update", "--no-pings"])
atexit.register(stop_chrome, chrome, prof, own)   # closed on any exit, error included

SEED = """(async (extra) => {
  const A = await import('./js/lib/answers.js'), I = await import('./js/lib/interview.js');
  const T = Object.assign({ status: 'single', taxpayerAge65: false, taxpayerBlind: false, canBeClaimedAsDependent: false, qualifyingChildren: 0,
    otherDependents: 0, wages: 120000, federalWithholding: 5000, socialSecurityTaxWithheld: 7440, medicareTaxWithheld: 1740, medicareWages: 120000, qualifiedTipsOrOvertime: false, citizenship: 'citizen',
    taxableInterest: 0, estimatedTaxPayments: 0, otherIncome: false, taxHomeForeign: true, test: 'bfr', qualifyingDays: 365, totalWorkdays: 250,
    usWorkdays: 0, claimHousing: false, israeliTax: 0, ftcCarryover: 0, lastState: 'other', foreignTrust: false, usDays: ['2026-03-02', '2026-03-03'], travelDaysLost: 0,
    accounts: [{ name: 'Example Bank', country: 'Israel', maxBalance: 18000 }] }, extra);
  const g = await A.loadGraph(); let n = 0;
  for (;;) { const q = I.firstUnanswered(g, A.getAnswers()); if (!q || n++ > 120) break;
    let v = T[q.id];
    if (v === undefined) v = q.type === 'yesno' ? false : q.type === 'choice' ? q.options[0].value : q.type === 'money' || q.type === 'count' ? 0 : q.type === 'calendar' ? [] : q.type === 'accounts' ? [] : q.type === 'date' ? '2025-07-01' : true;
    A.setAnswer(q.id, v); }
  return 'ok';
})"""
COUPLE = {"status": "mfj", "spouseAge65": False, "spouseBlind": False, "spouseOtherIncome": False, "spouseValidSsn": True, "spouseHasW2": True,
          "sp_wages": 60000, "sp_federalWithholding": 3000, "sp_socialSecurityTaxWithheld": 3720, "sp_medicareTaxWithheld": 870, "sp_medicareWages": 60000,
          "sp_taxHomeForeign": True, "sp_citizenship": "citizen", "sp_test": "bfr", "sp_qualifyingDays": 365, "sp_totalWorkdays": 250, "sp_usWorkdays": 0, "israeliTax": 30000, "sp_israeliTax": 15000}
OWE = {"taxHomeForeign": False, "wages": 90000, "federalWithholding": 1000, "israeliTax": 0, "accounts": [{"name": "Example Bank", "country": "Israel", "maxBalance": 4000}]}

WORDS = """(() => { const out = [document.title, document.documentElement.lang + '|' + document.documentElement.dir, document.body.innerText];
  for (const e of document.querySelectorAll('[aria-label],[alt],[placeholder],[title],[aria-valuetext]')) {
    if (e.closest('.confetti')) continue;
    for (const a of ['aria-label', 'alt', 'placeholder', 'title', 'aria-valuetext']) if (e.hasAttribute(a)) out.push(a + '=' + e.getAttribute(a)); }
  return out.join('\\n'); })()"""
OVER = """((w) => { const bad = [];
  for (const e of document.querySelectorAll('body *')) {
    if (e.closest('.skip, .confetti, .sr-only, [hidden], .update, noscript') || e.classList.contains('skip')) continue;
    const r = e.getBoundingClientRect(); if (!r.width || !r.height) continue;
    const cs = getComputedStyle(e); if (cs.position === 'fixed' || cs.visibility === 'hidden') continue;
    if (r.left < -1 || r.right > w + 1) bad.push((e.className || e.tagName) + ' ' + Math.round(r.left) + '..' + Math.round(r.right)); }
  return JSON.stringify({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, bad: bad.slice(0, 6), n: bad.length }); })"""

results, words = [], {}


def ok(name, cond, detail=""):
    results.append((name, bool(cond), detail))
    if not cond: print("FAIL", name, detail, flush=True)


def settle(h):
    c.value(f"location.hash={json.dumps(h)}"); c.sleep(150)
    c.wait_for("document.getElementById('view').dataset.route === location.hash", 60)   # drawn FOR this address: screens load on demand
    for _ in range(60):
        if c.value("!!document.querySelector('#view h1, #view .w2')"): break
        c.sleep(150)
    c.sleep(250)


def shot_jpeg(path, w, hgt):
    import base64
    d = c.call("Page.captureScreenshot", format="jpeg", quality=55, clip={"x": 0, "y": 0, "width": w, "height": hgt, "scale": 1})["data"]
    Path(path).write_bytes(base64.b64decode(d))


def record(lang, w, hgt, name, shot=False):
    key = f"{lang}|{w}|{name}"
    words[key] = c.value(WORDS)
    o = json.loads(c.value(f"({OVER})({w})"))
    ok(f"{key}: no sideways scroll", o["sw"] <= w and o["cw"] <= w, o)
    ok(f"{key}: nothing outside the window", o["n"] == 0, o["bad"])
    if SHOTS and shot: shot_jpeg(OUT / "shots" / f"{lang}-{w}-{name}.jpg", w, hgt)


QS_SHOT = {"status", "spouseBlind", "wages", "usDays", "taxHomeForeign", "periodStart", "accounts", "israeliTax", "stateNote"}

for lang in ("en", "he"):
    for w, hgt, mobile in ((1440, 900, False), (375, 812, True)):
        c.call("Emulation.setDeviceMetricsOverride", width=w, height=hgt, deviceScaleFactor=1, mobile=mobile)
        c.call("Page.navigate", url=BASE + f"?lang={lang}"); c.sleep(1500)
        ok(f"{lang}|{w}: html dir", c.value("document.documentElement.dir") == ("rtl" if lang == "he" else "ltr"), c.value("document.documentElement.dir"))
        for name, hsh in (("welcome", "#/"), ("privacy", "#/privacy"), ("disclaimer", "#/disclaimer"), ("notfound", "#/nowhere")):
            settle(hsh); record(lang, w, hgt, name, True)
        # question screens, all of them: every showIf is switched off on the shared graph so each one renders
        c.value("(async () => { const A = await import('./js/lib/answers.js'); const g = await A.loadGraph(); window.__q = g.questions.map(q => q.id); g.questions.forEach(q => { q.showIf = []; }); return 1; })()", wait=True)
        for qid in c.value("window.__q"):
            settle("#/interview/" + qid); record(lang, w, hgt, "q-" + qid, qid in QS_SHOT)
        settle("#/w2?new=1"); record(lang, w, hgt, "w2-start", True)
        settle("#/save"); record(lang, w, hgt, "save", True)
        # failure screen
        c.value("""(async () => { const F = await import('./js/screens/failed.js'); const v = document.querySelector('#view'); v.replaceChildren(F.failed(new Error('x'), 'load', { retry: () => {}, back: { href: '#/review', text: 'Back' } })); return 1; })()""", wait=True)
        c.sleep(200); record(lang, w, hgt, "failed", True)
        # results: single, couple, owe, review, forms
        for tag, extra in (("single", {}), ("couple", COUPLE), ("owe", OWE)):
            c.call("Page.navigate", url=BASE + f"?lang={lang}"); c.sleep(1500)
            ok(f"{lang}|{w}|{tag}: seed", c.value(f"({SEED})({json.dumps(extra)})", wait=True) == "ok")
            settle("#/review"); record(lang, w, hgt, "review-" + tag, tag == "single")
            settle("#/result"); record(lang, w, hgt, "result-" + tag, True)
            if tag == "couple" or tag == "owe":
                settle("#/forms")
                c.wait_for("!!document.querySelector('#view a[download]') || /could not make/i.test(document.querySelector('#view').innerText) || document.querySelector('#view').innerText.includes('לא הצלחתי')", 90)
                record(lang, w, hgt, "forms-" + tag, tag == "owe")
        # the first question and a filled calendar screen (days chosen)
        settle("#/interview/usDays"); record(lang, w, hgt, "calendar-filled", True)

(OUT / "words-en.json").write_text(json.dumps({k: v for k, v in words.items() if k.startswith("en|")}, ensure_ascii=False, indent=1))
(OUT / "words-he.json").write_text(json.dumps({k: v for k, v in words.items() if k.startswith("he|")}, ensure_ascii=False, indent=1))
failed = [r for r in results if not r[1]]
(OUT / "results.json").write_text(json.dumps({"checks": len(results), "failed": [[a, str(b)] for a, _, b in failed]}, ensure_ascii=False, indent=1))
print(f"{len(results) - len(failed)} of {len(results)} checks pass; {len(words)} screens recorded")
sys.exit(1 if failed else 0)
