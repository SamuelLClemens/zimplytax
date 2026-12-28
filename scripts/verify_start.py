"""ZT-START proof: a start file that is lost never leaves an empty page or raw keys.
In English and Hebrew, 375 px: the start script, a module it needs, and the strings file are blocked in turn. Each time the
page says so in the language asked for, with a "Try again" button of 44 px or more inside the screen, no raw key is visible,
and once the file is back, the button opens the start page. With reduced motion too. On a good start, also a slow one, the
box is never seen. Nothing in the policy header changes: the box needs no script.
Usage: python3 -I scripts/verify_start.py <site_dir> <out_dir>   (needs the tool sandbox off)"""
import json, re, subprocess, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from cdp import start_chrome, stop_chrome, shot, free_port, wait_http

ROOT = Path(__file__).resolve().parent.parent
SITE, OUT = Path(sys.argv[1]), Path(sys.argv[2])
OUT.mkdir(parents=True, exist_ok=True)
WORDS = {l: json.loads((SITE / "data" / "i18n" / f"{l}.json").read_text(encoding="utf-8")) for l in ("en", "he")}
port = free_port()
BASE = f"http://127.0.0.1:{port}/"
server = subprocess.Popen([sys.executable, "-I", str(ROOT / "scripts" / "headers_server.py"), str(port), str(SITE)],
                          stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
results = []
def ok(name, cond, detail=""):
    results.append((name, bool(cond), detail))

# What a person sees: the button of the box if it is visible, and all visible text of the page.
SEEN = """(() => { const on = (e) => e.getClientRects().length > 0 && getComputedStyle(e).visibility === 'visible';
  const b = [...document.querySelectorAll('.start-help .btn')].filter(on), r = b[0] && b[0].getBoundingClientRect();
  return JSON.stringify({ n: b.length, btn: b[0] ? b[0].textContent : '', box: r ? [r.left, r.right, r.top, r.bottom, r.height].map(Math.round) : [],
    h: [...document.querySelectorAll('h1')].filter(on).map((e) => e.textContent), text: document.body.innerText, dir: document.documentElement.dir, sw: document.documentElement.scrollWidth }); })()"""
SHOWN = "[...document.querySelectorAll('.start-help .btn')].some((e) => e.getClientRects().length && getComputedStyle(e).visibility === 'visible')"
STARTED = "!!document.querySelector('#view h1')"
# Runs before the page: notes whether the box was seen in any frame.
WATCH = f"""(() => {{ if (window !== top) return; window.__box = 0; const look = () => {{ if ({SHOWN}) window.__box++; requestAnimationFrame(look); }}; requestAnimationFrame(look); }})()"""
KEY = re.compile("|".join(r"(?<![\w.])" + re.escape(k) + r"(?![\w])" for k in WORDS["en"] if "." in k))

wait_http(BASE)
chrome, prof, own, c = start_chrome(extra=["--disable-background-networking", "--disable-component-update", "--no-pings"])
try:
    for m in ("Runtime", "Log", "Page", "Network"):
        c.call(m + ".enable")
    c.call("Emulation.setDeviceMetricsOverride", width=375, height=812, deviceScaleFactor=1, mobile=True)
    c.call("Network.setCacheDisabled", cacheDisabled=True)
    c.call("Network.setBypassServiceWorker", bypass=True)
    c.call("Page.addScriptToEvaluateOnNewDocument", source=WATCH)
    for lang in ("en", "he"):
        for what, url in (("start script", "*js/app.js*"), ("module", "*js/lib/i18n.js*"), ("words", f"*data/i18n/{lang}.json*")):
            for motion in (("no-preference", "reduce") if what == "start script" else ("no-preference",)):
                name = f"{lang}, {what} lost{', reduced motion' if motion == 'reduce' else ''}"
                c.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-reduced-motion", "value": motion}])
                c.call("Network.setBlockedURLs", urls=[url])
                c.go(BASE + f"?lang={lang}&p={what[:2]}{motion[:2]}")
                early = c.value(SHOWN)
                came = c.wait_for(SHOWN, 12)
                s = json.loads(c.value(SEEN))
                ok(f"{name}: the message and one button show", came and s["n"] == 1 and len(s["h"]) == 1, s)
                ok(f"{name}: the button says {WORDS[lang]['failed.retry']!r}", s["btn"] == WORDS[lang]["failed.retry"], s["btn"])
                ok(f"{name}: the button is inside the screen, 44 px or more", s["box"] and s["box"][0] >= 0 and s["box"][1] <= 375 and s["box"][3] <= 812 and s["box"][4] >= 44 and s["sw"] <= 375, [s["box"], s["sw"]])
                ok(f"{name}: no raw key is visible", not KEY.search(s["text"]), KEY.findall(s["text"])[:5])
                ok(f"{name}: the practice banner stays", WORDS["en"]["page.practice"] in s["text"] or WORDS[lang]["page.practice"] in s["text"], s["text"][:200])
                ok(f"{name}: the page direction is right", (s["dir"] == "rtl") == (lang == "he"), s["dir"])
                if what != "words":
                    ok(f"{name}: the message waits first", not early)
                if motion == "no-preference":
                    shot(c, OUT / f"{lang}-{what.replace(' ', '-')}.png", 375, 812)
                c.call("Network.setBlockedURLs", urls=[])
                c.value("[...document.querySelectorAll('.start-help .btn')].find((e) => e.getClientRects().length)?.click()")
                back = c.wait_for(STARTED, 20)
                after = json.loads(c.value(SEEN))
                ok(f"{name}: once the file is back, Try again opens the start page in the same language",
                   back and after["n"] == 0 and after["h"] == [WORDS[lang]["welcome.title"]], [back, after["n"], after["h"]])
        c.call("Emulation.setEmulatedMedia", features=[])
        for speed, net in (("fast", (0, -1, -1)), ("slow", (200, 200000, 90000))):
            c.call("Network.emulateNetworkConditions", offline=False, latency=net[0], downloadThroughput=net[1], uploadThroughput=net[2])
            c.go(BASE + f"?lang={lang}&p=good{speed}", ready=STARTED); c.sleep(500)
            ok(f"{lang}, good {speed} start: the box is never seen", c.value("window.__box") == 0, c.value("window.__box"))
        c.call("Network.emulateNetworkConditions", offline=False, latency=0, downloadThroughput=-1, uploadThroughput=-1)
    c.sleep(9000)
    ok("9 seconds after a good start the box is still away", c.value("window.__box") == 0)
    crash = [e for e in c.events if e.get("method") == "Runtime.exceptionThrown"]
    ok("no script error", not crash, str(crash)[:300])
finally:
    stop_chrome(chrome, prof, own)
    server.terminate()

failed = 0
for name, good, detail in results:
    print(("PASS " if good else "FAIL ") + name + ("" if good else f"  [{detail}]"))
    failed += not good
print("ALL PASS" if not failed else f"{failed} FAILED")
sys.exit(1 if failed else 0)
