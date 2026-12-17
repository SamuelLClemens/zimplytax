"""Second audit driver, 2026-12-17 (read-only on the app). Adds what the 2026-12-16 audit left out: Hebrew right to left,
200% text, 320 px reflow (400% zoom of 1280), a moved-in-July person, the progress total, fields per page, layout shift per
screen, reload in the middle, Back, and a deep link. Invented person only.
Usage: extra_driver.py SITE OUTDIR MODE   MODE = en | he | text200 | reflow320 | partyear"""
import base64, json, subprocess, sys, time
from pathlib import Path
REPO = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(REPO / "scripts"))
from cdp import start_chrome, stop_chrome, free_port, wait_http, fill_members
SITE, OUT, MODE = Path(sys.argv[1]), Path(sys.argv[2]), sys.argv[3]
OUT.mkdir(parents=True, exist_ok=True)
W, H = (320, 640) if MODE == "reflow320" else (375, 812)
port = free_port(); Q = "?lang=he" if MODE == "he" else ""
BASE = f"http://127.0.0.1:{port}/{Q}"
server = subprocess.Popen([sys.executable, "-I", str(REPO / "scripts" / "headers_server.py"), str(port), str(SITE)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
wait_http(BASE)
chrome, prof, own, c = start_chrome(extra=["--no-pings"])
A = {"status": "single", "taxpayerAge65": "no", "taxpayerBlind": "no", "canBeClaimedAsDependent": "no", "qualifyingChildren": "0", "otherDependents": "0",
     "wages": "90000", "federalWithholding": "5000", "socialSecurityTaxWithheld": "5580", "medicareTaxWithheld": "1305", "medicareWages": "90000",
     "qualifiedTipsOrOvertime": "no", "taxableInterest": "0", "estimatedTaxPayments": "0", "taxHomeForeign": "yes", "citizenship": "citizen", "test": "bfr",
     "qualifyingDays": "365", "travelDaysLost": "0", "totalWorkdays": "250", "usWorkdays": "0", "claimHousing": "no", "israeliTax": "9000",
     "ftcCarryover": "0", "foreignTrust": "no", "lastState": "other"}
if MODE == "partyear":   # moved to Israel on July 1, 2026: days in the US January 1 to June 30
    A.update(test="ppt", qualifyingDays="184", totalWorkdays="250", usWorkdays="125")
VIEW = "!!document.querySelector('#view h1, #view h2')"
INFO = r"""(() => { const v = document.getElementById('view'); const b = [...v.querySelectorAll('form button[type=submit], form .btn')].pop();
  const r = b ? b.getBoundingClientRect() : null; const cut = [...document.querySelectorAll('#view *, .practice, .foot *')].filter(e => e.children.length === 0 && e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflow !== 'visible' && e.clientWidth > 0 && !e.classList.contains('sr-only')).map(e => e.tagName + ':' + (e.textContent || '').slice(0, 30));
  return { hash: location.hash, title: (v.querySelector('h1,h2') || {}).textContent, count: (v.innerText.match(/(Question|שאלה)[^\n]*/) || [''])[0],
    fields: v.querySelectorAll('input.text-in, input[type=date]').length, groups: v.querySelectorAll('fieldset').length, h: document.documentElement.scrollHeight,
    nextTop: r ? Math.round(r.top + scrollY) : null, overflow: document.documentElement.scrollWidth - innerWidth, cut: cut.slice(0, 4), cls: Math.round((window.__cls || 0) * 1000) / 1000,
    words: v.innerText.split(/\s+/).length, dir: document.documentElement.dir, latin: MODEHE ? (v.innerText.match(/[A-Za-z][A-Za-z'-]+( [A-Za-z][A-Za-z'-]+)+/g) || []).slice(0, 6) : [] }; })()""".replace("MODEHE", "true" if MODE == "he" else "false")
def settle():
    c.wait_for(VIEW + " && document.getElementById('view').dataset.route === location.hash", 60)
    c.value("new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))", wait=True); c.sleep(250)
def snap(name):
    h = min(int(c.value("document.documentElement.scrollHeight")), 4200)
    d = c.call("Page.captureScreenshot", format="jpeg", quality=60, captureBeyondViewport=True, clip={"x": 0, "y": 0, "width": W, "height": h, "scale": 1})
    (OUT / f"{MODE}-{name}.jpg").write_bytes(base64.b64decode(d["data"]))
def submit(): c.value("document.querySelector('form.question').requestSubmit()"); settle()
R = {"screens": []}
try:
    c.call("Runtime.enable"); c.call("Page.enable")
    js = "window.__cls=0;new PerformanceObserver(l=>{for(const e of l.getEntries()) if(!e.hadRecentInput) window.__cls+=e.value}).observe({type:'layout-shift',buffered:true});addEventListener('hashchange',()=>{window.__cls=0});"
    if MODE == "text200": js += "document.addEventListener('DOMContentLoaded',()=>{document.documentElement.style.fontSize='200%'});"
    c.call("Page.addScriptToEvaluateOnNewDocument", source=js)
    c.call("Emulation.setDeviceMetricsOverride", width=W, height=H, deviceScaleFactor=1, mobile=True)
    c.go(BASE, ready=VIEW); c.sleep(800); snap("welcome"); R["welcome"] = c.value(INFO)
    t = time.time(); c.value("document.querySelector('#view a.btn').click()"); settle()
    n = 0
    while n < 60:
        qid = (c.value("location.hash") or "").split("/")[-1].split("?")[0] or "status"
        if qid == "interview": qid = "status"
        if qid in ("review", "result"): break
        n += 1
        if qid == "usDays":
            a, b = ("2026-01-01", "2026-06-30") if MODE == "partyear" else ("2026-03-02", "2026-03-12")
            c.value(f"document.getElementById('cal-from').value='{a}';document.getElementById('cal-to').value='{b}';document.getElementById('cal-to').closest('form').querySelectorAll('button:not([type=submit])').length"); 
            c.value("(()=>{const t=document.getElementById('cal-to'); let e=t; while(e){const b=[...e.querySelectorAll('button')].filter(x=>!x.closest('.explain')&&x.type!=='submit'); if(b.length){b[0].click(); return b[0].textContent} e=e.parentElement}})()"); settle()
        elif qid in A: fill_members(c, qid, A)
        i = c.value(INFO); i["qid"] = qid; R["screens"].append(i)
        if qid in ("status", "taxpayerAge65", "wages", "usDays", "test", "israeliTax", "accounts", "periodChoice"): snap("q-" + qid)
        if MODE == "en" and qid == "citizenship" and "reload" not in R:
            before = c.value("(async()=>{const m=await import('./js/lib/answers.js');return Object.keys(m.getAnswers()).length})()", wait=True)
            c.call("Page.reload"); c.sleep(1500); settle()
            after = c.value("(async()=>{const m=await import('./js/lib/answers.js');return Object.keys(m.getAnswers()).length})()", wait=True)
            R["reload"] = {"answersBefore": before, "answersAfter": after, "hash": c.value("location.hash"), "screen": c.value("document.getElementById('view').innerText.slice(0,400)")}; snap("reload")
            c.value("location.hash='#/interview/status'"); settle(); continue
        h0 = c.value("location.hash"); submit()
        if c.value("location.hash") == h0:
            R["stuck"] = {"qid": qid, "text": c.value("document.getElementById('view').innerText.slice(0,900)")}; snap("stuck"); break
    R["walkSeconds"] = round(time.time() - t, 1); R["n"] = n
    snap("review"); R["review"] = c.value(INFO)
    if "stuck" not in R:
        h0 = c.value("location.hash"); c.value("history.back()"); c.sleep(700); R["backFromReview"] = [h0, c.value("location.hash")]
        c.value("location.hash='#/result'"); c.sleep(2500); settle(); snap("result"); R["result"] = c.value(INFO); R["resultText"] = c.value("document.getElementById('view').innerText.slice(0,2600)")
        c.value("location.hash='#/forms'"); c.wait_for("!!document.querySelector('a[download]')", 90); settle(); snap("forms"); R["forms"] = c.value(INFO)
        c.value("location.hash='#/save'"); settle(); snap("save"); R["save"] = c.value(INFO)
finally:
    (OUT / f"{MODE}.json").write_text(json.dumps(R, indent=1, ensure_ascii=False))
    stop_chrome(chrome, prof, own); server.terminate()
print("done", MODE, len(R["screens"]))
