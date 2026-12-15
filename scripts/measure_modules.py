"""ZT-A17 measure: how many script files load before the first screen is drawn, at 375 px.
Serves a site folder with the real headers, loads it in a fresh profile (cold cache, service worker not yet in charge),
and reads: module files fetched before the h1 exists, the time the last of them ended, and LCP.
Single timing readings are noise: run it several times and compare medians. The module COUNT is exact.
Usage: python3 -I scripts/measure_modules.py SITE_DIR [RUNS]     (needs the tool sandbox off)"""
import json, statistics, subprocess, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from cdp import start_chrome, stop_chrome, free_port, wait_http

ROOT = Path(__file__).resolve().parent.parent
SITE = Path(sys.argv[1]).resolve()
RUNS = int(sys.argv[2]) if len(sys.argv) > 2 else 5
port = free_port()
BASE = f"http://127.0.0.1:{port}/"
server = subprocess.Popen([sys.executable, "-I", str(ROOT / "scripts" / "headers_server.py"), str(port), str(SITE)],
                          stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
JS = """(async () => {
  await new Promise((r) => { const t = setInterval(() => { if (document.querySelector('#view h1')) { clearInterval(t); r(); } }, 20); });
  await new Promise((r) => setTimeout(r, 1500));
  const js = performance.getEntriesByType('resource').filter((e) => /\\/js\\/.*\\.js$/.test(e.name));
  const lcp = await new Promise((r) => { try { new PerformanceObserver((l) => { const e = l.getEntries().pop(); r(e ? e.startTime : null); }).observe({ type: 'largest-contentful-paint', buffered: true }); } catch (e) { r(null); } setTimeout(() => r(null), 1000); });
  return JSON.stringify({ modules: js.length, lastEnd: Math.round(Math.max(...js.map((e) => e.responseEnd))), lcp: lcp ? Math.round(lcp) : null,
    names: js.map((e) => e.name.replace(location.origin + '/js/', '')) });
})()"""
rows = []
try:
    wait_http(BASE)
    for _ in range(RUNS):
        chrome, prof, own, c = start_chrome(extra=["--disable-background-networking", "--disable-component-update", "--no-pings"])
        try:
            c.call("Runtime.enable"); c.call("Page.enable")
            c.call("Emulation.setDeviceMetricsOverride", width=375, height=812, deviceScaleFactor=1, mobile=True)
            c.call("Page.navigate", url=BASE)
            rows.append(json.loads(c.value(JS, wait=True)))
        finally:
            stop_chrome(chrome, prof, own)
finally:
    server.terminate()
print("modules before first screen + 1.5 s:", sorted({r["modules"] for r in rows}))
print("last module ended (ms), median:", statistics.median(r["lastEnd"] for r in rows), "all:", [r["lastEnd"] for r in rows])
print("LCP (ms), median:", statistics.median([r["lcp"] for r in rows if r["lcp"]] or [0]), "all:", [r["lcp"] for r in rows])
print("files:", ", ".join(rows[0]["names"]))
