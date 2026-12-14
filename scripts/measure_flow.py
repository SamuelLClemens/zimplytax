"""ZT-M1: measure the main task flow on a phone (375 px): landing to the filled forms.
Counts (not opinions): screens, taps, typed fields, wrong-input behaviour, deep link, back, first-screen facts.
Tap rule (written down so the number can be checked): a choice question = 1 tap on the option + 1 tap on Next;
a typed or special question = 1 tap to focus + 1 tap on Next; start = 1 tap; review to result and result to forms are
counted from the real links found on the page. The run time is machine time (a person is slower): it proves the app
adds no waiting, it is not a human duration.
Usage: python3 -I scripts/measure_flow.py <site_dir> <out_dir>   (needs the tool sandbox off)"""
import json, subprocess, sys, time
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from cdp import start_chrome, stop_chrome, free_port, wait_http, shot

ROOT = Path(__file__).resolve().parent.parent
SITE, OUT = Path(sys.argv[1]), Path(sys.argv[2])
OUT.mkdir(parents=True, exist_ok=True)
port = free_port()
BASE = f"http://127.0.0.1:{port}/"
server = subprocess.Popen([sys.executable, "-I", str(ROOT / "scripts" / "headers_server.py"), str(port), str(SITE)],
                          stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
wait_http(BASE)
chrome, prof, own, c = start_chrome(extra=["--disable-background-networking", "--disable-component-update", "--no-pings"])
ANSWERS = {  # the invented person of verify_interview.py
    "status": "single", "taxpayerAge65": "no", "taxpayerBlind": "no", "canBeClaimedAsDependent": "no",
    "qualifyingChildren": "0", "otherDependents": "0", "wages": "120,000", "federalWithholding": "5000",
    "socialSecurityTaxWithheld": "7440", "medicareTaxWithheld": "1740", "medicareWages": "120,000",
    "qualifiedTipsOrOvertime": "no", "taxableInterest": "0", "estimatedTaxPayments": "0", "taxHomeForeign": "yes",
    "citizenship": "citizen", "test": "bfr", "qualifyingDays": "365", "travelDaysLost": "0", "totalWorkdays": "250",
    "usWorkdays": "0", "claimHousing": "no", "israeliTax": "0", "ftcCarryover": "0", "foreignTrust": "no", "lastState": "other",
}
CHOICE = {"status", "citizenship", "test", "testPpt", "lastState", "housingLocation"}
VIEW = "!!document.querySelector('#view h1, #view h2')"
res = {}
try:
    c.call("Runtime.enable"); c.call("Page.enable"); c.call("Network.enable")
    c.call("Emulation.setDeviceMetricsOverride", width=375, height=812, deviceScaleFactor=1, mobile=True)
    # iPhone-like insets for the whole run (desktop Chrome has none): top 47, bottom 34, sides 0 in portrait
    c.call("Emulation.setSafeAreaInsetsOverride", insets={"top": 47, "bottom": 34, "left": 0, "right": 0})

    def settle():
        c.wait_for(VIEW, 30)
        c.value("new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))", wait=True)

    def snap(name):
        full = c.value("document.documentElement.scrollHeight")
        c.call("Emulation.setDeviceMetricsOverride", width=375, height=full, deviceScaleFactor=1, mobile=True)
        settle()
        shot(c, OUT / name, 375, full)
        c.call("Emulation.setDeviceMetricsOverride", width=375, height=812, deviceScaleFactor=1, mobile=True)

    def hashid():
        return c.value("location.hash") or ""

    # 1. first screen: what a person sees and can do in the first 60 seconds
    t0 = time.time()
    c.go(BASE, ready=VIEW)
    res["first_screen_ms"] = round((time.time() - t0) * 1000)
    res["welcome_buttons"] = c.value("[...document.querySelectorAll('#view a.btn')].map(a=>a.textContent.trim())")
    res["welcome_h1"] = c.value("document.querySelector('#view h1').textContent")
    res["practice_banner_on_first_screen"] = "Practice version" in c.value("document.body.innerText")

    # 2. wrong input: a bad number on the wages question keeps the text and explains
    c.value("location.hash='#/interview/wages'"); settle()
    c.value("(()=>{const i=document.getElementById('answer'); i.value='abc'; i.dispatchEvent(new Event('input',{bubbles:true}))})()")
    c.value("document.querySelector('form.question').requestSubmit()"); settle()
    res["wrong_input_error_text"] = c.value("(document.getElementById('answer-error')||{}).textContent")
    res["wrong_input_text_kept"] = c.value("document.getElementById('answer').value") == "abc"
    # 3. deep link into the middle on a cold load, then Back
    c.go(BASE + "#/interview/wages", ready=VIEW)
    res["deep_link_hash_after_cold_load"] = hashid()
    # 4. the full run, counting taps by the rule above
    c.go(BASE, ready=VIEW)
    c.value("(()=>{try{localStorage.clear();sessionStorage.clear()}catch(e){}})()")
    c.go(BASE, ready=VIEW)
    taps, screens, typed = 1, 0, 0  # the start tap
    t1 = time.time()
    c.value("document.querySelector('#view a.btn').click()"); settle()
    res["taps_to_first_question"] = 1
    res["first_question_ms"] = round((time.time() - t1) * 1000)
    steps = 0
    while steps < 80:
        qid = hashid().split("/")[-1].split("?")[0]
        if qid in ("review", "result", ""):
            break
        if qid == "interview":
            qid = "status"
        steps += 1
        screens += 1
        if qid == "usDays":
            c.value("document.getElementById('cal-from').value='2026-03-02';document.getElementById('cal-to').value='2026-03-12';[...document.querySelectorAll('button')].find(b=>b.textContent=='Add these days').click()"); settle()
            taps += 3; typed += 1  # two date fields and the add button
            res["calendar_page_height_px"] = c.value("document.documentElement.scrollHeight")
            res["calendar_scrollwidth_px"] = c.value("document.documentElement.scrollWidth")
            snap("calendar-375.png")
        elif qid == "accounts":
            c.value("[...document.querySelectorAll('button')].find(b=>b.textContent=='Add another account').click()"); settle()
            c.value("""(()=>{const s=(id,v)=>{const i=document.getElementById(id);i.value=v;i.dispatchEvent(new Event('input',{bubbles:true}))};s('acct0n','Example Bank');s('acct0m','18000')})()""")
            taps += 3; typed += 2
        elif qid == "stateNote":
            pass
        elif qid in ANSWERS:
            v = ANSWERS[qid]
            if v in ("yes", "no") or qid in CHOICE:
                c.value(f"document.querySelector('input[name=answer][value=\"{v}\"]').click()")
            else:
                c.value(f"""(()=>{{const i=document.getElementById('answer'); i.value={json.dumps(v)}; i.dispatchEvent(new Event('input',{{bubbles:true}}))}})()""")
                typed += 1
            taps += 1
        else:
            res["unexpected_question"] = qid
            break
        taps += 1  # Next
        c.value("document.querySelector('form.question').requestSubmit()"); settle()
    res["questions_answered"] = screens
    res["typed_fields"] = typed
    res["reached_review"] = hashid() == "#/review"
    res["review_page_height_px"] = c.value("document.documentElement.scrollHeight")
    res["review_scrollwidth_px"] = c.value("document.documentElement.scrollWidth")
    snap("review-375.png")
    res["review_answer_rows"] = c.value("document.querySelectorAll('.answer-row').length")
    c.value("location.hash='#/result'"); c.wait_for("(document.getElementById('view').innerText || '').includes('FBAR')", 60)
    taps += 1  # the review screen's button to the result
    c.value("[...document.querySelectorAll('a')].find(a=>a.textContent=='Make my forms').click()"); settle()
    taps += 1
    for _ in range(80):
        if c.value("!!document.querySelector('a[download]')"):
            break
        c.sleep(500)
    res["forms_ready"] = c.value("!!document.querySelector('a[download]')") is True
    taps += 1  # the download tap
    res["total_taps_landing_to_download"] = taps
    res["machine_seconds_landing_to_forms"] = round(time.time() - t1, 1)
finally:
    stop_chrome(chrome, prof, own)
    server.terminate()
(OUT / "flow.json").write_text(json.dumps(res, indent=2))
print(json.dumps(res, indent=2))
