"""ZT-TRACE proof: "How I got this number" on the result screen, with invented answers.
At 375 and 1440 px, in English and Hebrew, light and dark: closed at first; opens by a real tap and by keyboard; rows 44 px or
more; no sideways scroll; text contrast 4.5 to 1 or better; amounts read left to right; the last total is the headline; the
pointer to the warnings shows when a warning about the total shows; a closed box is not printed.
Usage: python3 -I scripts/verify_trace.py <site_dir> <out_dir>   (needs the tool sandbox off)"""
import base64, json, re, subprocess, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from cdp import start_chrome, stop_chrome, free_port, wait_http

ROOT = Path(__file__).resolve().parent.parent
SITE, OUT = Path(sys.argv[1]), Path(sys.argv[2])
OUT.mkdir(parents=True, exist_ok=True)
port = free_port()
BASE = f"http://127.0.0.1:{port}/"
server = subprocess.Popen([sys.executable, "-I", str(ROOT / "scripts" / "headers_server.py"), str(port), str(SITE)],
                          stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
results = []
def ok(name, cond, detail=""):
    results.append((name, bool(cond)))
    print(("ok   " if cond else "BAD  ") + name, "" if cond else str(detail)[:400], flush=True)

BASIC = {"status": "single", "taxpayerAge65": False, "taxpayerBlind": False, "canBeClaimedAsDependent": False, "qualifyingChildren": 0,
         "otherDependents": 0, "wages": 120000, "federalWithholding": 5000, "socialSecurityTaxWithheld": 7440, "medicareTaxWithheld": 1740,
         "medicareWages": 120000, "qualifiedTipsOrOvertime": False, "taxableInterest": 0, "estimatedTaxPayments": 0, "otherIncome": False,
         "taxHomeForeign": True, "citizenship": "citizen", "test": "bfr", "qualifyingDays": 365, "travelDaysLost": 0, "totalWorkdays": 250,
         "usWorkdays": 0, "claimHousing": False, "israeliTax": 0, "ftcCarryover": 0, "foreignTrust": False, "lastState": "other", "usDays": [],
         "accounts": [{"name": "Example Bank", "country": "Israel", "maxBalance": 12000}]}
# Money back with everything excluded; money owed with every kind of row (long amounts, extra taxes, credit, interest).
PEOPLE = {"back": {}, "owe": {"wages": 1260000, "medicareWages": 1260000, "socialSecurityTaxWithheld": 11439, "medicareTaxWithheld": 27810,
                              "federalWithholding": 5000, "taxableInterest": 26000, "israeliTax": 210000, "estimatedTaxPayments": 1200}}
STEPS = {"back": ["income", "taxable", "tax", "paid", "back"], "owe": ["income", "taxable", "tax", "credits", "total", "paid", "owe"]}

STATE = r"""(() => { const box = document.querySelector('#view details.trace'); if (!box) return '{}';
  const rgb = (s) => (s.match(/[\d.]+/g) || []).map(Number);
  const lum = (c) => { const f = c.slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; };
  const ratio = (e) => { let b = [255, 255, 255]; for (let n = e; n; n = n.parentElement) { const c = rgb(getComputedStyle(n).backgroundColor); if (c.length === 3 || c[3] > 0) { b = c; break; } }
    const [x, y] = [lum(rgb(getComputedStyle(e).color)), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const seen = (e) => e.getClientRects().length > 0 && e.checkVisibility();
  const sums = [...box.querySelectorAll('summary')].filter(seen), texts = [...box.querySelectorAll('p, span, bdi, summary')].filter(seen);
  return JSON.stringify({ open: box.open, steps: [...box.querySelectorAll('.trace-step')].map((d) => d.dataset.step),
    opened: [...box.querySelectorAll('.trace-step')].filter((d) => d.open).length,
    low: sums.map((s) => Math.round(s.getBoundingClientRect().height)).filter((n) => n < 44), sw: document.documentElement.scrollWidth,
    faint: texts.map((e) => [e.textContent.slice(0, 30), Math.round(ratio(e) * 100) / 100]).filter((x) => x[1] < 4.5),
    ltr: [...box.querySelectorAll('.trace-amt')].every((e) => getComputedStyle(e).direction === 'ltr'),
    cut: texts.filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== 'inline').map((e) => e.textContent.slice(0, 40)),
    last: [...box.querySelectorAll('.trace-step > summary .trace-amt')].pop().textContent, big: document.querySelector('#view .big').textContent,
    missing: [...box.textContent.matchAll(/trace\.[a-z]+\.?\w*|\{\w+\}/g)].map((m) => m[0]),
    warned: !!box.querySelector('.trace-warned'), warnings: !!document.querySelector('#view [data-box=stop], #view [data-box=total]') }); })()"""
SETTLED = "!!document.querySelector('#view details.trace') && document.getElementById('view').dataset.route === location.hash"
FRAMES = "new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))"
state = lambda: json.loads(c.value(STATE))

def tap(selector, touch):
    """A real tap in the middle of the element, not a scripted click."""
    x, y = json.loads(c.value(f"(() => {{ const e = document.querySelector({json.dumps(selector)}); e.scrollIntoView({{ block: 'center', behavior: 'instant' }}); const r = e.getBoundingClientRect(); return JSON.stringify([r.left + r.width / 2, r.top + r.height / 2]); }})()"))
    if touch:
        c.call("Input.dispatchTouchEvent", type="touchStart", touchPoints=[{"x": x, "y": y}])
        c.call("Input.dispatchTouchEvent", type="touchEnd", touchPoints=[])
    else:
        for kind in ("mousePressed", "mouseReleased"):
            c.call("Input.dispatchMouseEvent", type=kind, x=x, y=y, button="left", clickCount=1)
    c.sleep(120)

def key(name, code, text=""):
    c.call("Input.dispatchKeyEvent", type="keyDown", key=name, code=name if name != " " else "Space", windowsVirtualKeyCode=code, text=text)
    c.call("Input.dispatchKeyEvent", type="keyUp", key=name, code=name if name != " " else "Space", windowsVirtualKeyCode=code)
    c.sleep(120)

def run(lang, w, hgt, mobile, scheme, who):
    tag = f"{who} {lang} {w} {scheme}"
    c.call("Emulation.setDeviceMetricsOverride", width=w, height=hgt, deviceScaleFactor=1, mobile=mobile)
    c.call("Emulation.setTouchEmulationEnabled", enabled=mobile)
    c.call("Emulation.setEmulatedMedia", media="", features=[{"name": "prefers-color-scheme", "value": scheme}])
    c.go(BASE + f"?lang={lang}&p={tag.replace(' ', '-')}", ready="!!document.querySelector('#view h1, #view h2')")
    c.value(f"(async () => {{ const a = await import('./js/lib/answers.js'); for (const [k, v] of Object.entries({json.dumps({**BASIC, **PEOPLE[who]})})) a.setAnswer(k, v); location.hash = '#/result'; return 1; }})()", wait=True)
    c.wait_for(SETTLED, 30)
    c.value(FRAMES, wait=True)
    s = state()
    ok(f"{tag}: closed at first", s["open"] is False and s["opened"] == 0, s)
    tap(".trace > summary", mobile)
    s = state()
    ok(f"{tag}: a tap opens it, one row per total", s["open"] and s["steps"] == STEPS[who] and s["opened"] == 0, s)
    for step in STEPS[who]:
        tap(f"[data-step={step}] > summary", mobile)
    s = state()
    ok(f"{tag}: a tap opens each row", s["opened"] == len(STEPS[who]), s["opened"])
    ok(f"{tag}: rows 44 px or more", not s["low"], s["low"])
    ok(f"{tag}: no sideways scroll, nothing cut", s["sw"] <= w and not s["cut"], (s["sw"], s["cut"]))
    ok(f"{tag}: contrast 4.5 or better", not s["faint"], s["faint"])
    ok(f"{tag}: amounts left to right", s["ltr"])
    ok(f"{tag}: the last total is the headline", re.search(r"\$[\d,]+", s["big"])[0] == s["last"], (s["big"], s["last"]))
    ok(f"{tag}: every word is there", not s["missing"], s["missing"])
    ok(f"{tag}: points to the warnings above", s["warnings"] and s["warned"], s)
    y = c.value("(document.querySelector('.trace').scrollIntoView({ block: 'start', behavior: 'instant' }), window.scrollY + document.querySelector('.trace').getBoundingClientRect().top - 90)")
    tall = c.value("document.querySelector('.trace').getBoundingClientRect().height") + 120
    png = c.call("Page.captureScreenshot", format="png", captureBeyondViewport=True, clip={"x": 0, "y": y, "width": w, "height": tall, "scale": 1})["data"]
    (OUT / f"{tag.replace(' ', '-')}.png").write_bytes(base64.b64decode(png))

wait_http(BASE)
chrome, prof, own, c = start_chrome(extra=["--disable-background-networking", "--disable-component-update", "--no-pings"])
try:
    for m in ("Runtime", "Page", "Network"):
        c.call(m + ".enable")
    c.call("Network.setBypassServiceWorker", bypass=True)
    for who in PEOPLE:
        for lang in ("en", "he"):
            run(lang, 375, 812, True, "light", who)
            run(lang, 1440, 900, False, "dark", who)
    run("en", 375, 812, True, "dark", "owe")
    run("he", 1440, 900, False, "light", "owe")
    # Keyboard: Enter and Space on the lines, from closed.
    c.value("document.querySelectorAll('.trace, .trace-step').forEach((d) => { d.open = false; }); document.querySelector('.trace > summary').focus()")
    key("Enter", 13, "\r")
    ok("keyboard: Enter opens it", state()["open"])
    key("Tab", 9)
    ok("keyboard: Tab goes to the first row", c.value("document.activeElement.parentElement.dataset.step") == "income")
    ring = c.value("getComputedStyle(document.activeElement).outlineStyle")
    ok("keyboard: the row in focus has a ring", ring == "solid", ring)
    key(" ", 32, " ")
    ok("keyboard: Space opens the row", state()["opened"] == 1)
    # Paper: an open sum is printed, a closed one is not.
    shown = "document.querySelector('.trace').getClientRects().length > 0"
    c.call("Emulation.setEmulatedMedia", media="print")
    ok("print: an open sum is on the page", c.value(shown))
    c.value("document.querySelector('.trace').open = false")
    ok("print: a closed sum is not", not c.value(shown))
finally:
    stop_chrome(chrome, prof, own)
    server.terminate()
bad = [n for n, good in results if not good]
print(f"{len(results) - len(bad)} of {len(results)} passed")
sys.exit(1 if bad else 0)
