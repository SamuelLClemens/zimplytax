"""T7 proof: fill the real IRS PDFs for every golden return and every fixture case, read each field back
out of the saved file in headless Chrome, and compare it with the engine. Also: every request is
same-origin, and the combined PDF is written to OUT for a look.
Usage: python3 -I scripts/verify_forms.py <repo_root> <out_dir>   (needs the tool sandbox off)"""
import json, shutil, subprocess, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from cdp import start_chrome, stop_chrome, free_port, wait_http

ROOT, OUT = Path(sys.argv[1]), Path(sys.argv[2])
OUT.mkdir(parents=True, exist_ok=True)
SRV = OUT / "srv"
HDR = ROOT / "site" / "_headers"   # the real Cloudflare Pages headers (CSP included) are applied to every proof
shutil.rmtree(SRV, ignore_errors=True)
shutil.copytree(ROOT / "site", SRV)
(SRV / "golden").mkdir()
names = sorted(p.name for p in (ROOT / "scripts" / "golden").glob("f[0-9]*.json"))
for n in names:
    shutil.copy(ROOT / "scripts" / "golden" / n, SRV / "golden" / n)
(SRV / "golden" / "index.json").write_text(json.dumps({"files": names}))
shutil.copytree(ROOT / "scripts" / "fixtures", SRV / "fixtures")
shutil.copy(ROOT / "scripts" / "forms_harness.js", SRV / "forms_harness.js")
(SRV / "harness.html").write_text('<!doctype html><meta charset="utf-8"><script type="module" src="forms_harness.js"></script>')
port = free_port()
BASE = f"http://127.0.0.1:{port}/"
server = subprocess.Popen([sys.executable, "-I", str(Path(__file__).resolve().parent / "headers_server.py"), str(port), str(SRV), str(HDR)],
                          stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
wait_http(BASE)
chrome, prof, own, c = start_chrome(extra=["--disable-background-networking", "--disable-component-update", "--no-pings"])
bad = 0
try:
    c.call("Runtime.enable"); c.call("Page.enable"); c.call("Network.enable")
    c.call("Page.navigate", url=BASE + "harness.html")
    res = None
    # Up to 600 s: 43 returns took 171 s on a loaded machine (2026-12-04); 120 s was too short.
    for _ in range(1200):
        c.sleep(500)
        res = c.value("window.__result || null")
        if res:
            break
    errs = [e for e in c.events if e.get("method") == "Runtime.exceptionThrown"]
    if not res:
        print("FAIL harness did not finish", str(errs)[:600]); sys.exit(1)
    data = json.loads(res)
    for case in data["cases"]:
        print(f"PASS-or-listed {case['id']}: forms [{case['forms']}] {case['compared']} fields compared, {case['pages']} pages, {case['bytes']} bytes")
    for p in data["problems"]:
        print("FAIL " + p); bad += 1
    print(f"{len(data['cases'])} filled returns, {sum(x['compared'] for x in data['cases'])} field comparisons")
    urls = {e["params"]["request"]["url"] for e in c.events if e.get("method") == "Network.requestWillBeSent"}
    outside = sorted(u for u in urls if u.startswith("http") and not u.startswith(BASE.rstrip("/")))
    print(("PASS" if not outside else "FAIL") + f" network: {len(urls)} requests, all same-origin")
    bad += bool(outside)
    if errs:
        print("FAIL console exceptions", str(errs)[:400]); bad += 1
finally:
    stop_chrome(chrome, prof, own); server.terminate()
print("ALL PASS" if not bad else f"{bad} FAILED")
sys.exit(1 if bad else 0)
