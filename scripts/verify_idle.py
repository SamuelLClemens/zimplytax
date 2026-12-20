"""ZT-S2 proof: the idle lock, the stronger key derivation and the save screen hint, through the real UI in headless Chrome.
Checks (invented values, throwaway passcodes): an opened save is covered after 10 idle minutes (the clock is moved, no waiting),
the page behind is inert and holds no answers, the stored record is ciphertext at 1000000 iterations, a wrong passcode keeps the
cover, the right one restores every answer, text typed and not yet an answer survives a lock, the hint shows on the save screen
in English and Hebrew (right to left), screenshots at 375 px light and dark, and the unlock time at normal and 4x slower CPU.
Usage: python3 -I scripts/verify_idle.py <repo_root> <out_dir>   (needs the tool sandbox off; one Chrome at a time)"""
import json, statistics, subprocess, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from cdp import start_chrome, stop_chrome, shot, free_port, wait_http, read_netlog

ROOT = Path(sys.argv[1]).resolve()
OUT = Path(sys.argv[2])
OUT.mkdir(parents=True, exist_ok=True)
port = free_port()
ORIGIN = f"http://127.0.0.1:{port}"
BASE = ORIGIN + "/site/"
server = subprocess.Popen([sys.executable, "-I", str(Path(__file__).resolve().parent / "headers_server.py"), str(port), str(ROOT), str(ROOT / "site" / "_headers")],
                          stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
wait_http(BASE)
NETLOG = OUT / "netlog.json"
chrome, prof, own, c = start_chrome(extra=["--disable-background-networking", "--disable-component-update", "--no-pings",
                                            f"--log-net-log={NETLOG}", "--net-log-capture-mode=Default"])
results = []
def ok(name, cond, detail=""):
    results.append((name, bool(cond), detail))
    print(("ok   " if cond else "FAIL ") + name + ("" if cond else "  [" + str(detail) + "]"), flush=True)

P = "test passcode 2026 idle"    # throwaway test strings, never real
HELPERS = """
window.__skew = window.__skew || 0;
if (!window.__realNow) { window.__realNow = Date.now.bind(Date); Date.now = () => window.__realNow() + window.__skew; }
window.H = {
  fill: (id, v) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('input', {bubbles: true})); },
  panel: (title) => [...document.querySelectorAll('form.panel,div.panel')].find(p => p.querySelector('h2') && p.querySelector('h2').textContent === title),
  answers: async () => JSON.stringify((await import('./js/lib/answers.js')).getAnswers()),
  set: async (k, v) => (await import('./js/lib/answers.js')).setAnswer(k, v),
  raw: async () => new Promise((res, rej) => { const r = indexedDB.open('zimplytax'); r.onsuccess = () => {
      const db = r.result; const g = db.transaction('vault').objectStore('vault').get('answers');
      g.onsuccess = () => { db.close(); res(g.result === undefined ? null : JSON.stringify(g.result)); }; g.onerror = () => rej('x'); }; r.onerror = () => rej('x'); }),
  later: (ms) => { window.__skew += ms; window.dispatchEvent(new Event('pageshow')); },
  unlockMs: async (pass) => { const { vault } = await import('./js/lib/saved.js'); vault.lock(); const t0 = performance.now(); await vault.unlock(pass); return performance.now() - t0; },
};
"""
VIEW_READY = "!!document.querySelector('#view h1, #view h2')"
def load(path, reload=False):
    if reload: c.go(reload=True, ready=VIEW_READY)
    else: c.go(BASE + path, ready=VIEW_READY)
    c.value(HELPERS)
def until(js, timeout=60): return c.wait_for(js, timeout)
def ev(js): return c.value(js, wait=True)
def scheme(s): c.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-color-scheme", "value": s}])
def snap(name, w=375, h=812, fixed=False):
    full = h if fixed else c.value("document.documentElement.scrollHeight")
    c.call("Emulation.setDeviceMetricsOverride", width=w, height=max(h, full), deviceScaleFactor=1, mobile=True)
    c.value("new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))", wait=True)
    shot(c, OUT / name, w, max(h, full))
    c.call("Emulation.setDeviceMetricsOverride", width=w, height=h, deviceScaleFactor=1, mobile=True)
def save_once():
    ev("(async () => { await new Promise(r => { const q = indexedDB.deleteDatabase('zimplytax'); q.onsuccess = r; q.onerror = r; q.onblocked = r; }); })()")
    load("#/save"); load("#/save", reload=True)
    ev("H.set('wages', 120000)"); ev("H.set('filingStatus', 'single')")
    until("!!document.getElementById('save-pass')")
    ev(f"H.fill('save-pass', {json.dumps(P)}); H.fill('save-pass2', {json.dumps(P)}); H.panel('Save on this device').requestSubmit()")
    until("!!document.getElementById('lock-btn')")

try:
    for m in ("Runtime", "Log", "Page", "Network"): c.call(m + ".enable")
    c.call("Emulation.setDeviceMetricsOverride", width=375, height=812, deviceScaleFactor=1, mobile=True)
    scheme("light")
    load("")
    # Hebrew save screen with nothing saved yet: hint shown, right to left
    ev("(async () => { await new Promise(r => { const q = indexedDB.deleteDatabase('zimplytax'); q.onsuccess = r; q.onerror = r; q.onblocked = r; }); })()")
    load("?lang=he#/save"); load("?lang=he#/save", reload=True)
    until("!!document.getElementById('save-pass')")
    ok("Hebrew save screen: right to left, hint shown", ev("document.documentElement.dir") == "rtl" and ev("(document.getElementById('manager-hint')||{}).textContent || ''").startswith("ייתכן"))
    snap("save-375-he.png"); scheme("dark"); snap("save-375-he-dark.png"); scheme("light")
    c.go(BASE + "?lang=en#/save", ready=VIEW_READY); c.value(HELPERS)
    save_once()
    raw = json.loads(ev("H.raw()"))
    ok("stored record: 1000000 iterations, ciphertext only", raw.get("iter") == 1000000 and "120000" not in json.dumps(raw).replace("1000000", ""), raw.get("iter"))
    ok("save screen: one-line password manager hint in English", "remember this passcode" in (ev("(document.getElementById('manager-hint')||{}).textContent") or ""))
    snap("save-375-light.png")
    scheme("dark"); snap("save-375-dark.png"); scheme("light")

    # 9 minutes idle: still open. 11 minutes: covered.
    ev("document.dispatchEvent(new KeyboardEvent('keydown', {key: 'a'}))"); ev("H.later(9 * 60000)"); c.sleep(300)
    ok("9 idle minutes: not locked", ev("!document.getElementById('idle-cover')"))
    ev("H.later(2 * 60000)"); until("!!document.getElementById('idle-cover')", 20)
    ok("11 idle minutes: the cover is up", ev("!!document.getElementById('idle-cover')"))
    ok("page behind the cover is inert (not readable, not reachable)", ev("[...document.body.children].filter(e => e.id !== 'idle-cover' && e.tagName !== 'SCRIPT').every(e => e.hasAttribute('inert'))"))
    until("(async () => (await H.answers()) === '{}')()", 20)
    ok("answers are gone from memory behind the lock", ev("H.answers()") == "{}")
    ok("focus is in the passcode field", ev("document.activeElement.id") == "idle-pass")
    snap("lock-375-light.png", fixed=True); scheme("dark"); snap("lock-375-dark.png", fixed=True); scheme("light")
    ev("H.fill('idle-pass', 'a wrong passcode here'); document.querySelector('#idle-cover form').requestSubmit()")
    until("(document.querySelector('#idle-cover .field-error')||{}).textContent !== ''", 60)
    ok("wrong passcode: refused, cover stays", ev("!!document.getElementById('idle-cover') && document.querySelector('#idle-cover .field-error').textContent.includes('did not work')"))
    ev(f"H.fill('idle-pass', {json.dumps(P)}); document.querySelector('#idle-cover form').requestSubmit()")
    until("!document.getElementById('idle-cover')", 60)
    a = json.loads(ev("H.answers()"))
    ok("right passcode: cover gone, every answer is back", a.get("wages") == 120000 and a.get("filingStatus") == "single", a)
    ok("page is reachable again", ev("![...document.body.children].some(e => e.hasAttribute('inert'))"))

    # typed text that is not an answer yet survives a lock
    load("#/interview/wages", reload=False)
    until("!!document.getElementById('answer')")
    ev("document.getElementById('answer').value = '31337'; document.getElementById('answer').dispatchEvent(new Event('input', {bubbles: true}))")
    ev("H.later(11 * 60000)"); until("!!document.getElementById('idle-cover')", 20)
    c.sleep(500)
    ev(f"H.fill('idle-pass', {json.dumps(P)}); document.querySelector('#idle-cover form').requestSubmit()")
    until("!document.getElementById('idle-cover')", 60)
    ok("typed, unconfirmed text is still in its field after a lock and unlock", ev("document.getElementById('answer').value") == "31337")

    # Hebrew lock screen (the saved copy exists here, so it is opened first)
    load("?lang=he#/save"); load("?lang=he#/save", reload=True)
    # the Hebrew page has no unlocked save in this load (reload dropped the key), so show the cover by unlocking first
    ev(f"(async () => {{ const {{ vault }} = await import('./js/lib/saved.js'); await vault.unlock({json.dumps(P)}); H.later(11 * 60000); }})()")
    until("!!document.getElementById('idle-cover')", 30)
    ok("Hebrew lock screen: right to left, Hebrew words", ev("document.documentElement.dir") == "rtl" and "ננעל" in ev("document.getElementById('idle-title').textContent"))
    snap("lock-375-he.png", fixed=True)
    ev(f"H.fill('idle-pass', {json.dumps(P)}); document.querySelector('#idle-cover form').requestSubmit()")
    until("!document.getElementById('idle-cover')", 60)

    # unlock time, 1000000 iterations: normal CPU and 4x slower
    load("#/save"); load("#/save", reload=True)
    normal = [ev(f"H.unlockMs({json.dumps(P)})") for _ in range(3)]
    c.call("Emulation.setCPUThrottlingRate", rate=4)
    slow = [ev(f"H.unlockMs({json.dumps(P)})") for _ in range(3)]
    c.call("Emulation.setCPUThrottlingRate", rate=1)
    med = lambda xs: round(statistics.median(xs))
    (OUT / "unlock-timing.txt").write_text(f"iterations 1000000, unlock ms, 3 runs each\nnormal CPU: {[round(x) for x in normal]} median {med(normal)}\n4x CPU throttle: {[round(x) for x in slow]} median {med(slow)}\n")
    print("unlock ms normal", [round(x) for x in normal], "4x", [round(x) for x in slow], flush=True)
    ok("unlock finishes (timing recorded)", all(isinstance(x, (int, float)) for x in normal + slow))

    errors = [e for e in c.events if e.get("method") == "Runtime.exceptionThrown"
              or (e.get("method") == "Log.entryAdded" and e["params"]["entry"]["level"] == "error")]
    ok("no console errors", not errors, str(errors)[:400])
finally:
    stop_chrome(chrome, prof, own)
    server.terminate()

app_urls = set()
for ev_ in read_netlog(NETLOG):
    p = ev_.get("params") or {}
    u = p.get("url")
    if isinstance(u, str) and u.startswith(("http://", "https://", "ws://", "wss://")) and p.get("initiator") == ORIGIN:
        app_urls.add(u)
outside = sorted(u for u in app_urls if not u.startswith(ORIGIN + "/"))
ok(f"net log: {len(app_urls)} app-started requests, all same-origin", bool(app_urls) and not outside, outside[:5])
bad = 0
for name, good, detail in results:
    print(("PASS " if good else "FAIL ") + name + ("" if good else f"  [{detail}]"))
    bad += not good
print("ALL PASS" if not bad else f"{bad} FAILED")
sys.exit(1 if bad else 0)
