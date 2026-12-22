import json, subprocess, sys
from pathlib import Path
REPO = Path(__file__).resolve().parents[2]   # the repository root, wherever it is checked out
sys.path.insert(0, str(REPO / "scripts"))
from cdp import start_chrome, stop_chrome, free_port, wait_http, fill_members
port = free_port(); BASE = f"http://127.0.0.1:{port}/"
server = subprocess.Popen([sys.executable, "-I", str(REPO/"scripts"/"headers_server.py"), str(port), str(REPO/"site")], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
wait_http(BASE)
chrome, prof, own, c = start_chrome(extra=["--no-pings"])
exec(open(sys.argv[1]).read().split("VIEW =")[0].split("ANSWERS =")[1].join(["ANSWERS =",""])) if False else None
ANSWERS = {"status": "single", "taxpayerAge65": "no", "taxpayerBlind": "no", "canBeClaimedAsDependent": "no", "qualifyingChildren": "0","otherDependents": "0", "wages": "120,000", "federalWithholding": "5000", "socialSecurityTaxWithheld": "7440", "medicareTaxWithheld": "1740","medicareWages": "120,000", "qualifiedTipsOrOvertime": "no", "taxableInterest": "0", "estimatedTaxPayments": "0", "taxHomeForeign": "yes","citizenship": "citizen", "test": "bfr", "qualifyingDays": "365", "travelDaysLost": "0", "totalWorkdays": "250", "usWorkdays": "0","claimHousing": "no", "israeliTax": "0", "ftcCarryover": "0", "foreignTrust": "no", "lastState": "other"}
VIEW = "!!document.querySelector('#view h1, #view h2')"
out = {}
try:
    c.call("Runtime.enable"); c.call("Page.enable")
    c.call("Page.addScriptToEvaluateOnNewDocument", source="window.__log=[];try{new PerformanceObserver(l=>{for(const e of l.getEntries()) if(!e.hadRecentInput) window.__log.push({v:+e.value.toFixed(4),t:Math.round(e.startTime),h:location.hash,src:(e.sources||[]).map(s=>{const n=s.node;return (n&&n.nodeType==1?n.tagName+'.'+(n.className||'')+(n.id?'#'+n.id:''):'?')+' '+s.previousRect.y+'->'+s.currentRect.y+' h'+s.currentRect.height})})}).observe({type:'layout-shift',buffered:true})}catch(e){}")
    c.call("Emulation.setDeviceMetricsOverride", width=375, height=812, deviceScaleFactor=1, mobile=True)
    c.call("Emulation.setSafeAreaInsetsOverride", insets={"top": 47, "bottom": 34, "left": 0, "right": 0})
    # cold loads: 5 reps, no cache
    loads = []
    for i in range(5):
        c.go(BASE + "?r=%d" % i, ready=VIEW); c.sleep(700)
        loads.append(c.value("(()=>{const n=performance.getEntriesByType('navigation')[0];const p=performance.getEntriesByType('paint').find(x=>x.name==='first-contentful-paint');return [Math.round(n.loadEventEnd), p?Math.round(p.startTime):null]})()"))
    out["loads"] = loads
    out["welcomeLog"] = c.value("window.__log")
    # safe-area numbers
    out["inset"] = c.value("(()=>{const q=s=>{const e=document.querySelector(s);if(!e)return null;const x=getComputedStyle(e);return {pt:x.paddingTop,pb:x.paddingBottom,top:Math.round(e.getBoundingClientRect().top),bottom:Math.round(e.getBoundingClientRect().bottom)}};return {banner:q('.practice,.banner,[class*=practice]'),header:q('header'),footer:q('footer'),body:q('body')}})()")
    c.value("location.hash='#/interview/status'"); c.wait_for(VIEW, 20); c.sleep(500)
    seen = 0
    while seen < 30:
        qid = (c.value("location.hash") or "").split("/")[-1].split("?")[0]
        if qid in ("review", "result", ""): break
        seen += 1
        if qid == "usDays":
            c.value("document.getElementById('cal-from').value='2026-03-02';document.getElementById('cal-to').value='2026-03-12';[...document.querySelectorAll('button')].find(b=>b.textContent=='Add these days').click()")
        elif qid == "accounts":
            c.value("[...document.querySelectorAll('button')].find(b=>b.textContent=='Add another account').click()"); c.sleep(300)
            c.value("""(()=>{const s=(id,v)=>{const i=document.getElementById(id);i.value=v;i.dispatchEvent(new Event('input',{bubbles:true}))};s('acct0n','Example Bank');s('acct0m','18000')})()""")
        elif qid in ANSWERS: fill_members(c, qid, ANSWERS)
        c.value("document.querySelector('form.question').requestSubmit()"); c.sleep(700)
    c.value("location.hash='#/result'"); c.sleep(4000)
    out["log"] = c.value("window.__log")
finally:
    stop_chrome(chrome, prof, own); server.terminate()
print(json.dumps(out, indent=1))
