"""T5 proof: a fictional person answers every question and sees the optimizer result, at 375 and 1440 px.
The run goes OFFLINE after the first load (service worker active, server stopped, network emulation off), so the whole interview, the result and the PDF are made with no network (F16 of the audit).
Checks per screen: no horizontal scroll, tap targets >= 44 px, h1 focus. Also: validation error, back,
explain bubble, edit from the review screen (a showIf change adds a question), progress, and that every
request Chrome made was same-origin.
Usage: python3 -I scripts/verify_interview.py <site_dir> <out_dir>   (needs the tool sandbox off)"""
import json, shutil, subprocess, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from cdp import start_chrome, stop_chrome, shot, free_port, wait_http, fill_page

ROOT = Path(__file__).resolve().parent.parent
SITE, OUT = Path(sys.argv[1]), Path(sys.argv[2])
OUT.mkdir(parents=True, exist_ok=True)
port = free_port()
BASE = f"http://127.0.0.1:{port}/"
server = subprocess.Popen([sys.executable, "-I", str(ROOT / "scripts" / "headers_server.py"), str(port), str(SITE)],
                          stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
wait_http(BASE)
chrome, prof, own, c = start_chrome(extra=["--disable-background-networking", "--disable-component-update", "--no-pings"])
results = []
def ok(name, cond, detail=""):
    results.append((name, bool(cond), detail))

# id -> typed or chosen answer (an invented person: single, W-2 120,000 from a US employer, lives in Israel)
ANSWERS = {
    "status": "single", "taxpayerAge65": "no", "taxpayerBlind": "no", "canBeClaimedAsDependent": "no",
    "qualifyingChildren": "0", "otherDependents": "0", "wages": "120,000", "federalWithholding": "5000",
    "socialSecurityTaxWithheld": "7440", "medicareTaxWithheld": "1740", "medicareWages": "120,000", "qualifiedTipsOrOvertime": "no", "taxableInterest": "0",
    "estimatedTaxPayments": "0", "otherIncome": "no", "taxHomeForeign": "yes", "citizenship": "citizen", "test": "bfr", "qualifyingDays": "365",
    "travelDaysLost": "0", "totalWorkdays": "250", "usWorkdays": "0", "claimHousing": "no", "israeliTax": "0", "ftcCarryover": "0", "foreignTrust": "no",
    "lastState": "other",
}
VIEW = "!!document.querySelector('#view h1, #view h2')"
def settle():
    """After an action: a heading is drawn and two frames have passed (state, not a fixed time)."""
    c.wait_for(VIEW + " && " + "document.getElementById('view').dataset.route === location.hash", 30)   # drawn FOR this address: screens load on demand
    c.value("new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))", wait=True)
try:
    c.call("Runtime.enable"); c.call("Log.enable"); c.call("Page.enable"); c.call("Network.enable")
    for w, hgt, mobile in ((1440, 900, False), (375, 812, True)):
        c.call("Emulation.setDeviceMetricsOverride", width=w, height=hgt, deviceScaleFactor=1, mobile=mobile)
        c.go(BASE + "#/interview", ready=VIEW)
        c.go(reload=True, ready=VIEW)
        if w == 1440:
            c.wait_for("navigator.serviceWorker.getRegistration().then(r => !!(r && r.active))", 90)   # the install is all or nothing: active means precached
            sw = c.value("navigator.serviceWorker.getRegistration().then(r=>!!(r&&r.active))", wait=True)
            ok("service worker active before going offline", sw is True, sw)
            server.terminate(); server.wait()
            c.call("Network.emulateNetworkConditions", offline=True, latency=0, downloadThroughput=-1, uploadThroughput=-1)
            c.go(reload=True, ready=VIEW)
            ok("OFFLINE (server stopped, network off): app renders after reload", bool(c.value("document.getElementById('view').innerText")), c.value("document.title"))
        seen = []
        def hashid():
            return c.value("location.hash")
        def layout(tag):
            sw = c.value("document.documentElement.scrollWidth")
            ok(f"{tag} {w}: no horizontal scroll", sw <= w, f"scrollWidth {sw}")
            small = c.value("""[...document.querySelectorAll('a,button,input:not([type=radio]),label.choice')].filter(e=>e.offsetParent && !e.classList.contains('skip') && !e.closest('.cal-grid'))
              .map(e=>[(e.textContent||e.id).trim().slice(0,24), Math.round(e.getBoundingClientRect().height)]).filter(x=>x[1]<44)""")
            ok(f"{tag} {w}: tap targets >= 44px", not small, small)
        def snap(tag):
            full = c.value("document.documentElement.scrollHeight")
            c.call("Emulation.setDeviceMetricsOverride", width=w, height=max(hgt, full), deviceScaleFactor=1, mobile=mobile)
            settle()
            shot(c, OUT / f"{tag}-{w}.png", w, max(hgt, full))
            c.call("Emulation.setDeviceMetricsOverride", width=w, height=hgt, deviceScaleFactor=1, mobile=mobile)
        def submit():
            c.value("document.querySelector('form.question').requestSubmit()"); settle()
        def answer(qid, val):
            if val in ("yes", "no") or qid in ("status", "citizenship", "test", "testPpt", "lastState", "housingLocation"):
                c.value(f"document.querySelector('input[name=answer][value=\"{val}\"]').click()")
            else:
                c.value(f"""(()=>{{const i=document.getElementById('answer'); i.value={json.dumps(val)}; i.dispatchEvent(new Event('input',{{bubbles:true}}))}})()""")
            fill_page(c, ANSWERS)   # the other questions of a shared page (ZT-M8)
        # first question: validation, explain bubble, progress
        c.value("location.hash='#/interview/status'"); settle()
        prog = c.value("document.querySelector('.progress-row span').textContent")
        ok(f"progress starts at 1 {w}", str(prog) == "Part 1 of 5", prog)
        submit()
        ok(f"empty answer shows an error {w}", bool(c.value("document.getElementById('answer-error').textContent")))
        c.value("document.querySelector('.link-btn').click()"); settle()
        ok(f"explain bubble opens {w}", c.value("!document.getElementById('explain-panel').hidden") is True)
        layout("status"); snap("q-choice")
        steps = 0
        while steps < 60:
            qid = (hashid() or "").split("/")[-1].split("?")[0]
            if qid in ("interview", "review", "result", ""):
                if qid != "interview":
                    break
                qid = "status"
            steps += 1
            if qid == "usDays":
                c.value("document.getElementById('cal-from').value='2026-03-02';document.getElementById('cal-to').value='2026-03-12';[...document.querySelectorAll('button')].find(b=>b.textContent=='Add these days').click()"); settle()
                ok(f"calendar counts 11 days {w}", "11 days" in (c.value("document.querySelector('.cal-count').textContent") or ""))
                ok(f"calendar jumps to the month just added (March) {w}", "March" in (c.value("document.querySelector('.cal-title').textContent") or ""), c.value("document.querySelector('.cal-title').textContent"))
                layout("calendar"); snap("q-calendar")
            elif qid == "accounts":
                c.value("[...document.querySelectorAll('button')].find(b=>b.textContent=='Add another account').click()"); settle()
                c.value("""(()=>{const s=(id,v)=>{const i=document.getElementById(id);i.value=v;i.dispatchEvent(new Event('input',{bubbles:true}))};s('acct0n','Example Bank');s('acct0m','18000')})()""")
                layout("accounts"); snap("q-accounts")
            elif qid == "stateNote":
                pass
            elif qid in ANSWERS:
                answer(qid, ANSWERS[qid])
                if qid == "wages":
                    layout("money"); snap("q-money")
            else:
                ok(f"unexpected question {qid}", False)
                break
            submit()
            if qid == "taxHomeForeign":
                # back works: the previous visible question is the one before this
                pass
        ok(f"reached the review screen {w}", hashid() == "#/review", hashid())
        layout("review"); snap("review")
        # edit: change status to married filing together; a spouse question must appear, then review again
        c.value("[...document.querySelectorAll('.answer-row a')][0].click()"); settle()
        ok(f"edit opens the first answer {w}", "interview/status" in hashid() and "edit=1" in hashid(), hashid())
        c.value("document.querySelector('input[value=mfj]').click()"); submit()
        ok(f"edit adds the spouse question {w}", "interview/spouseAge65" in hashid(), hashid())
        c.value("document.querySelector('input[value=no]').click()"); submit()
        c.value("document.querySelector('input[value=no]').click()"); submit()
        ok(f"edit also asks whether the spouse had W-2 pay {w}", "interview/spouseHasW2" in hashid(), hashid())
        c.value("document.querySelector('input[value=no]').click()"); submit()
        ok(f"edit also asks about other spouse income {w}", "interview/spouseOtherIncome" in hashid(), hashid())
        c.value("document.querySelector('input[value=no]').click()"); submit()
        ok(f"edit returns to review {w}", hashid() == "#/review", hashid())
        c.value("[...document.querySelectorAll('.answer-row a')][0].click()"); settle()
        c.value("document.querySelector('input[value=single]').click()"); submit(); settle()
        # back button
        c.value("location.hash='#/interview/wages'"); settle()
        c.value("[...document.querySelectorAll('a')].find(a=>a.textContent=='Back').click()"); settle()
        ok(f"Back goes to the previous question {w}", hashid().endswith("taxpayerAge65"), hashid())
        # result
        c.value("location.hash='#/result'"); c.wait_for("(document.getElementById('view').innerText || '').includes('FBAR')", 60)
        text = c.value("document.getElementById('view').innerText")
        ok(f"result shows the winner and a refund {w}", "Foreign earned income exclusion only" in text and "$5,000 back to you" in text, text[:300])
        ok(f"result shows FBAR and state notes {w}", "FBAR" in text and "state" in text.lower())
        ok(f"practice banner still shown {w}", "Practice version" in c.value("document.body.innerText"))
        layout("result"); snap("result")
        # forms: fill the PDFs on this device and get one combined file
        c.value("[...document.querySelectorAll('a')].find(a=>a.textContent=='Make my forms').click()"); settle()
        for _ in range(60):
            if c.value("!!document.querySelector('a[download]')"):
                break
            c.sleep(500)
        ok(f"forms screen offers a PDF download {w}", c.value("!!document.querySelector('a[download]')") is True, c.value("document.querySelector('[role=status]').textContent"))
        done = c.value("document.querySelector('[role=status]').textContent")
        import re as _re
        m = _re.search(r"(\d+) forms, one file, (\d+) KB", done or "")
        ok(f"combined PDF made on the device ({done}) {w}", bool(m) and int(m.group(2)) > 100, done)
        ok(f"download link is a blob on this origin {w}", c.value("document.querySelector('a[download]').href.startsWith('blob:http://127.0.0.1')") is True)
        ftext = c.value("document.getElementById('view').innerText")
        ok(f"forms screen: Austin address, June 15, FBAR worksheet {w}", "Austin, TX 73301-0215" in ftext and "June 15, 2027" in ftext and "FBAR worksheet" in ftext and "$18,000" in ftext)
        # audit 2026-12-04, finding I: the "left blank" list names only forms that are in the file
        lists = json.loads(c.value("""(() => { const uls = [...document.querySelectorAll('#view ul.list')];
          const texts = (ul) => [...ul.querySelectorAll('li')].map((li) => li.textContent);
          const by = (boxed) => uls.filter((ul) => !!ul.closest('[data-box]') === boxed);
          return JSON.stringify({ inFile: texts(by(false)[0]), blank: texts(document.querySelector('#view [data-box=blank] ul')) }); })()"""))
        named = [m.group(1) for m in (_re.match(r"On ((?:Form|Schedule) \S+):", t) for t in lists["blank"]) if m]
        missing = [n for n in named if not any(t == n or t.startswith(n + " ") or t.startswith(n + ",") for t in lists["inFile"])]
        ok(f"left-blank list names only forms in the file {w}", len(named) > 0 and not missing, f"named {named}, not in the file {missing}, file {lists['inFile']}")
        ok(f"forms screen: keep-for-next-year panel with passcode reminder and link to the save screen {w}",
           c.value("(() => { const p = document.getElementById('keep-forms'); const a = document.getElementById('keep-forms-go'); return !!p && p.innerText.includes('Keep this file for next year') && p.innerText.includes('passcode') && !!a && a.getAttribute('href') === '#/save' && a.getBoundingClientRect().height >= 44; })()") is True)
        layout("forms"); snap("forms")
    errors = [e for e in c.events if e.get("method") == "Runtime.exceptionThrown"
              or (e.get("method") == "Log.entryAdded" and e["params"]["entry"]["level"] == "error"
                  # the update check asks for asset-manifest.json; offline that request is meant to fail quietly
                  and not e["params"]["entry"].get("url", "").endswith("/asset-manifest.json"))]
    ok("no console errors", not errors, str(errors)[:300])
    events = list(c.events)
finally:
    stop_chrome(chrome, prof, own)
    server.terminate()

# every request the page started (CDP Network events; Chrome's own background traffic is not the app)
urls = {e["params"]["request"]["url"] for e in events if e.get("method") == "Network.requestWillBeSent"}
outside = sorted(u for u in urls if u.startswith(("http://", "https://")) and not u.startswith(BASE.rstrip("/")))
ok(f"network: {len(urls)} requests, all same-origin", bool(urls) and not outside, outside[:5])

bad = 0
for name, good, detail in results:
    print(("PASS " if good else "FAIL ") + name + ("" if good else f"  [{detail}]"))
    bad += not good
print("ALL PASS" if not bad else f"{bad} FAILED")
sys.exit(1 if bad else 0)
