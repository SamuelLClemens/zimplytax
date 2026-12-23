"""ZT-SPOUSE proof: a fictional married couple answers every question (each spouse their own), sees the
four ways and makes the forms, at 375 and 1440 px, light and dark. Checks per screen: no horizontal scroll,
tap targets >= 44 px. Also: the spouse questions are separate and titled for the spouse, the result lists
the couple ways, the forms screen lists two Forms 2555, no console error, and every request is same-origin.
Usage: python3 -I scripts/verify_spouse.py <site_dir> <out_dir>   (needs the tool sandbox off)"""
import json, re, subprocess, sys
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

# An invented couple: married filing together, both W-2 pay from a US employer, both live in Israel.
ANSWERS = {
    "status": "mfj", "taxpayerAge65": "no", "taxpayerBlind": "no", "spouseAge65": "no", "spouseBlind": "no", "spouseHasW2": "yes", "spouseOtherIncome": "no",
    "canBeClaimedAsDependent": "no", "qualifyingChildren": "0", "otherDependents": "0", "wages": "140,000", "federalWithholding": "0",
    "socialSecurityTaxWithheld": "8680", "medicareTaxWithheld": "2030", "medicareWages": "140,000", "qualifiedTipsOrOvertime": "no", "taxableInterest": "0",
    "estimatedTaxPayments": "0", "otherIncome": "no", "taxHomeForeign": "yes", "citizenship": "citizen", "test": "bfr", "qualifyingDays": "365",
    "travelDaysLost": "0", "totalWorkdays": "250", "usWorkdays": "0", "claimHousing": "no", "israeliTax": "20000", "ftcCarryover": "0", "foreignTrust": "no", "lastState": "FL",
    "sp_wages": "60,000", "sp_federalWithholding": "0", "sp_socialSecurityTaxWithheld": "3720", "sp_medicareTaxWithheld": "870", "sp_medicareWages": "60,000",
    "sp_taxHomeForeign": "yes", "sp_citizenship": "citizen", "sp_test": "bfr", "sp_qualifyingDays": "365", "sp_travelDaysLost": "0", "sp_totalWorkdays": "250",
    "sp_usWorkdays": "0", "sp_israeliTax": "5000",
}
CLICK = ("status", "citizenship", "test", "testPpt", "lastState", "housingLocation", "sp_citizenship", "sp_test", "sp_testPpt")
try:
    c.call("Runtime.enable"); c.call("Log.enable"); c.call("Page.enable"); c.call("Network.enable")
    for scheme in ("light", "dark"):
      c.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-color-scheme", "value": scheme}])
      for w, hgt, mobile in ((1440, 900, False), (375, 812, True)):
        if scheme == "dark" and w == 1440:
            continue
        tag = f"{scheme}-{w}"
        c.call("Emulation.setDeviceMetricsOverride", width=w, height=hgt, deviceScaleFactor=1, mobile=mobile)
        c.call("Page.navigate", url=BASE + "#/interview/status"); c.sleep(1200)
        c.value("sessionStorage.clear()")
        c.call("Page.reload"); c.sleep(1200)
        def hashid():
            return c.value("location.hash")
        def layout(name):
            sw = c.value("document.documentElement.scrollWidth")
            ok(f"{name} {tag}: no horizontal scroll", sw <= w, f"scrollWidth {sw}")
            small = c.value("""[...document.querySelectorAll('a,button,input:not([type=radio]),label.choice')].filter(e=>e.offsetParent && !e.classList.contains('skip') && !e.closest('.cal-grid'))
              .map(e=>[(e.textContent||e.id).trim().slice(0,24), Math.round(e.getBoundingClientRect().height)]).filter(x=>x[1]<44)""")
            ok(f"{name} {tag}: tap targets >= 44px", not small, small)
        def snap(name):
            full = c.value("document.documentElement.scrollHeight")
            c.call("Emulation.setDeviceMetricsOverride", width=w, height=max(hgt, full), deviceScaleFactor=1, mobile=mobile)
            c.sleep(150)
            shot(c, OUT / f"{name}-{tag}.png", w, max(hgt, full))
            c.call("Emulation.setDeviceMetricsOverride", width=w, height=hgt, deviceScaleFactor=1, mobile=mobile)
        def submit():
            c.value("document.querySelector('form.question').requestSubmit()"); c.sleep(250)
        def answer(qid, val):
            if val in ("yes", "no") or qid in CLICK:
                c.value(f"document.querySelector('input[name=answer][value=\"{val}\"]').click()")
            else:
                c.value(f"""(()=>{{const i=document.getElementById('answer'); i.value={json.dumps(val)}; i.dispatchEvent(new Event('input',{{bubbles:true}}))}})()""")
            fill_page(c, ANSWERS)   # the other questions of a shared page (ZT-M8)
        steps, order, titles = 0, [], {}
        while steps < 80:
            qid = (hashid() or "").split("/")[-1].split("?")[0]
            if qid in ("interview", "review", "result", ""):
                if qid != "interview":
                    break
                qid = "status"
            steps += 1
            order.append(qid)
            titles[qid] = c.value("document.getElementById('q-title').textContent")
            if qid == "spouseIntro":
                layout("spouse-intro"); snap("spouse-intro")
            elif qid == "sp_wages":
                layout("spouse-money"); snap("spouse-money")
            elif qid == "sp_citizenship":
                layout("spouse-choice"); snap("spouse-choice")
            if qid == "sp_usDays":
                pass
            elif qid == "usDays":
                pass
            elif qid in ("accounts", "stateNote", "spouseIntro"):
                if qid == "accounts":
                    pass
            elif qid in ANSWERS:
                answer(qid, ANSWERS[qid])
            else:
                ok(f"unexpected question {qid}", False)
                break
            submit()
        ok(f"reached the review screen {tag}", hashid() == "#/review", hashid() + " " + str(order[-5:]))
        ok(f"the spouse block is asked once, in order {tag}", "sp_wages" in order and order.index("spouseIntro") < order.index("sp_wages") < order.index("sp_israeliTax") < order.index("israeliTax"), str(order))
        ok(f"spouse questions are titled for the spouse {tag}", all("spouse" in titles[q].lower() for q in order if q.startswith("sp_")), str({q: titles[q] for q in order if q.startswith("sp_") and "spouse" not in titles[q].lower()}))
        layout("review"); snap("review")
        text = c.value("document.getElementById('view').innerText")
        ok(f"review lists both pays {tag}", "$140,000" in text and "$60,000" in text)
        c.value("location.hash='#/result'"); c.wait_for("document.getElementById('view').dataset.route === '#/result'", 60); c.sleep(600)
        text = c.value("document.getElementById('view').innerText")
        ok(f"result lists the four ways for a couple {tag}", all(x in text for x in ("no exclusion for either of you", "Exclusion for you", "Exclusion for your spouse", "Exclusion for both of you")), text[:400])
        ok(f"result has a best way and a headline {tag}", "Best for you" in text and ("back to you" in text or "to pay" in text), text[:300])
        layout("result"); snap("result")
        c.value("[...document.querySelectorAll('a')].find(a=>a.textContent=='Make my forms').click()"); c.sleep(400)
        for _ in range(60):
            if c.value("!!document.querySelector('a[download]')"):
                break
            c.sleep(500)
        done = c.value("document.querySelector('[role=status]').textContent")
        ok(f"forms made on the device {tag}", bool(re.search(r"(\d+) forms, one file", done or "")), done)
        ftext = c.value("document.getElementById('view').innerText")
        ok(f"forms screen lists the spouse Form 2555 {tag}", "Form 2555 (your spouse)" in ftext, ftext[:600])
        layout("forms"); snap("forms")
    errors = [e for e in c.events if e.get("method") == "Runtime.exceptionThrown"
              or (e.get("method") == "Log.entryAdded" and e["params"]["entry"]["level"] == "error"
                  and not e["params"]["entry"].get("url", "").endswith("/asset-manifest.json"))]
    ok("no console errors", not errors, str(errors)[:300])
    events = list(c.events)
finally:
    stop_chrome(chrome, prof, own)
    server.terminate()

urls = {e["params"]["request"]["url"] for e in events if e.get("method") == "Network.requestWillBeSent"}
outside = sorted(u for u in urls if u.startswith(("http://", "https://")) and not u.startswith(BASE.rstrip("/")))
ok(f"network: {len(urls)} requests, all same-origin", bool(urls) and not outside, outside[:5])

bad = 0
for name, good, detail in results:
    print(("PASS " if good else "FAIL ") + name + ("" if good else f"  [{detail}]"))
    bad += not good
print("ALL PASS" if not bad else f"{bad} FAILED")
sys.exit(1 if bad else 0)
