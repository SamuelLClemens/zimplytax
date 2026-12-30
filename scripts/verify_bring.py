"""ZT-DIV-1 proof: "yes" to other income asks which kinds, and one page lists the papers to bring to a professional.
An invented couple with an old save (yes for both, no lists) at 375 and 1440 px in English and 375 px in Hebrew. Checks:
the old answers stay, both stops show at once and only the two lists are open; an empty list is refused; ticks by tap are kept and named on the
check screen; the stop stays and leads to the page; one card per ticked kind and person, no name and no amount; taps
44 px, no sideways scroll, readable in light and dark; the printed page holds every card and no button; the page
answers offline; a "no" empties the page; every request stays on this address; no console error.
Usage: python3 -I scripts/verify_bring.py <site_dir> <out_dir>   (needs the tool sandbox off)"""
import base64, json, subprocess, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from cdp import start_chrome, stop_chrome, free_port, wait_http, shot

ROOT = Path(__file__).resolve().parent.parent
SITE, OUT = Path(sys.argv[1]).resolve(), Path(sys.argv[2])
OUT.mkdir(parents=True, exist_ok=True)
WORDS = {l: json.loads((SITE / "data" / "i18n" / f"{l}.json").read_text(encoding="utf-8")) for l in ("en", "he")}
port = free_port()
BASE = f"http://127.0.0.1:{port}/"
server = subprocess.Popen([sys.executable, "-I", str(ROOT / "scripts" / "headers_server.py"), str(port), str(SITE)],
                          stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
wait_http(BASE)
chrome, prof, own, c = start_chrome()
results = []
def ok(name, cond, detail=""):
    results.append(bool(cond))
    print(("ok   " if cond else "FAIL ") + name + ("" if cond else "  [" + str(detail)[:600] + "]"), flush=True)

OLD = {"status": "mfj", "taxpayerAge65": False, "taxpayerBlind": False, "spouseAge65": False, "spouseBlind": False, "spouseValidSsn": True,
       "spouseHasW2": False, "spouseOtherIncome": True, "canBeClaimedAsDependent": False, "qualifyingChildren": 0, "otherDependents": 0,
       "wages": 120000, "federalWithholding": 5000, "socialSecurityTaxWithheld": 7440, "medicareTaxWithheld": 1740, "medicareWages": 120000,
       "qualifiedTipsOrOvertime": False, "taxableInterest": 0, "estimatedTaxPayments": 0, "otherIncome": True, "taxHomeForeign": True,
       "citizenship": "citizen", "test": "bfr", "qualifyingDays": 365, "usDays": [], "travelDaysLost": 0, "totalWorkdays": 250, "usWorkdays": 0,
       "claimHousing": False, "israeliTax": 9000, "ftcCarryover": 0, "accounts": [], "foreignTrust": False, "lastState": "other"}
KINDS = ["dividends", "sales", "israeliFund", "rent", "business", "pension", "company", "other", "unsure"]
VIEW = "!!document.querySelector('#view h1, #view h2')"
def ev(js): return c.value(js, wait=True)
def to(hash_, ready):
    ev(f"location.hash = {json.dumps(hash_)}")
    if not c.wait_for(ready, 30): ok(f"{hash_} opens", False, ev("location.hash + ' ' + document.getElementById('view').innerText.slice(0, 200)"))
    ev("new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))")
def answers(): return json.loads(ev("import('./js/lib/answers.js').then(a => JSON.stringify(a.getAnswers()))"))
def open_ids(): return json.loads(ev("""Promise.all([import('./js/lib/answers.js'), import('./js/lib/interview.js')]).then(async ([a, i]) => {
    const g = await a.loadGraph(), v = a.getAnswers(); return JSON.stringify(i.visibleQuestions(g, v).filter(q => !i.isAnswered(q, v)).map(q => q.id)); })"""))
STOPS = ["MFJ_SPOUSE_OTHER_INCOME_NOT_COMPUTED", "OTHER_INCOME_NOT_COMPUTED"]
def stops():
    # The names of the stops in the red box, which carries one link to the page for all of them. No link: no stop counts.
    return sorted(ev("(() => { const b = document.querySelector('#view .stop-box'); return b && b.querySelectorAll('[data-bring]').length === 1 ? [...b.querySelectorAll('[data-finding]')].map(li => li.dataset.finding) : []; })()"))
def tick(kinds):
    for k in kinds: ev(f"document.querySelector('#view input[type=checkbox][value={k}]').closest('label').click()")
SUBMIT = "document.querySelector('#view form').requestSubmit()"
LOOK = """(() => { const v = document.getElementById('view'), rgb = (s) => (s.match(/[\\d.]+/g) || []).map(Number);
  const lum = (k) => { const f = k.slice(0, 3).map((x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; };
  const back = (e) => { for (; e; e = e.parentElement) { const k = rgb(getComputedStyle(e).backgroundColor); if (k.length === 3 || k[3] > 0) return k; } return [255, 255, 255]; };
  const ratio = (e) => { const [x, y] = [lum(rgb(getComputedStyle(e).color)), lum(back(e))].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  return JSON.stringify({ sw: document.documentElement.scrollWidth, text: v.innerText,
    lists: [...v.querySelectorAll('[data-list]')].map((s) => [s.dataset.list, [...s.querySelectorAll('[data-kind]')].map((k) => k.dataset.kind)]),
    small: [...v.querySelectorAll('a, button, label.choice')].filter((e) => e.offsetParent && e.getBoundingClientRect().height < 44).map((e) => e.textContent.trim().slice(0, 30)),
    faint: [...v.querySelectorAll('h1, h2, h3, h4, p, li, .choice span')].filter((e) => ratio(e) < 4.5).map((e) => e.textContent.slice(0, 30)),
    filled: [...v.querySelectorAll('.btn:not(.ghost)')].filter((e) => e.offsetParent).length }); })()"""
def look(tag, name, w, hgt, mobile):
    for mode in ("light", "dark"):
        c.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-color-scheme", "value": mode}])
        ev("new Promise(r => setTimeout(r, 250))")
        s = json.loads(ev(LOOK))
        ok(f"{tag} {mode}: {name} fits, taps 44 px, words readable", s["sw"] <= w and not s["small"] and not s["faint"], (s["sw"], s["small"], s["faint"]))
        full = max(hgt, ev("document.documentElement.scrollHeight"))
        c.call("Emulation.setDeviceMetricsOverride", width=w, height=full, deviceScaleFactor=1, mobile=mobile)
        ev("new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))")
        shot(c, OUT / f"{name}-{tag.replace(' ', '-')}-{mode}.png", w, full)
        c.call("Emulation.setDeviceMetricsOverride", width=w, height=hgt, deviceScaleFactor=1, mobile=mobile)
    c.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-color-scheme", "value": "light"}])
    return s

try:
    for m in ("Runtime", "Log", "Page", "Network"): c.call(m + ".enable")
    for w, hgt, mobile, lang in ((375, 812, True, "en"), (1440, 900, False, "en"), (375, 812, True, "he")):
        tag, words = f"{lang} {w}", WORDS[lang]
        c.call("Emulation.setDeviceMetricsOverride", width=w, height=hgt, deviceScaleFactor=1, mobile=mobile)
        c.go(BASE + f"?lang={lang}&p=bring{w}", ready=VIEW)
        ev(f"(async () => {{ const a = await import('./js/lib/answers.js'); await a.loadGraph(); for (const [k, v] of Object.entries({json.dumps(OLD)})) a.setAnswer(k, v); return 1; }})()")
        ok(f"{tag}: an old save with yes leaves only the two lists open", open_ids() == ["spouseOtherIncomeKinds", "otherIncomeKinds"], open_ids())
        for screen in ("review", "result", "forms"):
            to("#/" + screen, "document.getElementById('view').dataset.route === '#/%s' && !!document.querySelector('#view .stop-box')" % screen)
            ok(f"{tag}: with the lists still open, {screen} already shows both stops", set(STOPS) <= set(stops()), stops())
        look(tag, "old-save", w, hgt, mobile)
        to("#/bring", "!!document.querySelector('#view .bring')")
        ok(f"{tag}: the page says so while nothing is ticked", ev("document.getElementById('view').innerText").count(words["bring.open"]) == 2)
        for qid, kinds in (("otherIncomeKinds", ["rent", "dividends"]), ("spouseOtherIncomeKinds", KINDS)):
            to(f"#/interview/{qid}?edit=1", f"location.hash.includes('{qid}') && document.querySelectorAll('#view input[type=checkbox]').length === 9")
            ev(SUBMIT); ev("new Promise(r => setTimeout(r, 150))")
            ok(f"{tag}: {qid} with no tick is refused in words", words["v.pickSome"] in ev("document.getElementById('view').innerText") and qid in ev("location.hash") and qid not in answers())
            tick(kinds)
            ok(f"{tag}: {qid} a tick clears the refusal", words["v.pickSome"] not in ev("document.getElementById('view').innerText"))
            if qid == "otherIncomeKinds": look(tag, "list", w, hgt, mobile)
            ev(SUBMIT); c.wait_for(f"!location.hash.includes('/{qid}')", 15)
            ok(f"{tag}: {qid} keeps the ticks", answers().get(qid) == [k for k in KINDS if k in kinds], answers().get(qid))
        now = answers()
        ok(f"{tag}: every old answer is unchanged and nothing is open", all(now.get(k) == v for k, v in OLD.items()) and open_ids() == [], open_ids())
        to("#/review", "!!document.querySelector('#view [data-bring]')")
        ok(f"{tag}: the check screen names the kinds", ", ".join([words["q.otherIncomeKinds.o.dividends"], words["q.otherIncomeKinds.o.rent"]]) in ev("document.getElementById('view').innerText"))
        for screen in ("result", "forms"):
            to("#/" + screen, "document.getElementById('view').dataset.route === '#/%s' && !!document.querySelector('#view .stop-box [data-bring]')" % screen)
            ok(f"{tag}: both stops stay on {screen} and lead to the page", set(STOPS) <= set(stops()), stops())
        ev("document.querySelector('#view .stop-box [data-bring]').click()"); c.wait_for("!!document.querySelector('#view .bring .panel')", 20)
        s = look(tag, "page", w, hgt, mobile)
        ok(f"{tag}: one card per ticked kind and person, in list order", s["lists"] == [["otherIncomeKinds", ["dividends", "rent"]], ["spouseOtherIncomeKinds", KINDS]], s["lists"])
        ok(f"{tag}: one filled button, no amount and no missing word", s["filled"] == 1 and "120" not in s["text"] and "$" not in s["text"] and "bring." not in s["text"], s["filled"])
        ok(f"{tag}: every card says it is not worked out", s["text"].count(words["bring.notYet"]) == 11, s["text"].count(words["bring.notYet"]))
        ok(f"{tag}: the print button prints", ev("(() => { let n = 0; window.print = () => { n++; }; document.getElementById('print-page').click(); return n; })()") == 1)
        for leave, how in ((SUBMIT, "Next"), ("document.querySelector('#view form .link-row a').click()", "Cancel")):
            ev("document.querySelector('#view [data-list=otherIncomeKinds] a').click()")
            c.wait_for("location.hash.includes('/otherIncomeKinds') && document.querySelectorAll('#view input[type=checkbox]:checked').length === 2", 20)
            ev(leave); c.wait_for("!!document.querySelector('#view .bring .panel')", 20)
            ok(f"{tag}: a change opened on the page returns to it with {how}", ev("location.hash") == "#/bring" and answers().get("otherIncomeKinds") == ["dividends", "rent"], ev("location.hash"))
        c.call("Emulation.setEmulatedMedia", media="print")
        p = json.loads(ev("""JSON.stringify({ shown: [...document.querySelectorAll('#view a, #view button, .top, .foot')].filter((e) => e.getClientRects().length).map((e) => e.className || e.tagName),
            cards: [...document.querySelectorAll('.bring .panel')].filter((e) => e.getClientRects().length).length, practice: !!document.querySelector('.practice').getClientRects().length })"""))
        ok(f"{tag}: print shows all 11 cards and the practice line, no button, link or menu", p == {"shown": [], "cards": 11, "practice": True}, p)
        (OUT / f"print-{lang}-{w}.pdf").write_bytes(base64.b64decode(c.call("Page.printToPDF", printBackground=False)["data"]))
        c.call("Emulation.setEmulatedMedia", media="")
        ev("import('./js/lib/answers.js').then(a => { a.setAnswer('otherIncome', false); a.setAnswer('spouseOtherIncome', false); })")
        to("#/review", "location.hash === '#/review'"); to("#/bring", "!!document.querySelector('#view .bring')")
        ok(f"{tag}: after a no the page is empty and the ticks are not lost", words["bring.none"] in ev("document.getElementById('view').innerText") and answers().get("otherIncomeKinds") == ["dividends", "rent"])
    # Going back keeps the ticks, and taking every tick away before "save and continue later" is kept too.
    ev(f"import('./js/lib/answers.js').then(a => {{ for (const [k, v] of Object.entries({json.dumps({**OLD, 'otherIncomeKinds': ['rent']})})) a.setAnswer(k, v); }})")
    LIST = "location.hash.includes('otherIncomeKinds') && document.querySelectorAll('#view input[type=checkbox]').length === 9"
    to("#/interview/otherIncomeKinds", LIST); tick(["sales"])
    ev("[...document.querySelectorAll('#view .link-row a')].find(a => a.id !== 'save-later').click()"); c.wait_for("!location.hash.includes('otherIncomeKinds')", 15)
    ok("back keeps a new tick", answers().get("otherIncomeKinds") == ["sales", "rent"], answers().get("otherIncomeKinds"))
    to("#/interview/otherIncomeKinds", LIST); tick(["sales", "rent"])
    ev("document.getElementById('save-later').click()"); c.wait_for("location.hash.startsWith('#/save')", 15)
    ok("no tick left, then save later: the list is open again", answers().get("otherIncomeKinds") == [] and "otherIncomeKinds" in open_ids(), answers().get("otherIncomeKinds"))
    # Offline: the page is stored with the rest of the app.
    c.wait_for("navigator.serviceWorker && navigator.serviceWorker.ready.then(r => !!r.active)", 60)
    c.go(BASE + "?lang=en", ready=VIEW)
    c.call("Network.emulateNetworkConditions", offline=True, latency=0, downloadThroughput=-1, uploadThroughput=-1)
    server.terminate(); server.wait()
    c.go(BASE + "?lang=en#/bring", ready="!!document.querySelector('#view .bring h1')")
    ok("offline: the page opens with the server gone", ev("(document.querySelector('#view .bring h1') || {}).textContent") == WORDS["en"]["bring.title"])
    ev(f"import('./js/lib/answers.js').then(a => {{ for (const [k, v] of Object.entries({json.dumps({**OLD, 'otherIncomeKinds': KINDS})})) a.setAnswer(k, v); }})")
    to("#/review", "!!document.querySelector('#view .stop-box')"); to("#/bring", "!!document.querySelector('#view .bring .panel')")
    ok("offline: all nine cards are there", ev("document.querySelectorAll('#view .bring .panel').length") == 9, ev("document.querySelectorAll('#view .bring .panel').length"))
    urls = {e["params"]["request"]["url"] for e in c.events if e.get("method") == "Network.requestWillBeSent"}
    outside = sorted(u for u in urls if not u.startswith((BASE, "data:", "blob:")))
    ok(f"{len(urls)} requests, all on this address", urls and not outside, outside[:5])
    errors = [e for e in c.events if e.get("method") == "Runtime.exceptionThrown"]
    ok("no script error", not errors, errors)
    # The page itself fails to reach the stopped server in the offline part; every other error line counts.
    logged = [e["params"]["entry"] for e in c.events if e.get("method") == "Log.entryAdded" and e["params"]["entry"]["level"] == "error"]
    logged = [e for e in logged if e.get("source") != "network"] + [e for e in c.events if e.get("method") == "Runtime.consoleAPICalled" and e["params"]["type"] == "error"]
    ok("no console error, no blocked by the content rules", not logged, logged)
finally:
    stop_chrome(chrome, prof, own)
    server.terminate()
bad = results.count(False)
print("ALL PASS" if not bad else f"{bad} FAILED")
sys.exit(1 if bad else 0)
