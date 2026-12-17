"""Speed, 2026-12-17: cold loads of the live start page, interleaved A, B (same page again, the noise figure), leader page.
Phone 375x812 at scale 2, CPU 4 times slower, link 1.6 Mbit/s with 150 ms delay, cache off, service worker bypassed.
Usage: perf_driver.py OUT.json RUNS"""
import json, os, statistics, sys
from pathlib import Path
REPO = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(REPO / "scripts"))
from cdp import start_chrome, stop_chrome
OUT, RUNS = Path(sys.argv[1]), int(sys.argv[2])
PAGES = [("A", "https://zimplytax.com/"), ("B", "https://zimplytax.com/"), ("turbotax", "https://turbotax.intuit.com/")]
JS = """window.__m={lcp:0,cls:0,tbt:0};new PerformanceObserver(l=>{for(const e of l.getEntries())__m.lcp=e.startTime}).observe({type:'largest-contentful-paint',buffered:true});
new PerformanceObserver(l=>{for(const e of l.getEntries())if(!e.hadRecentInput)__m.cls+=e.value}).observe({type:'layout-shift',buffered:true});
new PerformanceObserver(l=>{for(const e of l.getEntries())__m.tbt+=Math.max(0,e.duration-50)}).observe({type:'longtask',buffered:true});"""
rows = []
for i in range(RUNS):
    for name, url in PAGES[i % 3:] + PAGES[:i % 3]:
        try:
            chrome, prof, own, c = start_chrome(extra=["--no-pings"])
        except Exception as e:
            rows.append(dict(page=name, run=i, error="start " + str(e)[:120])); continue
        try:
            c.call("Page.enable"); c.call("Network.enable")
            c.call("Emulation.setDeviceMetricsOverride", width=375, height=812, deviceScaleFactor=2, mobile=True)
            c.call("Emulation.setCPUThrottlingRate", rate=4); c.call("Network.setCacheDisabled", cacheDisabled=True); c.call("Network.setBypassServiceWorker", bypass=True)
            c.call("Network.emulateNetworkConditions", offline=False, latency=150, downloadThroughput=200000, uploadThroughput=94000)
            c.call("Page.addScriptToEvaluateOnNewDocument", source=JS)
            c.call("Page.navigate", url=url); c.sleep(22000)
            m = c.value("(()=>{const f=performance.getEntriesByName('first-contentful-paint')[0];const r=performance.getEntriesByType('resource');return {...__m,fcp:f?f.startTime:null,reqs:r.length,kb:Math.round(r.reduce((a,x)=>a+x.encodedBodySize,0)/1024),title:document.title,ready:document.readyState}})()")
            rows.append(dict(page=name, run=i, load1=round(os.getloadavg()[0]), **{k: (round(v, 3) if isinstance(v, float) else v) for k, v in m.items()}))
        except Exception as e:
            rows.append(dict(page=name, run=i, error=str(e)[:160]))
        finally:
            stop_chrome(chrome, prof, own)
        OUT.write_text(json.dumps(rows, indent=1))
for n, _ in PAGES:
    g = [r for r in rows if r["page"] == n and "error" not in r]
    print(n, len(g), {k: (round(statistics.median([r[k] or 0 for r in g]), 3), round(statistics.pstdev([r[k] or 0 for r in g]), 3)) for k in ("fcp", "lcp", "tbt", "cls", "kb", "reqs")} if g else "no runs")
