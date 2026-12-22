import json, subprocess, sys
from pathlib import Path
REPO = Path(__file__).resolve().parents[2]   # the repository root, wherever it is checked out
sys.path.insert(0, str(REPO / "scripts"))
from cdp import start_chrome, stop_chrome, free_port, wait_http, fill_members
port = free_port(); BASE = f"http://127.0.0.1:{port}/"
server = subprocess.Popen([sys.executable, "-I", str(REPO/"scripts"/"headers_server.py"), str(port), str(REPO/"site")], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
wait_http(BASE)
chrome, prof, own, c = start_chrome(extra=["--no-pings"])
ANSWERS = {"status": "single", "taxpayerAge65": "no", "taxpayerBlind": "no", "canBeClaimedAsDependent": "no", "qualifyingChildren": "0","otherDependents": "0", "wages": "120,000", "federalWithholding": "5000", "socialSecurityTaxWithheld": "7440", "medicareTaxWithheld": "1740","medicareWages": "120,000", "qualifiedTipsOrOvertime": "no", "taxableInterest": "0", "estimatedTaxPayments": "0", "taxHomeForeign": "yes","citizenship": "citizen", "test": "bfr", "qualifyingDays": "365", "travelDaysLost": "0", "totalWorkdays": "250", "usWorkdays": "0","claimHousing": "no", "israeliTax": "0", "ftcCarryover": "0", "foreignTrust": "no", "lastState": "other"}
V = "!!document.querySelector('#view h1, #view h2')"
try:
    c.call("Runtime.enable"); c.call("Page.enable")
    c.call("Emulation.setDeviceMetricsOverride", width=375, height=812, deviceScaleFactor=1, mobile=True)
    c.go(BASE, ready=V); c.sleep(500)
    c.value("""window.__f=[];window.__cls=0;new PerformanceObserver(l=>{for(const e of l.getEntries()) if(!e.hadRecentInput) window.__cls+=e.value}).observe({type:'layout-shift',buffered:true});
      (function tick(){const f=document.querySelector('.foot').getBoundingClientRect();const m=document.getElementById('view');__f.push([Math.round(performance.now()),Math.round(f.top),m.children.length,Math.round(m.getBoundingClientRect().height),Math.round(scrollY)]);requestAnimationFrame(tick)})()""")
    c.value("window.__f.length=0")
    c.value("location.hash='#/interview/status'"); c.sleep(800)
    seen=0
    while seen<30:
        qid=(c.value("location.hash") or "").split("/")[-1].split("?")[0]
        if qid in ("review","result",""): break
        seen+=1
        if qid=="usDays":
            c.value("document.getElementById('cal-from').value='2026-03-02';document.getElementById('cal-to').value='2026-03-12';[...document.querySelectorAll('button')].find(b=>b.textContent=='Add these days').click()")
        elif qid=="accounts":
            c.value("[...document.querySelectorAll('button')].find(b=>b.textContent=='Add another account').click()"); c.sleep(300)
            c.value("(()=>{const s=(id,v)=>{const i=document.getElementById(id);i.value=v;i.dispatchEvent(new Event('input',{bubbles:true}))};s('acct0n','Example Bank');s('acct0m','18000')})()")
        elif qid in ANSWERS: fill_members(c,qid,ANSWERS)
        b=c.value("(()=>{const b=document.querySelector('form.question button[type=submit], form.question .btn:not(.ghost)');b.scrollIntoView({block:'center'});const r=b.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2,b.textContent]})()")
        for typ in ("mousePressed","mouseReleased"):
            c.call("Input.dispatchMouseEvent",type=typ,x=b[0],y=b[1],button="left",clickCount=1)
        c.sleep(900)
    fr=c.value("window.__f"); prev=None
    for r in fr:
        if prev and abs(r[1]-prev[1])>250: print(prev,'->',r)
        prev=r
    print('cls',c.value('window.__cls'))
finally:
    stop_chrome(chrome, prof, own); server.terminate()
