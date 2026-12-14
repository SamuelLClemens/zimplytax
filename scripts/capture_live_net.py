"""ZT-M5: capture every request Chrome starts when the LIVE site loads and the first question opens, at 375 px.
Proves from a real network log that no analytics beacon (Cloudflare Web Analytics or any other host) loads.
No data is typed. ZimplyTax has no visit counter of its own; a single page load is the same as any visitor's.
Usage: python3 -I scripts/capture_live_net.py <https-url> <out_dir>   (needs the tool sandbox off)"""
import json, sys
from pathlib import Path
from urllib.parse import urlparse
sys.path.insert(0, str(Path(__file__).resolve().parent))
from cdp import start_chrome, stop_chrome

URL, OUT = sys.argv[1].rstrip("/") + "/", Path(sys.argv[2])
OUT.mkdir(parents=True, exist_ok=True)
VIEW = "!!document.querySelector('#view h1, #view h2')"
chrome, prof, own, c = start_chrome(extra=["--disable-background-networking", "--disable-component-update", "--no-pings"])
try:
    c.call("Runtime.enable"); c.call("Page.enable"); c.call("Network.enable")
    c.call("Network.setCacheDisabled", cacheDisabled=True)
    c.call("Emulation.setDeviceMetricsOverride", width=375, height=812, deviceScaleFactor=1, mobile=True)
    c.go(URL, ready=VIEW)
    c.sleep(3000)  # a late beacon would start within this time
    c.value("document.querySelector('#view a.btn').click()")
    c.sleep(2000)
    html = c.value("document.documentElement.outerHTML")
    events = list(c.events)
finally:
    stop_chrome(chrome, prof, own)
reqs = sorted({e["params"]["request"]["url"] for e in events if e.get("method") == "Network.requestWillBeSent"})
host = urlparse(URL).netloc
outside = [u for u in reqs if u.startswith(("http://", "https://")) and urlparse(u).netloc != host]
res = {
    "url": URL, "requests": len(reqs), "paths": sorted({urlparse(u).path for u in reqs}),
    "outside_hosts": sorted({urlparse(u).netloc for u in outside}),
    "html_mentions_beacon": any(k in html.lower() for k in ("cloudflareinsights", "beacon.min.js", "static.cloudflareinsights")),
}
(OUT / "live-net.json").write_text(json.dumps(res, indent=2))
print(json.dumps(res, indent=2))
sys.exit(1 if outside or res["html_mentions_beacon"] else 0)
