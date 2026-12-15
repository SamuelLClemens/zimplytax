"""T6 proof: the fictional sample W-2 picture fills boxes 1, 2, 4, 5 and 6 through the real UI, at 375 and 1440 px.
Checks: no reader file is requested before a picture is chosen, the five boxes read as 120000, 5000, 7440, 120000 and
1740, each box screen shows a crop and can be confirmed, the interview then holds the numbers, the manual
fallback (typing, no picture) works, a second W-2 is added, no horizontal scroll, taps 44 px or more, no
console errors, and every request Chrome made was same-origin.
Usage: python3 -I scripts/verify_w2.py <site_dir> <out_dir>   (needs the tool sandbox off)"""
import json, subprocess, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from cdp import start_chrome, stop_chrome, shot, free_port, wait_http, read_netlog

ROOT = Path(__file__).resolve().parent.parent
SITE, OUT = Path(sys.argv[1]).resolve(), Path(sys.argv[2])
IMAGE = ROOT / "scripts" / "fixtures" / "w2-sample.png"
OUT.mkdir(parents=True, exist_ok=True)
port = free_port()
BASE = f"http://127.0.0.1:{port}/"
server = subprocess.Popen([sys.executable, "-I", str(ROOT / "scripts" / "headers_server.py"), str(port), str(SITE)],
                          stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
wait_http(BASE)
NETLOG = OUT / "netlog.json"
chrome, prof, own, c = start_chrome(extra=["--disable-background-networking", "--disable-component-update", "--no-pings",
                                            f"--log-net-log={NETLOG}", "--net-log-capture-mode=Default"])
results = []
def ok(name, cond, detail=""):
    results.append((name, bool(cond), detail))
EXPECT = [("1", "120000"), ("2", "5000"), ("4", "7440"), ("5", "120000"), ("6", "1740")]
SUBMIT = "document.querySelector('form.question').requestSubmit()"
def click_text(txt, starts=False):
    test = "b.textContent.startsWith(%r)" % txt if starts else "b.textContent===%r" % txt
    return "[...document.querySelectorAll('button')].find(b=>%s).click()" % test
try:
    c.call("Runtime.enable"); c.call("Log.enable"); c.call("Page.enable"); c.call("Network.enable"); c.call("DOM.enable")
    for w, hgt, mobile in ((1440, 900, False), (375, 812, True)):
        c.call("Emulation.setDeviceMetricsOverride", width=w, height=hgt, deviceScaleFactor=1, mobile=mobile)
        c.call("Page.navigate", url=BASE + "#/interview/wages"); c.sleep(1200)
        c.call("Page.reload"); c.sleep(1200)
        def layout(tag):
            sw = c.value("document.documentElement.scrollWidth")
            ok(f"{tag} {w}: no horizontal scroll", sw <= w, f"scrollWidth {sw}")
            small = c.value("""[...document.querySelectorAll('a,button,input:not([type=file]),label.choice')].filter(e=>e.offsetParent && !e.classList.contains('skip'))
              .map(e=>[(e.textContent||e.id).trim().slice(0,24), Math.round(e.getBoundingClientRect().height)]).filter(x=>x[1]<44)""")
            ok(f"{tag} {w}: tap targets >= 44px", not small, small)
        def snap(tag):
            full = c.value("document.documentElement.scrollHeight")
            c.call("Emulation.setDeviceMetricsOverride", width=w, height=max(hgt, full), deviceScaleFactor=1, mobile=mobile)
            c.sleep(150); shot(c, OUT / f"{tag}-{w}.png", w, max(hgt, full))
            c.call("Emulation.setDeviceMetricsOverride", width=w, height=hgt, deviceScaleFactor=1, mobile=mobile)
        def reader_requests():
            return [e for e in c.events if e.get("method") == "Network.requestWillBeSent" and "/js/vendor/" in e["params"]["request"]["url"]]
        def wait_for(expr, secs=150):
            for _ in range(secs * 4):
                if c.value(expr):
                    return True
                c.sleep(250)
            return False
        ok(f"photo button on the wages question {w}", c.value("!!document.querySelector('.photo-help a')"))
        layout("wages"); snap("wages")
        c.value("document.querySelector('.photo-help a').click()"); c.sleep(500)
        ok(f"w2 screen opens {w}", "#/w2" in c.value("location.hash"))
        n_before = len(reader_requests())
        if w == 1440:
            ok("no reader file loaded before a picture is chosen", n_before == 0, n_before)
        layout("choose"); snap("w2-choose")
        doc = c.call("DOM.getDocument", depth=0)["root"]["nodeId"]
        node = c.call("DOM.querySelector", nodeId=doc, selector="#w2-file")["nodeId"]
        c.call("DOM.setFileInputFiles", files=[str(IMAGE)], nodeId=node)
        ok(f"box 1 screen appears after reading {w}", wait_for("document.querySelector('h1') && document.querySelector('h1').textContent.startsWith('Box 1')"))
        ok(f"reader files requested only after the picture {w}", len(reader_requests()) >= 2, len(reader_requests()))
        for i, (box, want) in enumerate(EXPECT):
            c.sleep(200)
            got = c.value("document.getElementById('answer').value")
            ok(f"box {box} read as {want} {w}", got == want, got)
            ok(f"box {box} shows a crop {w}", c.value("!!document.querySelector('.w2-crop') && document.querySelector('.w2-crop').naturalWidth > 20"))
            if i == 0:
                layout("box"); snap("w2-box")
            c.value(SUBMIT); c.sleep(300)
        text = c.value("document.getElementById('view').innerText")
        ok(f"summary shows the four numbers {w}", all(s in text for s in ("$120,000.00", "$5,000.00", "$7,440.00", "$1,740.00")), text[:200])
        ok(f"no stray 'null' text on screen {w}", "null" not in text)
        layout("summary"); snap("w2-summary")
        c.value(click_text("Use these numbers")); c.sleep(700)
        ok(f"goes on to the next question {w}", c.value("location.hash").endswith("qualifiedTipsOrOvertime"), c.value("location.hash"))
        c.value("location.hash='#/review'"); c.wait_for("document.getElementById('view').dataset.route === '#/review'", 60); c.sleep(300)
        rt = c.value("document.getElementById('view').innerText")
        ok(f"interview holds the numbers {w}", all(s in rt for s in ("$120,000", "$5,000", "$7,440", "$1,740")))
        c.value("location.hash='#/w2?new=1'"); c.wait_for("document.getElementById('view').dataset.route === '#/w2?new=1'", 60); c.sleep(300)
        c.value(click_text("I will type", True)); c.sleep(300)
        ok(f"manual box 1 is empty with no crop {w}", c.value("document.getElementById('answer').value") == "" and c.value("!document.querySelector('.w2-crop')"))
        c.value(SUBMIT); c.sleep(200)
        ok(f"manual: empty box shows an error {w}", bool(c.value("document.getElementById('answer-error').textContent")))
        for box, want in EXPECT:
            c.value(f"document.getElementById('answer').value='{want}'"); c.value(SUBMIT); c.sleep(250)
        ok(f"manual: summary reached {w}", "Do these look right" in c.value("document.getElementById('view').innerText"))
        c.value(click_text("Add another W-2")); c.sleep(300)
        c.value(click_text("I will type", True)); c.sleep(300)
        for box, want in EXPECT:
            c.value(f"document.getElementById('answer').value='{want}'"); c.value(SUBMIT); c.sleep(250)
        ok(f"second W-2 is added to the first {w}", "$240,000.00" in c.value("document.getElementById('view').innerText"))
    # Tesseract writes progress notes ("Estimating resolution as 226") to stderr, which Chrome logs as error.
    errors = [e for e in c.events if e.get("method") == "Runtime.exceptionThrown"
              or (e.get("method") == "Log.entryAdded" and e["params"]["entry"]["level"] == "error"
                  and not e["params"]["entry"]["text"].startswith("Estimating resolution"))]
    ok("no console errors", not errors, str(errors)[:400])
    events = list(c.events)
finally:
    stop_chrome(chrome, prof, own)
    server.terminate()

# Every URL Chrome touched, workers included, from the net log (page events miss worker requests).
ORIGIN = BASE.rstrip("/")
app_urls, chrome_own = set(), set()
for ev in read_netlog(NETLOG):
    p = ev.get("params") or {}
    u = p.get("url")
    if not (isinstance(u, str) and u.startswith(("http://", "https://", "ws://", "wss://"))):
        continue
    if p.get("initiator") == ORIGIN:
        app_urls.add(u)
    elif not u.startswith(BASE):
        chrome_own.add(u.split("?")[0])
outside = sorted(u for u in app_urls if not u.startswith(BASE))
need = ("core/tesseract-core", "lang/eng.traineddata.gz", "worker.min.js")
ok("net log: reader core, language data and worker were fetched from this site", all(any(n in u for u in app_urls) for n in need))
ok(f"net log: {len(app_urls)} app-started requests, all same-origin", bool(app_urls) and not outside, outside[:5])
(OUT / "requests.txt").write_text("\n".join(sorted(u.replace(BASE, "/") for u in app_urls)) + "\n\nChrome own (not the app):\n" + "\n".join(sorted(chrome_own)) + "\n")
bad = 0
for name, good, detail in results:
    print(("PASS " if good else "FAIL ") + name + ("" if good else f"  [{detail}]"))
    bad += not good
print("ALL PASS" if not bad else f"{bad} FAILED")
sys.exit(1 if bad else 0)
