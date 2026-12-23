"""ZT-12M proof: the "which 12 months" question and its follow-ups on the real screen at 375 and 1440 px.
A fictional person (days test) takes the default, then goes back and picks other 12 months, types a bad date,
a good date, and reaches the follow-ups. Checks: no horizontal scroll, tap targets >= 44 px, errors shown.
Usage: python3 -I scripts/verify_period.py <site_dir> <out_dir>   (needs the tool sandbox off)"""
import json, subprocess, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from cdp import start_chrome, stop_chrome, shot, free_port, wait_http, fill_members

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

ANSWERS = {
    "status": "single", "taxpayerAge65": "no", "taxpayerBlind": "no", "canBeClaimedAsDependent": "no",
    "qualifyingChildren": "0", "otherDependents": "0", "wages": "120,000", "federalWithholding": "5000",
    "socialSecurityTaxWithheld": "7440", "medicareTaxWithheld": "1740", "medicareWages": "120,000", "qualifiedTipsOrOvertime": "no", "taxableInterest": "0",
    "estimatedTaxPayments": "0", "otherIncome": "no", "taxHomeForeign": "yes", "citizenship": "citizen", "test": "ppt",
}
CHOICES = ("status", "citizenship", "test", "testPpt", "lastState", "housingLocation", "periodChoice")
try:
    c.call("Runtime.enable"); c.call("Page.enable")
    for w, hgt, mobile in ((1440, 900, False), (375, 812, True)):
        c.call("Emulation.setDeviceMetricsOverride", width=w, height=hgt, deviceScaleFactor=1, mobile=mobile)
        c.call("Page.navigate", url=BASE + "#/interview/status"); c.sleep(1200)
        c.call("Page.reload"); c.sleep(1200)
        hashid = lambda: c.value("location.hash")
        submit = lambda: (c.value("document.querySelector('form.question').requestSubmit()"), c.sleep(250))
        def layout(tag):
            sw = c.value("document.documentElement.scrollWidth")
            ok(f"{tag} {w}: no horizontal scroll", sw <= w, f"scrollWidth {sw}")
            small = c.value("""[...document.querySelectorAll('a,button,input:not([type=radio]),label.choice')].filter(e=>e.offsetParent && !e.classList.contains('skip') && !e.closest('.cal-grid'))
              .map(e=>[(e.textContent||e.id).trim().slice(0,24), Math.round(e.getBoundingClientRect().height)]).filter(x=>x[1]<44)""")
            ok(f"{tag} {w}: tap targets >= 44px", not small, small)
        def snap(tag):
            full = c.value("document.documentElement.scrollHeight")
            c.call("Emulation.setDeviceMetricsOverride", width=w, height=max(hgt, full), deviceScaleFactor=1, mobile=mobile)
            c.sleep(150)
            shot(c, OUT / f"{tag}-{w}.png", w, max(hgt, full))
            c.call("Emulation.setDeviceMetricsOverride", width=w, height=hgt, deviceScaleFactor=1, mobile=mobile)
        def qid():
            return (hashid() or "").split("/")[-1].split("?")[0]
        for _ in range(40):
            q = qid()
            if q == "periodChoice" or q not in ANSWERS and q != "interview":
                break
            if q == "interview": q = "status"
            fill_members(c, q, ANSWERS)
            submit()
        ok(f"the question appears after the test choice {w}", qid() == "periodChoice", hashid())
        ok(f"title in plain words {w}", "12 months" in c.value("document.getElementById('q-title').textContent"))
        ok(f"the year 2026 is preselected {w}", c.value("document.querySelector('input[value=calendar]').checked") is True)
        layout("periodChoice"); snap("period-choice")
        submit()
        ok(f"Next with the default goes to the calendar {w}", qid() == "usDays", hashid())
        # go back and choose other 12 months
        c.value("location.hash='#/interview/periodChoice'"); c.wait_for("document.getElementById('view').dataset.route === '#/interview/periodChoice'", 60); c.sleep(300)
        c.value("document.querySelector('input[value=custom]').click()"); submit()
        ok(f"other 12 months asks for the first day {w}", qid() == "periodStart", hashid())
        layout("periodStart")
        for bad in ("2026-01-01", "2024-05-01", "2099-01-01"):
            c.value(f"(()=>{{const i=document.getElementById('answer'); i.value={json.dumps(bad)}}})()"); submit()
            ok(f"bad first day {bad} stays and shows an error {w}", qid() == "periodStart" and bool(c.value("document.getElementById('answer-error').textContent")), c.value("document.getElementById('answer-error').textContent"))
        snap("period-error")
        c.value("(()=>{const i=document.getElementById('answer'); i.value='2025-01-15'})()"); submit()
        ok(f"a good first day moves on to the calendar {w}", qid() == "usDays", hashid())
        c.value("[...document.querySelectorAll('button')].find(b=>b.textContent=='Clear all').click()"); submit()
        # ZT-M8: the day counts share one page, named after its first question
        ok(f"the days page follows {w}", qid() == "travelDaysLost", hashid())
        ok(f"outside-year US days question is on the same page {w}", c.value("!!document.getElementById('answer-periodOutsideUsDays')") is True)
        layout("outside"); snap("period-outside")
        fill_members(c, "travelDaysLost", {"travelDaysLost": "0", "periodOutsideUsDays": "999", "totalWorkdays": "250", "foreignWorkdaysInPeriod": "100"}); submit()
        ok(f"too many days is refused {w}", qid() == "travelDaysLost" and bool(c.value("document.getElementById('answer-error-periodOutsideUsDays').textContent")))
        ok(f"foreign workdays question replaces the US workdays one {w}", c.value("!!document.getElementById('answer-foreignWorkdaysInPeriod') && !document.getElementById('answer-usWorkdays')") is True)
        fill_members(c, "travelDaysLost", {"periodOutsideUsDays": "3"}); submit()
        ok(f"a good page moves on {w}", qid() != "travelDaysLost", hashid())
        layout("workdays")
    bad = [r for r in results if not r[1]]
    for n, good, d in results:
        print(("PASS " if good else "FAIL ") + n + ("" if good else f"  [{d}]"))
    print("ALL PASS" if not bad else f"{len(bad)} FAILED")
    sys.exit(1 if bad else 0)
finally:
    stop_chrome(chrome, prof, own)
    server.terminate()
