"""T1 proof: screens at 375 and 1440 (light and dark), no horizontal scroll, focus on h1,
version line, offline reload, update flow (clean reload vs. dirty bar), and a net log of
every request Chrome made, including the service worker's.
Usage: python3 -I scripts/verify_shell.py <site_dir> <out_dir>"""
import json, shutil, subprocess, sys, time
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from cdp import start_chrome, stop_chrome, shot, free_port, wait_http

SITE, OUT = Path(sys.argv[1]), Path(sys.argv[2])
OUT.mkdir(parents=True, exist_ok=True)
SRV = OUT / "srv"
shutil.rmtree(SRV, ignore_errors=True)
shutil.copytree(SITE, SRV)
NETLOG = OUT / "netlog.json"
port = free_port()
BASE = f"http://127.0.0.1:{port}/"
results = []

def ok(name, cond, detail=""):
    results.append((name, bool(cond), detail))

def serve():
    p = subprocess.Popen([sys.executable, "-m", "http.server", str(port), "--bind", "127.0.0.1",
                          "--directory", str(SRV)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    wait_http(BASE)
    return p

server = serve()
chrome, prof, own, c = start_chrome(extra=[
    f"--log-net-log={NETLOG}", "--net-log-capture-mode=Default",
    "--disable-background-networking", "--disable-component-update", "--disable-sync",
    "--no-pings", "--disable-domain-reliability", "--metrics-recording-only",
])
try:
    c.call("Runtime.enable"); c.call("Log.enable"); c.call("Page.enable")

    def size(w, h, mobile):
        c.call("Emulation.setDeviceMetricsOverride", width=w, height=h, deviceScaleFactor=1 if not mobile else 2, mobile=mobile)

    def go(hash_):
        c.call("Page.navigate", url=BASE + hash_)
        c.sleep(900)

    size(1440, 900, False)
    go("")
    # wait for the service worker to take control
    for _ in range(40):
        if c.value("!!navigator.serviceWorker.controller"):
            break
        c.sleep(250)
    ok("service worker controls the page", c.value("!!navigator.serviceWorker.controller"))
    ver = c.value("document.getElementById('version').textContent")
    manifest_ver = json.loads((SRV / "asset-manifest.json").read_text())["version"]
    ok("version line shows manifest version", ver and manifest_ver in ver, ver)
    caches = c.value("caches.keys()", wait=True)
    # the PDF library lives in the version-free "zimplytax-vendor" cache (kept at install, audit F16)
    ok("cache named zimplytax-<version>, plus the vendor cache", sorted(caches) == sorted([f"zimplytax-{manifest_ver}", "zimplytax-vendor"]), caches)

    for w, h, mobile in ((1440, 900, False), (375, 812, True)):
        for scheme in ("light", "dark"):
            size(w, h, mobile)
            c.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-color-scheme", "value": scheme}])
            for route, tag in (("", "welcome"), ("#/start", "start"), ("#/privacy", "privacy"), ("#/disclaimer", "disclaimer"), ("#/nope", "notfound")):
                go(route)
                full_h = c.value("document.documentElement.scrollHeight")
                c.call("Emulation.setDeviceMetricsOverride", width=w, height=max(h, full_h), deviceScaleFactor=1, mobile=mobile)
                c.sleep(200)
                if scheme == "light" or tag == "welcome":
                    shot(c, OUT / f"{tag}-{w}-{scheme}.png", w, max(h, full_h))
                sw_ = c.value("document.documentElement.scrollWidth")
                ok(f"{tag} {w} {scheme}: no horizontal scroll", sw_ <= w, f"scrollWidth {sw_}")
                # Owner decision 2026-12-08: the practice banner is the disclaimer, shown on every screen.
                bn = c.value("""(()=>{const e=document.querySelector('.practice'); if(!e) return null; const r=e.getBoundingClientRect(); const s=getComputedStyle(e);
                  return [e.innerText.trim(), r.height, r.left, r.right, s.display, s.visibility]})()""")
                ok(f"{tag} {w} {scheme}: disclaimer banner visible", bool(bn) and "Practice version" in bn[0] and bn[1] > 10 and bn[2] >= 0 and bn[3] <= w and bn[4] != "none" and bn[5] == "visible", bn)
                focus = c.value("document.activeElement && document.activeElement.tagName")
                ok(f"{tag} {w} {scheme}: focus on h1", focus == "H1", focus)
                small = c.value("""[...document.querySelectorAll('a,button')].filter(e=>e.offsetParent && !e.classList.contains('skip'))
                  .map(e=>[e.textContent.trim().slice(0,24), Math.round(e.getBoundingClientRect().height)]).filter(x=>x[1]<44)""")
                ok(f"{tag} {w} {scheme}: tap targets >= 44px", not small, small)
    c.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-color-scheme", "value": "light"}])
    size(375, 812, True)

    # Offline: stop the server, reload a deep route.
    server.terminate(); server.wait()
    go("#/privacy")
    c.call("Page.reload"); c.sleep(1200)
    h1 = c.value("document.querySelector('h1') && document.querySelector('h1').textContent")
    ok("offline reload renders privacy screen", h1 == "Your answers stay with you", h1)
    shot(c, OUT / "offline-privacy-375.png", 375, 812)
    server = serve()

    # Update, clean: bump the manifest version, trigger the return-to-app check.
    # A release is a real content change plus a rebuilt manifest (install checks every file hash).
    import importlib.util
    spec = importlib.util.spec_from_file_location("build_manifest", Path(__file__).resolve().parent / "build-manifest.py")
    bm = importlib.util.module_from_spec(spec); spec.loader.exec_module(bm)
    def bump(tag):
        with open(SRV / "css" / "app.css", "a") as f:
            f.write(f"\n/* release {tag} */\n")
        m = bm.compute(SRV)
        (SRV / "asset-manifest.json").write_text(json.dumps(m, indent=1) + "\n")
        return m["version"]

    go("")
    c.value("window.__marker = 1")
    v2 = bump("aaaa")
    c.value("document.dispatchEvent(new Event('visibilitychange'))")
    for _ in range(40):
        c.sleep(250)
        try:
            if c.value("window.__marker") is None:
                break
        except Exception:
            pass
    for _ in range(30):   # the page reloaded; wait for the new release's version line
        c.sleep(250)
        try:
            if v2 in (c.value("document.getElementById('version').textContent") or ""):
                break
        except Exception:
            pass
    ok("clean update reloads to the new version",
       c.value("window.__marker") is None and v2 in (c.value("document.getElementById('version').textContent") or ""),
       c.value("document.getElementById('version').textContent"))

    # Update, dirty: type into a field, then a new version arrives.
    c.value("""(()=>{const i=document.createElement('input');i.id='probe';document.getElementById('view').append(i);
      i.value='typed';i.dispatchEvent(new Event('input',{bubbles:true}));window.__marker=2})()""")
    v3 = bump("bbbb")
    c.value("document.dispatchEvent(new Event('visibilitychange'))")
    shown = False
    for _ in range(40):
        c.sleep(250)
        if c.value("!document.getElementById('update').hidden"):
            shown = True
            break
    ok("dirty update shows bar, keeps typed text",
       shown and c.value("window.__marker") == 2 and c.value("document.getElementById('probe').value") == "typed")
    shot(c, OUT / "update-bar-375.png", 375, 812)
    c.value("document.getElementById('update-go').click()")
    for _ in range(30):
        c.sleep(250)
        try:
            if v3 in (c.value("document.getElementById('version').textContent") or ""):
                break
        except Exception:
            pass
    ok("Update now reloads to the newest version",
       v3 in (c.value("document.getElementById('version').textContent") or ""),
       c.value("document.getElementById('version').textContent"))

    # Tampered release: a file differs from the manifest. Install must refuse; the running copy stays.
    run_ver = c.value("document.getElementById('version').textContent")
    (SRV / "js" / "app.js").write_text((SRV / "js" / "app.js").read_text() + "\n// tampered\n")
    m = bm.compute(SRV)                       # manifest built from the tampered file ...
    m["files"]["js/app.js"] = "0" * 64        # ... then made to disagree with the bytes served
    m["version"] = bm.version_of(m["files"], m["vendor"])
    (SRV / "asset-manifest.json").write_text(json.dumps(m, indent=1) + "\n")
    c.value("window.__marker = 7")
    c.value("document.dispatchEvent(new Event('visibilitychange'))")
    c.sleep(2500)
    names = c.value("caches.keys()", wait=True)
    ok("tampered release: no cache for it, page not reloaded, old copy kept",
       f"zimplytax-{m['version']}" not in names and c.value("window.__marker") == 7, names)
    line = c.value("document.getElementById('version').textContent") or ""
    ok("tampered release: version line still names the running copy and says the newer one failed",
       run_ver.split(" (")[0] in line and "failed its file check" in line, line)
    shot(c, OUT / "version-failed-375.png", 375, 812)

    # Update with answers in memory: saving is opt-in, so a reload would start the interview over.
    c.value("window.__marker=3;window.__n=-1;import('./js/lib/answers.js').then(m=>{m.setAnswer('status','single');window.__n=Object.keys(m.getAnswers()).length})")
    c.sleep(400)
    bump("cccc")
    c.value("document.dispatchEvent(new Event('visibilitychange'))")
    shown = False
    for _ in range(40):
        c.sleep(250)
        try:
            if c.value("!document.getElementById('update').hidden"):
                shown = True
                break
        except Exception:
            pass
    c.sleep(600)
    c.value("window.__n=-1;import('./js/lib/answers.js').then(m=>{window.__n=Object.keys(m.getAnswers()).length})")
    c.sleep(400)
    ok("update with answers in memory shows the bar and keeps the answers",
       shown and c.value("window.__marker") == 3 and c.value("window.__n") == 1,
       {"bar": shown, "marker": c.value("window.__marker"), "answers": c.value("window.__n")})
    shot(c, OUT / "update-bar-answers-375.png", 375, 812)
    bar = c.value("(()=>{const b=document.getElementById('update').getBoundingClientRect(); return [Math.round(b.left), Math.round(innerWidth - b.right), Math.round(b.height), innerWidth]})()")
    ok("update bar with its warning fits at 375", bar[0] >= 0 and bar[1] >= 0 and bar[2] <= 160, bar)
    shot(c, OUT / "update-bar-answers-1440.png", 1440, 900)

    # The return-to-app check runs while the server is stopped; Chrome logs that refused
    # fetch of asset-manifest.json as a network error. That one is expected; nothing else is.
    def expected(e):
        en = e.get("params", {}).get("entry", {})
        return en.get("source") == "network" and "ERR_CONNECTION_REFUSED" in en.get("text", "") \
            and en.get("url", "").endswith("/asset-manifest.json")
    c.events = [e for e in c.events if not (e.get("method") == "Log.entryAdded" and expected(e))]
    errors = [e for e in c.events if e.get("method") in ("Runtime.exceptionThrown",)
              or (e.get("method") == "Log.entryAdded" and e["params"]["entry"]["level"] == "error")
              or (e.get("method") == "Runtime.consoleAPICalled" and e["params"]["type"] == "error")]
    ok("no console errors or exceptions", not errors, [json.dumps(e)[:300] for e in errors][:5])
finally:
    stop_chrome(chrome, prof, own)
    server.terminate()

# Every URL Chrome touched (page, service worker, anything), from the net log.
text = NETLOG.read_text(errors="replace")
if not text.rstrip().endswith("}"):
    text = text.rstrip().rstrip(",") + "]}"
# Chrome may be stopped mid-write: the last event is then cut off (CI run, 2026-12-08, 35 MB log). Drop whole
# trailing events, one per line, until the rest parses.
log = None
for _ in range(200):
    try:
        log = json.loads(text)
        break
    except json.JSONDecodeError:
        cut = text.rstrip().rstrip(",").rfind("},\n")
        if cut < 0:
            raise
        text = text[:cut + 1] + "]}"
ORIGIN = BASE.rstrip("/")
app_urls, chrome_own = set(), set()
for ev in log.get("events", []):
    p = ev.get("params") or {}
    u = p.get("url")
    if not (isinstance(u, str) and u.startswith(("http://", "https://", "ws://", "wss://"))):
        continue
    if p.get("initiator") == ORIGIN:
        app_urls.add(u)          # requested by the app's page or its service worker
    elif not u.startswith(BASE):
        chrome_own.add(u.split("?")[0])  # browser services: initiator "not an origin" or none
outside = sorted(u for u in app_urls if not u.startswith(BASE))
ok("net log: every request the app started is same-origin", not outside, outside[:10])
print(f"app-initiated URLs: {len(app_urls)}, outside the origin: {len(outside)}")
print("Chrome's own background requests (not started by the app):")
for u in sorted(chrome_own):
    print("   ", u)

for name, passed, detail in results:
    print(("PASS " if passed else "FAIL ") + name + (f"  [{detail}]" if detail and not passed else ""))
print(f"{sum(p for _, p, _ in results)} of {len(results)} passed")
