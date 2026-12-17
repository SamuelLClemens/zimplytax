"""Calendar screen at 375 px with text at 100 to 200%: real width of the content against the 375 px screen, and the "Later" button's right edge.
Also the Hebrew start page: layout shift over five plain loads. Usage: zoom_calendar.py SITE"""
import subprocess, sys, json
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[3] / "scripts"))
from cdp import start_chrome, stop_chrome, free_port, wait_http
A = {"status": "single", "taxpayerAge65": False, "taxpayerBlind": False, "canBeClaimedAsDependent": False, "qualifyingChildren": 0, "otherDependents": 0,
     "wages": 90000, "federalWithholding": 5000, "socialSecurityTaxWithheld": 5580, "medicareTaxWithheld": 1305, "medicareWages": 90000,
     "qualifiedTipsOrOvertime": False, "taxableInterest": 0, "estimatedTaxPayments": 0, "taxHomeForeign": True, "citizenship": "citizen", "test": "bfr"}
port = free_port()
srv = subprocess.Popen([sys.executable, str(Path(__file__).resolve().parents[3] / "scripts/headers_server.py"), str(port), sys.argv[1]], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
base = f"http://127.0.0.1:{port}/"; wait_http(base)
chrome, prof, own, c = start_chrome()
try:
    c.call("Page.enable"); c.call("Runtime.enable")
    c.call("Emulation.setDeviceMetricsOverride", width=375, height=812, deviceScaleFactor=1, mobile=False)
    for lang in ("en", "he"):
        c.call("Page.navigate", url=base + f"?lang={lang}"); c.sleep(3000)
        # the calendar opens only after the questions before it are answered, so answer them in memory first (invented person)
        c.value("(async()=>{const m=await import('./js/lib/answers.js');for(const [k,v] of Object.entries(" + json.dumps(A) + ")) m.setAnswer(k,v);location.hash='#/interview/usDays'})()", wait=True); c.sleep(2500)
        for pct in (100, 125, 150, 175, 200):
            c.value(f"document.documentElement.style.fontSize='{pct}%'"); c.sleep(400)
            print(lang, pct, c.value("(()=>{const b=[...document.querySelectorAll('.cal-nav button')];const r=b.map(x=>{const q=x.getBoundingClientRect();return [Math.round(q.left),Math.round(q.right)]});return JSON.stringify({route:location.hash,scrollW:document.documentElement.scrollWidth,client:document.documentElement.clientWidth,buttons:r})})()"))
    js = "window.__s=[];new PerformanceObserver(l=>{for(const e of l.getEntries()) if(!e.hadRecentInput) __s.push(+e.value.toFixed(3))}).observe({type:'layout-shift',buffered:true});"
    c.call("Page.addScriptToEvaluateOnNewDocument", source=js)
    for i in range(5):
        for lang in ("he", "en"):
            c.call("Page.navigate", url="about:blank"); c.sleep(300); c.call("Page.navigate", url=base + f"?lang={lang}&n={i}"); c.sleep(4000)
            print("shift", lang, i, c.value("JSON.stringify(window.__s)"))
finally:
    stop_chrome(chrome, prof, own); srv.terminate()
