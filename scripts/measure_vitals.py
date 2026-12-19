"""ZT-D6: first-load LCP, TBT and CLS of two copies of the site, measured in INTERLEAVED runs (A, B, A, B, ...).
Each run is a fresh Chrome profile (cold cache), 375 px phone, 4x CPU slowdown, 150 ms round trip and 1.6 Mbit/s
down (a slow phone link), local server with the real _headers. Prints every run, the medians and the noise
(median absolute deviation of each side); a difference smaller than the noise is not a result.
TBT here = sum over long tasks of (duration - 50 ms) between first contentful paint and the end of the run.
Usage: python3 -I scripts/measure_vitals.py SITE_A SITE_B [RUNS]   (needs the tool sandbox off; one Chrome at a time)
Pass the same folder twice for an A/A calibration of the noise."""
import statistics, subprocess, sys, time
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from cdp import start_chrome, stop_chrome, free_port, wait_http

ROOT = Path(__file__).resolve().parent.parent
OBSERVE = """
window.__m = {lcp: 0, cls: 0, fcp: 0, long: []};
new PerformanceObserver(l => { for (const e of l.getEntries()) window.__m.lcp = e.startTime; }).observe({type: 'largest-contentful-paint', buffered: true});
new PerformanceObserver(l => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__m.cls += e.value; }).observe({type: 'layout-shift', buffered: true});
new PerformanceObserver(l => { for (const e of l.getEntries()) if (e.name === 'first-contentful-paint') window.__m.fcp = e.startTime; }).observe({type: 'paint', buffered: true});
new PerformanceObserver(l => { for (const e of l.getEntries()) window.__m.long.push([e.startTime, e.duration]); }).observe({type: 'longtask', buffered: true});
"""


def one_run(base):
    chrome, prof, own, c = start_chrome(extra=["--disable-background-networking", "--disable-component-update", "--no-pings"])
    try:
        c.call("Runtime.enable"); c.call("Page.enable"); c.call("Network.enable")
        c.call("Emulation.setDeviceMetricsOverride", width=375, height=812, deviceScaleFactor=2, mobile=True)
        c.call("Network.setCacheDisabled", cacheDisabled=True)
        c.call("Network.emulateNetworkConditions", offline=False, latency=150, downloadThroughput=200_000, uploadThroughput=100_000)
        c.call("Emulation.setCPUThrottlingRate", rate=4)
        c.call("Page.addScriptToEvaluateOnNewDocument", source=OBSERVE)
        c.call("Page.navigate", url=base)
        if not c.wait_for("!!document.querySelector('#view h1, #view h2')", 60):
            raise TimeoutError("first screen did not draw")
        time.sleep(4)   # let late paints and tasks land
        m = c.value("window.__m")
        tbt = sum(max(0, d - 50) for s, d in m["long"] if s >= m["fcp"])
        return {"lcp": round(m["lcp"]), "tbt": round(tbt), "cls": round(m["cls"], 4), "fcp": round(m["fcp"])}
    finally:
        stop_chrome(chrome, prof, own, grace=20)


def mad(v):
    med = statistics.median(v)
    return statistics.median([abs(x - med) for x in v])


def main():
    a_dir, b_dir = Path(sys.argv[1]).resolve(), Path(sys.argv[2]).resolve()
    runs = int(sys.argv[3]) if len(sys.argv) > 3 else 5
    servers, bases = [], []
    for d in (a_dir, b_dir):
        port = free_port()
        servers.append(subprocess.Popen([sys.executable, "-I", str(ROOT / "scripts" / "headers_server.py"), str(port), str(d)],
                                        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL))
        bases.append(f"http://127.0.0.1:{port}/")
        wait_http(bases[-1])
    res = {"A": [], "B": []}
    try:
        for i in range(runs):
            for tag, base in (("A", bases[0]), ("B", bases[1])):
                r = one_run(base)
                res[tag].append(r)
                print(f"run {i + 1} {tag}: {r}", flush=True)
    finally:
        for s in servers:
            s.terminate()
    for key in ("fcp", "lcp", "tbt", "cls"):
        for tag in ("A", "B"):
            v = [r[key] for r in res[tag]]
            print(f"{key} {tag}: median {statistics.median(v)}  noise (MAD) {round(mad(v), 4)}  min {min(v)} max {max(v)}")


if __name__ == "__main__":
    main()
