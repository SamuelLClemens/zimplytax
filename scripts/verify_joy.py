"""ZT-JOY proof: the guide walks the trail and praises what is really done.
One invented person answers every page at 375 px: English light, Hebrew dark, English with reduced motion. On every page:
the part has its name, the guide stands on the end of the bar (mirrored in Hebrew), while it walks it never crosses a word
and nothing else moves. Praise comes once per finished part, never after a reload or on the way back. The hard pages offer
help and the guide changes with the explain bubble. A tapped answer settles. With reduced motion nothing is animated and
the words are the same. Text at 200 percent fits.
Usage: python3 -I scripts/verify_joy.py <site_dir> <out_dir>   (needs the tool sandbox off)"""
import json, subprocess, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from cdp import start_chrome, stop_chrome, shot, free_port, wait_http, fill_members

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

FULL = {"status": "single", "taxpayerAge65": "no", "taxpayerBlind": "no", "canBeClaimedAsDependent": "no", "qualifyingChildren": "0",
        "otherDependents": "0", "wages": "120000", "federalWithholding": "5000", "socialSecurityTaxWithheld": "7440", "medicareTaxWithheld": "1740",
        "medicareWages": "120000", "qualifiedTipsOrOvertime": "no", "taxableInterest": "0", "estimatedTaxPayments": "0", "otherIncome": "no", "taxHomeForeign": "yes",
        "citizenship": "citizen", "test": "bfr", "qualifyingDays": "365", "travelDaysLost": "0", "totalWorkdays": "250", "usWorkdays": "0",
        "claimHousing": "no", "israeliTax": "0", "ftcCarryover": "0", "foreignTrust": "no", "lastState": "other"}
GRAPH = json.loads((SITE / "data" / "interview.json").read_text(encoding="utf-8"))
HARD = {q["id"] for q in GRAPH["questions"] if q.get("hard")}
VIEW = "!!document.querySelector('#view h1, #view h2')"

# Follows the guide for 700 ms, then reports where it stands.
PAGE = """(async () => { const $ = (s) => document.querySelector('#view ' + s), box = (e) => e.getBoundingClientRect();
  const hit = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
  const words = [...document.querySelectorAll('.practice, .draft-note, #view .part, #view .says, #view h1')].filter((e) => e.offsetParent);
  const out = { part: $('.part span').textContent, name: $('.part-name').textContent, says: $('.says') ? $('.says').textContent.trim() : '', mood: $('.walker img').dataset.mood, crossed: [], xs: [],
    walks: $('.walker').classList.contains('walk'), anims: document.getAnimations().filter((a) => a.playState === 'running').length, settled: document.querySelectorAll('.choice.settle').length,
    announced: document.getElementById('announce').textContent, ids: [$('form [id^=q-title]'), ...document.querySelectorAll('#view [id^=q-title]')].filter(Boolean).map((e) => e.id.slice(8)) };
  let shift = 0; const po = new PerformanceObserver((l) => { for (const e of l.getEntries()) shift += e.value; }); po.observe({ type: 'layout-shift' });
  const end = performance.now() + 700;
  while (performance.now() < end) { const g = box($('.walker img')); out.xs.push(Math.round(g.left)); for (const w of words) if (hit(g, box(w))) out.crossed.push(w.textContent.slice(0, 20)); await new Promise((r) => requestAnimationFrame(r)); }
  po.disconnect(); const g = box($('.walker img')), p = $('progress'), b = box(p), at = p.value / p.max, rtl = document.documentElement.dir === 'rtl';
  out.off = Math.round(Math.abs((g.left + g.right) / 2 - (rtl ? b.right - at * b.width : b.left + at * b.width)) * 10) / 10;
  out.feet = Math.round(g.bottom - b.top); out.shift = shift; out.sw = document.documentElement.scrollWidth; out.xs = [...new Set(out.xs)];
  out.stops = document.querySelectorAll('#view .stops i').length; out.done = document.querySelectorAll('#view .stops i.done').length; out.full = at === 1;
  return JSON.stringify(out); })()"""

wait_http(BASE)
chrome, prof, own, c = start_chrome(extra=["--disable-background-networking", "--disable-component-update", "--no-pings"])
def settle():
    c.wait_for(VIEW + " && document.getElementById('view').dataset.route === location.hash", 30)
    c.value("new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))", wait=True)
def tap(selector):
    """A real tap in the middle of the element, then what is animated on it."""
    x, y = json.loads(c.value(f"(() => {{ const e = document.querySelector({json.dumps(selector)}); e.scrollIntoView({{block:'center'}}); const r = e.getBoundingClientRect(); return JSON.stringify([r.left + r.width / 2, r.top + r.height / 2]); }})()"))
    for kind in ("mousePressed", "mouseReleased"):
        c.call("Input.dispatchMouseEvent", type=kind, x=x, y=y, button="left", clickCount=1)
    return c.value(f"getComputedStyle(document.querySelector({json.dumps(selector)})).animationName")

try:
    for m in ("Runtime", "Log", "Page", "Network"):
        c.call(m + ".enable")
    c.call("Emulation.setDeviceMetricsOverride", width=375, height=812, deviceScaleFactor=1, mobile=True)
    said = {}
    for lang, scheme, still in (("en", "light", False), ("he", "dark", False), ("en", "light", True)):
        tag, w = f"{lang} {scheme}{' reduced' if still else ''}", WORDS[lang]
        c.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-color-scheme", "value": scheme}, {"name": "prefers-reduced-motion", "value": "reduce" if still else "no-preference"}])
        c.go(BASE + f"?lang={lang}&p={tag.replace(' ', '')}#/interview", ready=VIEW); settle()
        pages, part = [], 1
        for _ in range(60):
            h = c.value("location.hash")
            if h == "#/review":
                break
            qid = h.split("?")[0].split("/")[-1]
            qid = "status" if qid == "interview" else qid
            s = json.loads(c.value(PAGE, wait=True)); s["id"] = qid; pages.append(s)
            n = next((i for i in range(1, 6) if s["part"] == w["interview.progressText"].replace("{index}", str(i)).replace("{total}", "5")), 0)
            s["n"], s["new"] = n, n > part
            hard = qid in HARD or bool(HARD & set(s["ids"]))
            want = " ".join(([w[f"joy.done.{n - 1}"]] if n > part else []) + ([w["joy.hard"]] if hard else []))
            ok(f"{tag} {qid}: the part has its name", n and s["name"] == w[f"joy.part.{n}"], s)
            ok(f"{tag} {qid}: the guide says what is true here", s["says"] == want, (s["says"], want))
            ok(f"{tag} {qid}: the guide stands on the end of the bar", s["off"] <= 1.5 and 0 <= s["feet"] <= 12, (s["off"], s["feet"]))
            ok(f"{tag} {qid}: five stops, the finished ones filled", s["stops"] == 5 and s["done"] == (5 if s["full"] else n - 1), (s["stops"], s["done"]))
            ok(f"{tag} {qid}: the guide crosses no word and nothing else moves", not s["crossed"] and s["shift"] == 0 and s["sw"] <= 375, (s["crossed"][:2], s["shift"], s["sw"]))
            ok(f"{tag} {qid}: no answer settles by itself", s["settled"] == 0, s["settled"])
            if still:
                ok(f"{tag} {qid}: nothing is animated", s["anims"] == 0 and len(s["xs"]) == 1, (s["anims"], s["xs"][:5]))
            if n > part:
                shot(c, OUT / f"part{n}-{tag.replace(' ', '-')}.png", 375, 812)
            if qid == "taxHomeForeign":
                btn = "document.querySelector('#view .explain-btn').click(); JSON.stringify([document.querySelector('.walker img').dataset.mood, document.querySelector('.says').textContent])"
                a, b = json.loads(c.value(btn)), json.loads(c.value(btn))
                ok(f"{tag}: on a hard page the guide and its line change with the bubble", s["mood"] == "calm" and a[0] == "think" and w["joy.hardOpen"] in a[1] and b[0] == "calm" and w["joy.hard"] in b[1], (s["mood"], a, b))
            if qid == "status":
                name = tap("#view .choice")
                ok(f"{tag}: a tapped answer {'stays still' if still else 'settles'}", name == ("none" if still else "settle"), name)
            part = max(part, n)
            fill_members(c, qid, FULL)
            c.value("document.querySelector('form.question').requestSubmit()"); settle()
        ok(f"{tag}: every page answered", c.value("location.hash") == "#/review" and len(pages) > 10, (c.value("location.hash"), len(pages)))
        ok(f"{tag}: praise at each of the 4 finished parts", [p["n"] for p in pages if p["new"]] == [2, 3, 4, 5], [(p["id"], p["n"]) for p in pages])
        said[tag] = [(p["id"], p["says"], p["part"]) for p in pages]
        if not still:
            walked = [p for p in pages if p["walks"]]
            ok(f"{tag}: the guide walks from page to page", len(walked) == len(pages) - 1 and all(len(p["xs"]) > 1 for p in walked), [(p["id"], p["walks"], len(p["xs"])) for p in pages])
        # back and forward again: no second praise
        first = next((p["id"] for p in pages if p["n"] == 2), "wages")
        for where in ("status", first):
            c.value(f"location.hash='#/interview/{where}'"); settle()
        s = json.loads(c.value(PAGE, wait=True))
        ok(f"{tag}: the same praise does not come twice", s["says"] == "", s["says"])
        c.value("document.documentElement.style.fontSize='200%'"); c.value("location.hash='#/interview/taxHomeForeign'"); settle()
        c.sleep(800)   # the size change itself must be over before anything is measured
        s = json.loads(c.value(PAGE, wait=True))
        ok(f"{tag}: text at 200% fits and the guide crosses no word", s["sw"] <= 375 and not s["crossed"] and s["off"] <= 1.5, s)
        shot(c, OUT / f"text200-{tag.replace(' ', '-')}.png", 375, 812)
        # opened in the middle with nothing answered before: no praise
        c.go(BASE + f"?lang={lang}&q={tag.replace(' ', '')}#/interview/wages", ready=VIEW); settle()
        s = json.loads(c.value(PAGE, wait=True))
        ok(f"{tag}: no praise for parts that are still open", s["says"] == "" and not s["walks"], s)
        c.value("location.hash='#/interview/foreignTrust'"); settle()
        s = json.loads(c.value(PAGE, wait=True))
        ok(f"{tag}: no praise after a jump over open questions", not any(w[f"joy.done.{i}"] in s["says"] for i in range(1, 5)), s["says"])
    ok("reduced motion shows the same words", said["en light"] == said["en light reduced"])
    bad = [e for e in c.events if e.get("method") == "Runtime.exceptionThrown" or (e.get("method") == "Log.entryAdded" and e["params"]["entry"]["level"] == "error")]
    ok("no console errors", not bad, str(bad)[:300])
finally:
    stop_chrome(chrome, prof, own)
    server.terminate()

failed = 0
for name, good, detail in results:
    print(("PASS " if good else "FAIL ") + name + ("" if good else f"  [{detail}]"))
    failed += not good
print("ALL PASS" if not failed else f"{failed} FAILED")
sys.exit(1 if failed else 0)
