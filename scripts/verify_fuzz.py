"""ZT-M6 rest: hostile addresses never break the page. Loads every combination of a hostile `?lang=` value and a hostile
`#/...` route at 375 px and checks: no script exception, a heading is drawn, no sideways scroll, no untranslated key shown,
the page language is only ever en or he, and nothing from the address is written into the page as markup.
Usage: python3 -I scripts/verify_fuzz.py <site_dir> <out_dir>   (needs the tool sandbox off)"""
import json, subprocess, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from cdp import start_chrome, stop_chrome, free_port, wait_http

ROOT = Path(__file__).resolve().parent.parent
SITE, OUT = Path(sys.argv[1]).resolve(), Path(sys.argv[2])
OUT.mkdir(parents=True, exist_ok=True)
port = free_port()
BASE = f"http://127.0.0.1:{port}/"
server = subprocess.Popen([sys.executable, "-I", str(ROOT / "scripts" / "headers_server.py"), str(port), str(SITE), str(SITE / "_headers")],
                          stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
wait_http(BASE)
chrome, prof, own, c = start_chrome(extra=["--no-pings"])
LANGS = ["", "?lang=he", "?lang=HE", "?lang=en", "?lang=fr", "?lang=he%00", "?lang=__proto__", "?lang=he&lang=en", "?lang=%E0%A4%A",
         "?lang=" + "a" * 3000, "?lang=%3Cimg%20src%3Dx%20onerror%3Dalert(1)%3E", "?lang[]=he", "?LANG=he", "?lang"]
ROUTES = ["", "#/", "#/interview", "#/interview/wages", "#/interview/__proto__", "#/interview/constructor", "#/interview/%E0%A4%A",
          "#/interview/" + "x" * 5000, "#/interview/../../etc/passwd", "#/interview/wages?edit=1&edit=0", "#/interview/wages?edit=%00",
          "#/__proto__", "#/constructor", "#/toString", "#//", "#/%", "#/review", "#/result", "#/forms", "#/save", "#/w2", "#/privacy",
          "#/disclaimer", "#/nope", "#/<img src=x onerror=alert(1)>", "#/interview/<script>alert(1)</script>", "#?x=1", "#", "#/forms?x=" + "y" * 3000]
bad = []
def note(msg): bad.append(msg); print("FAIL " + msg, flush=True)
n = 0
try:
    c.call("Runtime.enable"); c.call("Log.enable"); c.call("Page.enable"); c.call("Network.enable")
    c.call("Emulation.setDeviceMetricsOverride", width=375, height=812, deviceScaleFactor=1, mobile=True)
    c.call("Page.addScriptToEvaluateOnNewDocument", source="window.__alerts = 0; window.alert = () => { window.__alerts++; };")
    for q in LANGS:
        for r in ROUTES:
            n += 1
            before = len(c.events)
            try:
                c.go(BASE + q + r, ready="!!document.querySelector('#view h1, #view h2')")
            except Exception as e:
                note(f"{q[:40]!r} {r[:40]!r}: no heading drawn ({str(e)[:80]})"); continue
            c.sleep(80)
            info = c.value("""(() => ({ lang: document.documentElement.lang, h: !!document.querySelector('#view h1'),
                sw: document.documentElement.scrollWidth, alerts: window.__alerts, keys: /\\b(welcome|result|review|save|page|interview|forms)\\.[a-zA-Z]+\\b/.test(document.getElementById('view').innerText),
                injected: !!document.querySelector('#view img[src=x], #view script') }))()""")
            errs = [e for e in c.events[before:] if e.get("method") == "Runtime.exceptionThrown"
                    or (e.get("method") == "Log.entryAdded" and e["params"]["entry"]["level"] == "error" and "404" not in json.dumps(e["params"]["entry"]))]
            tag = f"{q[:40]!r} {r[:40]!r}"
            if errs: note(tag + ": script error " + str(errs)[:200])
            if not info["h"]: note(tag + ": no h1")
            if info["lang"] not in ("en", "he"): note(tag + ": page language " + info["lang"])
            if info["sw"] > 375: note(tag + f": sideways scroll {info['sw']}")
            if info["alerts"]: note(tag + ": script ran from the address")
            if info["keys"]: note(tag + ": an untranslated key shows")
            if info["injected"]: note(tag + ": address text became markup")
finally:
    stop_chrome(chrome, prof, own); server.terminate()
print(f"{n} address combinations tried")
print("ALL PASS" if not bad else f"{len(bad)} FAILED")
sys.exit(1 if bad else 0)
