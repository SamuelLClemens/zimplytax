"""ZT-CALM proof, English and Hebrew at 375 px, with invented answers.
1. The "?" of the Explain button stays inside a round circle with text at 100 and 200 percent.
2. The forms page shifts less than 0.1 while the files are made on a slow line (5 loads each), at 200 percent text and when
   a PDF fails; the download link is out of sight until ready; a stalled form list still leaves a page that says "Filling".
3. "Delete everything" is drawn in the warning colour (text 4.5 to 1 or better, light and dark) and still asks first.
4. The footer shows the date of the running release beside its version, in the right visual order in Hebrew.
Usage: python3 -I scripts/verify_calm.py <site_dir> <out_dir>   (needs the tool sandbox off)"""
import base64, json, subprocess, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from cdp import start_chrome, stop_chrome, free_port, wait_http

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
    print(("ok   " if cond else "BAD  ") + name, "" if cond else str(detail)[:300], flush=True)

# Invented answers, typed as the interview stores them. A full year abroad, one foreign account.
FULL = {"status": "single", "taxpayerAge65": False, "taxpayerBlind": False, "canBeClaimedAsDependent": False, "qualifyingChildren": 0,
        "otherDependents": 0, "wages": 120000, "federalWithholding": 5000, "socialSecurityTaxWithheld": 7440, "medicareTaxWithheld": 1740,
        "medicareWages": 120000, "qualifiedTipsOrOvertime": False, "taxableInterest": 0, "estimatedTaxPayments": 0, "otherIncome": False, "taxHomeForeign": True,
        "citizenship": "citizen", "test": "bfr", "qualifyingDays": 365, "travelDaysLost": 0, "totalWorkdays": 250, "usWorkdays": 0,
        "claimHousing": False, "israeliTax": 0, "ftcCarryover": 0, "foreignTrust": False, "lastState": "other", "usDays": [],
        "accounts": [{"name": "Example Bank", "country": "Israel", "maxBalance": 12000}]}

SETTLED = "!!document.querySelector('#view h1, #view h2') && document.getElementById('view').dataset.route === location.hash"
FRAMES = "new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))"
MARK = """(() => { const m = document.querySelector('#view .explain-mark'), r = m.getBoundingClientRect(), g = document.createRange();
  g.selectNodeContents(m); const t = g.getBoundingClientRect(), b = m.closest('button').getBoundingClientRect();
  return JSON.stringify({ circle: [r.left, r.top, r.width, r.height], glyph: [t.left, t.top, t.width, t.height], button: [b.left, b.right],
    inside: t.left >= r.left - 0.5 && t.right <= r.right + 0.5 && t.top >= r.top - 0.5 && t.bottom <= r.bottom + 0.5,
    round: Math.abs(r.width - r.height) < 0.5, sw: document.documentElement.scrollWidth }); })()"""
WATCH = """window.__cls = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; })
  .observe({ type: 'layout-shift' })"""
# Text colour of a button against the first filled background behind it.
RATIO = """(sel) => { const e = document.querySelector(sel); const rgb = (s) => (s.match(/[\\d.]+/g) || []).map(Number);
  const lum = (c) => { const f = c.slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; };
  let b = [255, 255, 255]; for (let n = e; n; n = n.parentElement) { const c = rgb(getComputedStyle(n).backgroundColor); if (c.length === 3 || c[3] > 0) { b = c; break; } }
  const [x, y] = [lum(rgb(getComputedStyle(e).color)), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); }"""

wait_http(BASE)
chrome, prof, own, c = start_chrome(extra=["--disable-background-networking", "--disable-component-update", "--no-pings"])

def settle():
    c.wait_for(SETTLED, 30)
    c.value(FRAMES, wait=True)

def route(hash_):
    c.value(f"location.hash = {json.dumps(hash_)}")
    settle()

def picture(name, selector=None):
    """The window, or the window scrolled so that the element is in it."""
    top = c.value(f"(document.querySelector({json.dumps(selector)}).scrollIntoView({{block: 'center'}}), window.scrollY)") if selector else c.value("window.scrollY")
    png = c.call("Page.captureScreenshot", format="png", clip={"x": 0, "y": top, "width": 375, "height": 812, "scale": 1})["data"]
    (OUT / f"{name}.png").write_bytes(base64.b64decode(png))

def answer():
    c.value(f"(async () => {{ const a = await import('./js/lib/answers.js'); for (const [k, v] of Object.entries({json.dumps(FULL)})) a.setAnswer(k, v); return 1; }})()", wait=True)

def start(lang, tag):
    c.go(BASE + f"?lang={lang}&p={tag}", ready="!!document.querySelector('#view h1, #view h2')")
    settle()

try:
    for m in ("Runtime", "Log", "Page", "Network"):
        c.call(m + ".enable")
    c.call("Emulation.setDeviceMetricsOverride", width=375, height=812, deviceScaleFactor=1, mobile=True)
    c.call("Network.setBypassServiceWorker", bypass=True)
    for lang in ("en", "he"):
        # 1. The "?" in its circle.
        start(lang, "mark")
        route("#/interview")
        for size in (100, 200):
            c.value(f"document.documentElement.style.fontSize='{size}%'")
            c.value(FRAMES, wait=True)
            d = json.loads(c.value(MARK))
            ok(f"{lang} {size}%: the ? is inside its round circle, nothing scrolls sideways",
               d["inside"] and d["round"] and d["sw"] <= 375 and d["button"][0] >= 0 and d["button"][1] <= 375, d)
            picture(f"explain-{lang}-{size}", "#view .explain-btn")
        c.value("document.documentElement.style.fontSize=''")

        # 4. The footer date.
        line = c.value("document.getElementById('version').textContent")
        iso = c.value("import('./js/release.js').then((m) => m.RELEASE_DATE, () => '')", wait=True)
        want = ""
        if iso:
            y, mo, day = (int(x) for x in iso.split("-"))
            want = WORDS[lang]["cal.longDate"].replace("{year}", str(y)).replace("{month}", WORDS[lang][f"cal.month.{mo}"]).replace("{day}", str(day))
        version = json.loads((SITE / "asset-manifest.json").read_text())["version"]
        ok(f"{lang}: the footer shows the version and its date", bool(want) and version in line and want in line, line)
        # Where the version, the day and the year are drawn: left to right in English, right to left in Hebrew.
        xs = json.loads(c.value("""((words) => { const line = document.getElementById('version'), nodes = [], w = document.createTreeWalker(line, NodeFilter.SHOW_TEXT);
          while (w.nextNode()) nodes.push(w.currentNode);
          const all = nodes.map((n) => n.data).join('');
          const x = (at) => { for (const n of nodes) { if (at < n.data.length) { const r = document.createRange(); r.setStart(n, at); r.setEnd(n, at + 1); const b = r.getBoundingClientRect(); return [Math.round(b.top), b.left]; } at -= n.data.length; } };
          const day = all.lastIndexOf(words.date);
          return JSON.stringify([x(all.indexOf(words.version)), x(day + words.date.indexOf(words.day)), x(day + words.date.indexOf(words.year))]); })(%s)"""
          % json.dumps({"version": version, "date": want, "day": str(day), "year": str(y)} if want else {"version": version, "date": version, "day": version, "year": version})))
        order = sorted(xs, key=lambda p: (p[0], p[1] if lang == "en" else -p[1]))
        ok(f"{lang}: version, day and year are drawn in reading order", bool(want) and xs == order, xs)
        picture(f"footer-{lang}", "#version")

        # 3. The delete button.
        for scheme in ("light", "dark"):
            c.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-color-scheme", "value": scheme}])
            route("#/privacy"); route("#/save")
            d = json.loads(c.value("""(() => { const b = [...document.querySelectorAll('#view button')].find((e) => e.textContent === %s); b.id = 'calm-ask';
              const p = document.createElement('i'); p.style.color = 'var(--error)'; document.body.append(p); const want = getComputedStyle(p).color; p.remove();
              const s = getComputedStyle(b); return JSON.stringify({ colour: s.color, want, ring: s.boxShadow }); })()""" % json.dumps(WORDS[lang]["save.delete"])))
            ratio = c.value(f"({RATIO})('#calm-ask')")
            ok(f"{lang} {scheme}: Delete everything is in the warning colour, text and ring", d["colour"] == d["want"] and d["want"] in d["ring"], d)
            ok(f"{lang} {scheme}: its text is 4.5 to 1 or better", ratio >= 4.5, ratio)
            picture(f"delete-{lang}-{scheme}", "#calm-ask")
            answer()
            c.value("document.getElementById('calm-ask').click()")
            sure = json.loads(c.value("""(() => { const b = [...document.querySelectorAll('#view button')].find((e) => e.textContent === %s); b.id = 'calm-sure';
              return JSON.stringify({ shown: !b.hidden, focus: document.activeElement === b }); })()""" % json.dumps(WORDS[lang]["save.sure"])))
            kept = c.value("import('./js/lib/answers.js').then((m) => Object.keys(m.getAnswers()).length)", wait=True)
            ok(f"{lang} {scheme}: one tap only asks, nothing is deleted yet", sure["shown"] and sure["focus"] and kept == len(FULL), [sure, kept])
            warned = c.value("""(() => { const p = document.createElement('i'); p.style.color = 'var(--error)'; document.body.append(p); const want = getComputedStyle(p).color;
              p.remove(); return getComputedStyle(document.querySelector('#calm-sure')).backgroundColor === want; })()""")
            ok(f"{lang} {scheme}: the confirm button is filled in the warning colour", warned is True, warned)
            ratio = c.value(f"({RATIO})('#calm-sure')")
            ok(f"{lang} {scheme}: the confirm button is readable (4.5 to 1)", ratio >= 4.5, ratio)
            picture(f"delete-sure-{lang}-{scheme}", "#calm-sure")
            c.value("document.getElementById('calm-sure').click()")
            c.wait_for("import('./js/lib/answers.js').then((m) => Object.keys(m.getAnswers()).length === 0)", 30)
            ok(f"{lang} {scheme}: the second tap deletes", c.value("import('./js/lib/answers.js').then((m) => Object.keys(m.getAnswers()).length)", wait=True) == 0)
        c.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-color-scheme", "value": "light"}])

    # 2. The forms page, on a slow line so that the page is painted before the files are ready.
    c.call("Network.setCacheDisabled", cacheDisabled=True)
    for lang in ("en", "he"):
        for size, loads in ((100, 5), (200, 1)):
            shifts = []
            for n in range(loads):
                c.call("Network.emulateNetworkConditions", offline=False, latency=0, downloadThroughput=-1, uploadThroughput=-1)
                start(lang, f"forms{size}{n}")
                answer()
                c.value(f"document.documentElement.style.fontSize='{'' if size == 100 else '200%'}'")
                route("#/result")
                c.call("Network.emulateNetworkConditions", offline=False, latency=200, downloadThroughput=400000, uploadThroughput=90000)
                c.value(WATCH)
                c.value("location.hash = '#/forms'")
                settle()
                if n == 0:
                    picture(f"forms-filling-{lang}-{size}")
                    early = json.loads(c.value("""(() => { const a = document.querySelector('#view .col a.btn.wide');
                      return JSON.stringify(a ? { href: a.getAttribute('href'), visibility: getComputedStyle(a).visibility } : null); })()"""))
                    ok(f"{lang} {size}%: no download button is shown before the file is ready",
                       early is not None and (early["href"] is not None or early["visibility"] == "hidden"), early)
                ready = c.wait_for("!!document.querySelector('#view a[download][href]')", 90)
                c.sleep(600)
                if n == 0:
                    picture(f"forms-done-{lang}-{size}")
                    listed = c.value("[...document.querySelectorAll('#view .col ul li')].slice(0, 12).map((li) => li.textContent.slice(0, 30)).join(' | ')")
                    print(f"INFO {lang} {size}%: listed: {listed}", flush=True)
                shifts.append(round(c.value("window.__cls"), 4) if ready else 99)
                if not ready:  # the next loads would fail the same way, each after 90 seconds
                    break
            print(f"INFO {lang} {size}%: forms page layout shift {shifts}", flush=True)
            ok(f"{lang} {size}%: forms page layout shift under 0.1", max(shifts) < 0.1, shifts)

    errors = lambda: [e for e in c.events if e.get("method") == "Runtime.exceptionThrown" or (e.get("method") == "Log.entryAdded" and e["params"]["entry"]["level"] == "error")]
    bad = errors()
    ok("no console errors", not bad, str(bad)[:300])

    # Below, requests are broken on purpose, so these come after the console check.
    failed_word = WORDS["en"]["forms.failed"].split("{")[0]
    status = "(document.querySelector('#view [role=status]')?.textContent || '')"
    blank = "document.querySelectorAll('#view .col > ul.list li').length"
    for name, pattern in (("a PDF fails", "*f1040.pdf"), ("the form list fails", "*form-maps.json"), ("the form list stalls", "*form-maps.json")):
        c.call("Network.emulateNetworkConditions", offline=False, latency=0, downloadThroughput=-1, uploadThroughput=-1)
        start("en", "broken" + str(len(results)))
        answer()
        route("#/result")
        c.value(WATCH)
        if name == "the form list stalls":
            c.call("Fetch.enable", patterns=[{"urlPattern": pattern}])
            c.value("location.hash = '#/forms'")
            drawn = c.wait_for(f"{status} === {json.dumps(WORDS['en']['forms.filling'])} && {blank} > 0", 30)
            c.sleep(1500)
            held = [e["params"]["requestId"] for e in c.events if e.get("method") == "Fetch.requestPaused"]
            ok(f"{name}: the page appears, says it is filling and lists what is left blank", drawn and held, [drawn, held, c.value(blank)])
            for request in held:
                c.call("Fetch.continueRequest", requestId=request)
            c.call("Fetch.disable")
            ready = c.wait_for("!!document.querySelector('#view a[download][href]')", 60)
            c.sleep(600)
            shift = round(c.value("window.__cls"), 4)
            ok(f"{name}: when it arrives the files are made and the page shifts less than 0.1", ready and shift < 0.1, [ready, shift])
        else:
            c.call("Network.setBlockedURLs", urls=[pattern])
            c.call("Network.emulateNetworkConditions", offline=False, latency=200, downloadThroughput=400000, uploadThroughput=90000)
            c.value("location.hash = '#/forms'")
            told = c.wait_for(f"{status}.startsWith({json.dumps(failed_word)})", 60)
            c.sleep(600)
            shift = round(c.value("window.__cls"), 4)
            ok(f"{name}: the page says so, keeps the blank list and shifts less than 0.1",
               told and shift < 0.1 and c.value(blank) > 0, [told, shift, c.value(blank)])
            picture(f"forms-failed-{pattern[1:].split('.')[0]}")
            c.call("Network.setBlockedURLs", urls=[])
        print(f"INFO {name}: layout shift {shift}", flush=True)
finally:
    stop_chrome(chrome, prof, own)
    server.terminate()

failed = 0
for name, good, detail in results:
    print(("PASS " if good else "FAIL ") + name + ("" if good else f"  [{detail}]"))
    failed += not good
print("ALL PASS" if not failed else f"{failed} FAILED")
sys.exit(1 if failed else 0)
