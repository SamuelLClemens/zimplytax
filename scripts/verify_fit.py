"""ZT-FIT proof: the calendar fits with large text, and the Hebrew page starts in Hebrew.
1. Calendar, English and Hebrew, 375 px, text at 100, 125, 150, 175 and 200 percent: in all 12 months every button lies
   inside the screen, is 44 px tall or more and is not cut, nothing scrolls sideways, the week starts on Sunday.
2. Hebrew start page on a slow line, 5 loads: no frame shows an English word of index.html, layout shift under 0.1. The
   English page is measured the same way. When the Hebrew file does not load, the page goes back to English, left to right.
3. Dates are written in words, in the order of the language.
Usage: python3 -I scripts/verify_fit.py <site_dir> <out_dir>   (needs the tool sandbox off)"""
import base64, json, subprocess, sys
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

MOUNT = """(async () => { const { buildCalendar } = await import('./js/lib/calendar.js'); const v = document.getElementById('view');
  const card = document.createElement('section'); card.className = 'question'; card.append(buildCalendar(2026, new Set(['2026-01-05']), () => {})); v.replaceChildren(card); return 'ok'; })()"""
MEASURE = """(() => { const W = document.documentElement.clientWidth, out = { bad: [], sw: document.documentElement.scrollWidth, n: 0 };
  for (const b of document.querySelectorAll('.calendar button, .calendar input, .cal-title')) { if (!b.offsetParent) continue; out.n++;
    const r = b.getBoundingClientRect(), tap = b.tagName === 'BUTTON';
    if (r.left < 0 || r.right > W || (tap && r.height < 44) || b.scrollWidth > b.clientWidth + 1) out.bad.push((b.textContent || b.id) + ' ' + [r.left, r.right, r.height, b.scrollWidth, b.clientWidth].map(Math.round)); }
  const box = (s) => document.querySelector(s).getBoundingClientRect(), t = box('.cal-title'), bs = [...document.querySelectorAll('.cal-nav button')].map((b) => b.getBoundingClientRect());
  const hit = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
  out.overlap = hit(t, bs[0]) || hit(t, bs[1]) || hit(bs[0], bs[1]);
  const m = document.querySelector('.cal-month:not([hidden])'); out.first = m.querySelector('.cal-wd').textContent; out.pads = m.querySelectorAll('.cal-pad').length;
  out.title = document.querySelector('.cal-title').textContent; return JSON.stringify(out); })()"""
# Runs before the page: notes every word of index.html that a person could see, frame by frame, and adds up the layout shift.
WATCH = """(() => { if (window !== top) return; window.__seen = new Set(); window.__cls = 0;
  new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
  const look = () => { for (const e of document.querySelectorAll('[data-i18n]')) if (e.getClientRects().length && getComputedStyle(e).visibility === 'visible') window.__seen.add(e.dataset.i18n + '=' + e.textContent);
    requestAnimationFrame(look); }; requestAnimationFrame(look); })()"""

wait_http(BASE)
chrome, prof, own, c = start_chrome(extra=["--disable-background-networking", "--disable-component-update", "--no-pings"])
READY = "!!document.querySelector('#view h1, #view h2')"
try:
    for m in ("Runtime", "Log", "Page", "Network"):
        c.call(m + ".enable")
    c.call("Emulation.setDeviceMetricsOverride", width=375, height=812, deviceScaleFactor=1, mobile=True)
    for lang in ("en", "he"):
        w = WORDS[lang]
        c.go(BASE + f"?lang={lang}&p=cal", ready=READY)
        for size in (100, 125, 150, 175, 200):
            c.value(f"document.documentElement.style.fontSize='{size}%'")
            c.value(MOUNT, wait=True)
            bad, seen = [], 0
            for month in range(12):
                s = json.loads(c.value(MEASURE)); seen += s["n"]
                bad += [f"{s['title']}: {b}" for b in s["bad"]] + ([f"{s['title']}: buttons and month overlap"] if s["overlap"] else []) + ([f"{s['title']}: page is {s['sw']} px wide"] if s["sw"] > 375 else [])
                if size == 100 and month == 0:
                    ok(f"{lang}: the week starts on Sunday and January 1, 2026 is a Thursday", s["first"] == w["cal.wd.7"] and s["pads"] == 4, s)
                if month == 8 and size in (100, 200):
                    top = c.value("(document.querySelector('.cal-nav').scrollIntoView(), window.scrollY)")   # the clip counts from the top of the page
                    png = c.call("Page.captureScreenshot", format="png", clip={"x": 0, "y": top, "width": 375, "height": 812, "scale": 1})["data"]
                    (OUT / f"calendar-{lang}-{size}.png").write_bytes(base64.b64decode(png))
                c.value("document.querySelectorAll('.cal-nav button')[1].click()")
            ok(f"{lang} {size}%: every calendar button is whole and on the screen in 12 months", seen > 365 and s["title"] == w["cal.monthLabel"].replace("{month}", w["cal.month.12"]).replace("{year}", "2026") and not bad, bad[:5])
        c.value("document.documentElement.style.fontSize=''")
        d = json.loads(c.value("""(async () => { const { longDate } = await import('./js/lib/i18n.js'), { describeAnswer, validate } = await import('./js/lib/interview.js');
          return JSON.stringify([longDate('2026-06-30'), longDate('x'), describeAnswer({ id: 'a', type: 'date' }, { a: '2025-07-01' }), validate({ type: 'date' }, '2026-07-01', {}, '2026-12-08')]); })()""", wait=True))
        want = {"en": ("June 30, 2026", "July 1, 2025", "June 30, 2027"), "he": ("30 \u05d1\u05d9\u05d5\u05e0\u05d9 2026", "1 \u05d1\u05d9\u05d5\u05dc\u05d9 2025", "30 \u05d1\u05d9\u05d5\u05e0\u05d9 2027")}[lang]
        ok(f"{lang}: dates are in words, in the order of the language", d[0] == want[0] and d[1] == "x" and d[2] == want[1] and want[2] in d[3], d)

    c.call("Page.addScriptToEvaluateOnNewDocument", source=WATCH)
    c.call("Network.setCacheDisabled", cacheDisabled=True)
    c.call("Network.setBypassServiceWorker", bypass=True)
    c.call("Network.emulateNetworkConditions", offline=False, latency=200, downloadThroughput=200000, uploadThroughput=90000)
    for lang in ("en", "he"):
        shifts, english = [], set()
        for n in range(5):
            c.go(BASE + f"?lang={lang}&p=load{n}", ready=READY); c.sleep(600)
            seen, cls = json.loads(c.value("JSON.stringify([[...window.__seen], window.__cls])"))
            shifts.append(round(cls, 4))
            words = [x for x in seen if x.split("=", 1)[0] in WORDS["en"]]
            ok(f"{lang} load {n + 1}: the words were watched", len(words) >= 4, seen)
            if lang == "he":
                english |= {x for x in words if x.split("=", 1)[1] == WORDS["en"][x.split("=", 1)[0]] != WORDS["he"][x.split("=", 1)[0]]}
        ok(f"{lang}: layout shift under 0.1 in 5 loads", max(shifts) < 0.1, shifts)
        print(f"INFO {lang}: layout shift in 5 loads {shifts}")
        if lang == "he":
            ok("he: no frame showed an English word", not english, sorted(english))
            shot(c, OUT / "start-he.png", 375, 812)
    ok("he: the draft note in index.html is the text of the strings file", WORDS["he"]["page.hebrewDraft"] in (SITE / "index.html").read_text(encoding="utf-8"))
    bad = [e for e in c.events if e.get("method") == "Runtime.exceptionThrown" or (e.get("method") == "Log.entryAdded" and e["params"]["entry"]["level"] == "error")]
    ok("no console errors", not bad, str(bad)[:300])
    c.call("Network.setBlockedURLs", urls=["*data/i18n/he.json*"])
    c.go(BASE + "?lang=he&p=blocked", ready=READY)
    c.wait_for("!document.documentElement.classList.contains('wait-words')", 10)
    s = json.loads(c.value("JSON.stringify([document.documentElement.lang, document.documentElement.dir, getComputedStyle(document.querySelector('.practice')).visibility, getComputedStyle(document.querySelector('.draft-note')).display])"))
    ok("Hebrew file missing: the page is English again, left to right, banner visible", s == ["en", "ltr", "visible", "none"], s)
finally:
    stop_chrome(chrome, prof, own)
    server.terminate()

failed = 0
for name, good, detail in results:
    print(("PASS " if good else "FAIL ") + name + ("" if good else f"  [{detail}]"))
    failed += not good
print("ALL PASS" if not failed else f"{failed} FAILED")
sys.exit(1 if failed else 0)
