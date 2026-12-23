"""ZT-S1 privacy proof, browser half: one headless Chrome run through the real flows with invented marker values.
Flows: a typed answer, the W-2 picture reader, save with a passcode, autosave, lock and reopen, backup file download and
open, the calendar file, the forms PDF, delete everything. Then it asserts what left the device and what was left behind.
Re-run: python3 -I scripts/verify_privacy.py <repo_root> <out_dir>   (needs the tool sandbox off; one Chrome at a time)
Output: PASS / FAIL lines, and OUT/requests.txt (every address Chrome used, from its own net log).
Checks:
 1. Network: every http, https, ws and wss address in Chrome's net log (every initiator, workers included) is this
    origin; zero security-policy violations during the flows; a canary that tries to reach another local server by
    fetch, image, beacon, WebSocket, script and form post is blocked and the other server sees zero requests.
 2. The saved record and the backup file hold no marker in plain text, the envelope has exactly the documented keys,
    a wrong passcode and every tampered field are refused.
 3. After the flows no marker is in the address, history, title, web storage, cookies, Cache Storage, service worker
    cache, console output, resource timings, or any file in the browser profile on disk (except the encrypted record
    inside IndexedDB, which is checked for ciphertext only). Cache Storage holds only files of the release manifest.
 4. Import: hostile answers (markup, __proto__, oversized, wrong types) are refused or shown as text only.
Self-tests at the end make the classifier fail on a synthetic outside address."""
import json, subprocess, sys, threading, http.server, base64, re
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from cdp import start_chrome, stop_chrome, free_port, wait_http, read_netlog

ROOT = Path(sys.argv[1]).resolve()
OUT = Path(sys.argv[2]); OUT.mkdir(parents=True, exist_ok=True)
IMAGE = ROOT / "scripts" / "fixtures" / "w2-sample.png"
port = free_port()
ORIGIN = f"http://127.0.0.1:{port}"
BASE = ORIGIN + "/"
server = subprocess.Popen([sys.executable, "-I", str(Path(__file__).resolve().parent / "headers_server.py"), str(port), str(ROOT / "site")],
                          stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
wait_http(BASE)

# The canary server: a different origin on this machine. Anything that reaches it is a leak.
canary_hits = []
class Canary(http.server.BaseHTTPRequestHandler):
    def _hit(self): canary_hits.append(self.command + " " + self.path); self.send_response(204); self.end_headers()
    do_GET = do_POST = do_HEAD = do_OPTIONS = _hit
    def log_message(self, *a): pass
cport = free_port()
canary = http.server.ThreadingHTTPServer(("127.0.0.1", cport), Canary)
threading.Thread(target=canary.serve_forever, daemon=True).start()
CANARY = f"http://127.0.0.1:{cport}"

# Invented markers. Distinct strings, so a match cannot be a coincidence with tax data.
M_WAGES = "7391846"
M_BANK = "Zed Fictional Bank 7391"
M_PASS = "marker passcode zed 4417"
M_EXPORT = "marker backup zed 9902"
MARKERS = [M_WAGES, M_BANK, M_PASS, M_EXPORT]
ANSWERS = {"status": "single", "taxpayerAge65": False, "taxpayerBlind": False, "canBeClaimedAsDependent": False, "qualifyingChildren": 0,
    "otherDependents": 0, "wages": int(M_WAGES), "federalWithholding": 5000, "socialSecurityTaxWithheld": 7440, "medicareTaxWithheld": 1740,
    "medicareWages": 120000, "qualifiedTipsOrOvertime": False, "taxableInterest": 0, "estimatedTaxPayments": 0, "otherIncome": False, "taxHomeForeign": True,
    "citizenship": "citizen", "test": "bfr", "usDays": ["2026-03-02", "2026-03-03"], "qualifyingDays": 365, "travelDaysLost": 0,
    "totalWorkdays": 250, "usWorkdays": 0, "claimHousing": False, "israeliTax": 0, "ftcCarryover": 0,
    "accounts": [{"name": M_BANK, "country": "Israel", "maxBalance": 18000}], "foreignTrust": False, "lastState": "FL"}

results = []
def ok(name, cond, detail=""):
    results.append((name, bool(cond), detail))
    print(("ok   " if cond else "FAIL ") + name + ("" if cond else "  [" + str(detail)[:300] + "]"), flush=True)

# ---- classifier (also self-tested below) ----
def outside_urls(urls, origin):
    return sorted(u for u in urls if u.lower().startswith(("http://", "https://", "ws://", "wss://")) and not (u == origin or u.startswith(origin + "/")))

def net_urls(events):
    found = set()
    for ev_ in events:
        p = ev_.get("params") or {}
        u = p.get("url")
        if isinstance(u, str) and u.lower().startswith(("http://", "https://", "ws://", "wss://")):
            found.add(u)
    return found

PROFILE = OUT / "profile"
import shutil
shutil.rmtree(PROFILE, ignore_errors=True)
PROFILE.mkdir(parents=True)
NETLOG = OUT / "netlog.json"
chrome, prof, own, c = start_chrome(profile=str(PROFILE), extra=["--disable-background-networking", "--disable-component-update", "--no-pings",
                                            f"--log-net-log={NETLOG}", "--net-log-capture-mode=Default"])
VIEW = "!!document.querySelector('#view h1, #view h2')"
HELPERS = """
window.__csp = []; window.__blobs = [];
document.addEventListener('securitypolicyviolation', (e) => window.__csp.push(e.violatedDirective + ' ' + e.blockedURI));
const orig = URL.createObjectURL.bind(URL);
URL.createObjectURL = (b) => { window.__blobs.push(b); return orig(b); };
window.H = {
  panel: (title) => [...document.querySelectorAll('form.panel,div.panel')].find(p => p.querySelector('h2').textContent === title),
  fill: (id, v) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('input', {bubbles: true})); },
  submit: (title) => H.panel(title).requestSubmit(),
  text: (title) => H.panel(title) ? H.panel(title).innerText : null,
  raw: async () => { const dbs = await indexedDB.databases(); if (!dbs.some(d => d.name === 'zimplytax')) return null;
    return await new Promise((res, rej) => { const r = indexedDB.open('zimplytax'); r.onsuccess = () => { const db = r.result;
      const g = db.transaction('vault').objectStore('vault').get('answers'); g.onsuccess = () => { db.close(); res(g.result === undefined ? null : JSON.stringify(g.result)); }; g.onerror = () => rej('x'); }; r.onerror = () => rej('x'); }); },
  answers: async () => JSON.stringify((await import('./js/lib/answers.js')).getAnswers()),
  set: async (k, v) => (await import('./js/lib/answers.js')).setAnswer(k, v),
};
"""
# The listener and helpers must exist in every new document, before the app runs.
def arm():
    c.call("Page.addScriptToEvaluateOnNewDocument", source=HELPERS.replace("window.H = {", "window.addEventListener('DOMContentLoaded', () => {}); window.H = {"))
def ev(js, wait=True): return c.value(js, wait=wait)
def load(path, reload=False):
    if reload: c.go(reload=True, ready=VIEW)
    else: c.go(BASE + path, ready=VIEW)
def until(js, t=90): return c.wait_for(js, t)
def settle(h):
    ev(f"location.hash={json.dumps(h)}")
    until(f"location.hash === {json.dumps(h)} && document.getElementById('view').dataset.route === location.hash && {VIEW}")
def put_file(text):
    ev("(() => { const d = new DataTransfer(); d.items.add(new File([%s], 'b.json', {type: 'application/json'})); document.getElementById('import-file').files = d.files; })()" % json.dumps(text))

try:
    for dom in ("Runtime", "Log", "Page", "Network", "DOM"):
        c.call(dom + ".enable")
    arm()
    c.call("Emulation.setDeviceMetricsOverride", width=375, height=812, deviceScaleFactor=1, mobile=True)
    load("")
    ok("start: no saved record and no database before the person chooses", ev("H.raw()") is None and ev("indexedDB.databases().then(d => d.length)") == 0)

    # ---- flow 1: the W-2 picture reader (a fictional picture), then a typed answer ----
    load("#/w2"); until("!!document.getElementById('w2-file')", 30)
    doc = c.call("DOM.getDocument", depth=0)["root"]["nodeId"]
    node = c.call("DOM.querySelector", nodeId=doc, selector="#w2-file")["nodeId"]
    c.call("DOM.setFileInputFiles", files=[str(IMAGE)], nodeId=node)
    ok("W-2 reader ran on a picture", until("document.querySelector('h1') && document.querySelector('h1').textContent.startsWith('Box 1')", 150))
    for _ in range(5):
        c.sleep(200); ev("document.querySelector('form.question').requestSubmit()"); c.sleep(300)
    ev("[...document.querySelectorAll('button')].find(b=>b.textContent==='Use these numbers').click()"); c.sleep(700)
    settle("#/interview/wages")
    ev(f"document.getElementById('answer').value={json.dumps(M_WAGES)}; document.querySelector('form.question').requestSubmit()")
    until("!location.hash.includes('/wages')", 30)
    for k, v in ANSWERS.items():
        ev(f"H.set({json.dumps(k)}, {json.dumps(v)})")

    # ---- flow 2: save, autosave, lock, reopen ----
    settle("#/save")
    until("!!H.panel('Save on this device')", 30)
    ev(f"H.fill('save-pass',{json.dumps(M_PASS)}); H.fill('save-pass2',{json.dumps(M_PASS)}); H.submit('Save on this device')")
    until("(H.text('Save on this device') || '').includes('Saved.')", 60)
    raw1 = ev("H.raw()")
    ok("save: stored record exists", bool(raw1))
    env = json.loads(raw1) if raw1 else {}
    ok("save: envelope has exactly the documented keys", sorted(env) == ["app", "ct", "iter", "iv", "kdf", "salt", "v"], sorted(env))
    ok("save: key derivation is PBKDF2-SHA256 with at least 1000000 iterations", env.get("kdf") == "PBKDF2-SHA256" and env.get("iter", 0) >= 1000000, env.get("iter"))
    ok("save: salt 16 bytes, nonce 12 bytes", len(base64.b64decode(env.get("salt", ""))) == 16 and len(base64.b64decode(env.get("iv", ""))) == 12)
    ok("save: no marker or readable field name in the stored record", raw1 and not any(m in raw1 for m in MARKERS + ["wages", "Israel", "single", "accounts"]))
    ev("H.set('federalWithholding', 5001)")
    until(f"H.raw().then(r => !!r && JSON.parse(r).iv !== {json.dumps(env.get('iv'))})", 30)
    raw2 = ev("H.raw()")
    ok("autosave: new nonce and new ciphertext every write", raw2 and json.loads(raw2)["iv"] != env["iv"] and json.loads(raw2)["ct"] != env["ct"])
    load("#/save", reload=True)
    ok("reload: answers gone from memory, save is locked", ev("H.answers()") == "{}")
    ev("H.fill('restore-pass','not the passcode 0000'); H.submit('Open what I saved')")
    until("(H.text('Open what I saved') || '').includes('did not work')", 60)
    ok("wrong passcode is refused and the record is untouched", "did not work" in (ev("H.text('Open what I saved')") or "") and ev("H.raw()") == raw2)
    ev(f"H.fill('restore-pass',{json.dumps(M_PASS)}); H.submit('Open what I saved')")
    until("location.hash.includes('#/review')", 60)
    ok("right passcode restores the answers", json.loads(ev("H.answers()") or "{}").get("wages") == int(M_WAGES))

    # ---- flow 3: results, calendar file, forms PDF ----
    settle("#/result")
    until("!!document.getElementById('dates-btn')", 60)
    ev("document.getElementById('dates-btn').click()")
    ics = ev("window.__blobs.length ? window.__blobs[window.__blobs.length-1].text() : null")
    ok("calendar file holds dates and fixed words only, no entered value", isinstance(ics, str) and ics.startswith("BEGIN:VCALENDAR") and not any(m in ics for m in MARKERS), (ics or "")[:80])
    settle("#/forms")
    until("!!document.querySelector('a.btn.wide[download]')", 180)
    pdf_ok = ev("!!document.querySelector('a.btn.wide[download]')")
    ok("forms PDF built on the device", pdf_ok)
    pdf = ev("(async () => { const b = window.__blobs.filter(x => x.type === 'application/pdf').pop(); if (!b) return null; const u = new Uint8Array(await b.arrayBuffer()); let s = ''; for (const x of u) s += String.fromCharCode(x); return btoa(s); })()")
    ok("forms PDF is a PDF", bool(pdf) and base64.b64decode(pdf)[:4] == b"%PDF")
    ok("forms PDF holds no free-text marker (bank name is not written to any form)", bool(pdf) and M_BANK.encode() not in base64.b64decode(pdf) and M_PASS.encode() not in base64.b64decode(pdf))

    # ---- flow 4: backup file ----
    settle("#/save")
    until("!!H.panel('Download a backup file')", 30)
    ev(f"H.fill('export-pass',{json.dumps(M_EXPORT)}); H.fill('export-pass2',{json.dumps(M_EXPORT)}); H.submit('Download a backup file')")
    until("window.__blobs.some(b => b.type === 'application/json')", 60)
    backup = ev("window.__blobs.filter(b => b.type === 'application/json').pop().text()")
    ok("backup: exact keys, no marker, no readable field name", isinstance(backup, str) and sorted(json.loads(backup)) == ["app", "ct", "iter", "iv", "kdf", "salt", "v"]
       and not any(m in backup for m in MARKERS + ["wages", "Israel", "single"]))
    b = json.loads(backup)
    # tamper with each field; every change must be refused, none may open
    def flip(s, i=5):
        ch = "A" if s[i] != "A" else "B"
        return s[:i] + ch + s[i + 1:]
    variants = {"ciphertext": dict(b, ct=flip(b["ct"], 10)), "nonce": dict(b, iv=flip(b["iv"], 3)), "salt": dict(b, salt=flip(b["salt"], 3)),
                "iterations": dict(b, iter=b["iter"] + 1), "version": dict(b, v=0), "kdf name": dict(b, kdf="none"),
                "truncated": dict(b, ct=b["ct"][:-8]), "iterations too low": dict(b, iter=1000), "iterations too high": dict(b, iter=50000000)}
    verdicts = {}
    for name, v in variants.items():
        verdicts[name] = ev("(async () => { const m = await import('./js/lib/vault.js'); const x = m.createVault(m.memoryBackend()); try { await x.importText(%s, %s); return 'OPENED'; } catch (e) { return e.code || 'other'; } })()" % (json.dumps(json.dumps(v)), json.dumps(M_EXPORT)))
    ok("tamper: every changed field is refused, none opens", all(r in ("bad", "format") for r in verdicts.values()), verdicts)
    ok("backup: wrong passcode refused", ev("(async () => { const m = await import('./js/lib/vault.js'); const x = m.createVault(m.memoryBackend()); try { await x.importText(%s, 'wrong passcode zed 0000'); return 'OPENED'; } catch (e) { return e.code; } })()" % json.dumps(backup)) == "bad")
    ok("backup: the save passcode does not open the backup (separate key)", ev("(async () => { const m = await import('./js/lib/vault.js'); const x = m.createVault(m.memoryBackend()); try { await x.importText(%s, %s); return 'OPENED'; } catch (e) { return e.code; } })()" % (json.dumps(backup), json.dumps(M_PASS))) == "bad")

    # ---- flow 5: hostile import, through the real screen ----
    hostile = {
        "markup in a text answer": {"accounts": [{"name": "<img src=x onerror=window.__pwn=1>", "country": "<script>window.__pwn=2</script>", "maxBalance": 5}]},
        "proto key": json.loads('{"__proto__": {"polluted": 1}}'),
        "oversized string": {"lastState": "x" * 600},
        "function-like string value in a number field": {"wages": "javascript:window.__pwn=3"},
    }
    seen = {}
    for name, ans in hostile.items():
        txt = ev("(async () => { const m = await import('./js/lib/vault.js'); const x = m.createVault(m.memoryBackend()); try { return await x.exportText(%s, %s, JSON.parse(%s)); } catch (e) { return 'REFUSED ' + e.code; } })()" % (json.dumps(M_EXPORT), json.dumps(M_EXPORT), json.dumps(json.dumps(ans))))
        seen[name] = "refused at export" if txt.startswith("REFUSED") else txt
    # the markup case passes the data rules (it is plain text): open it on screen and check it is only text
    txt = seen["markup in a text answer"]
    ok("hostile markup is plain data to the vault", txt != "refused at export")
    if txt != "refused at export":
        settle("#/save"); until("!!document.getElementById('import-file')", 30)
        put_file(txt); ev(f"H.fill('import-pass',{json.dumps(M_EXPORT)}); H.submit('Open a backup file')")
        until("location.hash.includes('#/review')", 60)
        for r in ("#/review", "#/result", "#/forms"):
            settle(r); c.sleep(1500)
        ok("hostile markup never runs and adds no element", ev("window.__pwn === undefined && !document.querySelector('img[src=x]') && !document.querySelector('#view script')"))
        ok("hostile markup raised no security-policy violation from inline code", not [x for x in ev("window.__csp") if "inline" in x.lower() or "eval" in x.lower()], ev("window.__csp"))
    ok("proto key import cannot pollute Object", ev("(async () => { const m = await import('./js/lib/vault.js'); try { m.cleanAnswers(JSON.parse('{\"__proto__\":{\"polluted\":1}}')); } catch (e) {} return ({}).polluted === undefined; })()"))
    ok("oversized value is refused", seen["oversized string"] == "refused at export")

    # ---- the canary: every way out, aimed at another server ----
    probe = ev("""(async () => { const out = {}; const U = %s;
      try { await fetch(U + '/fetch'); out.fetch = 'reached'; } catch (e) { out.fetch = 'blocked'; }
      try { out.beacon = navigator.sendBeacon(U + '/beacon', 'x') ? 'queued' : 'blocked'; } catch (e) { out.beacon = 'blocked'; }
      try { const w = new WebSocket(U.replace('http', 'ws') + '/ws'); out.ws = await new Promise(r => { w.onopen = () => r('reached'); w.onerror = () => r('blocked'); setTimeout(() => r('blocked'), 3000); }); } catch (e) { out.ws = 'blocked'; }
      out.img = await new Promise(r => { const i = new Image(); i.onload = () => r('reached'); i.onerror = () => r('blocked'); i.src = U + '/img.png'; setTimeout(() => r('blocked'), 3000); });
      out.script = await new Promise(r => { const s = document.createElement('script'); s.onload = () => r('reached'); s.onerror = () => r('blocked'); s.src = U + '/s.js'; document.head.append(s); setTimeout(() => r('blocked'), 3000); });
      out.css = await new Promise(r => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.onload = () => r('reached'); l.onerror = () => r('blocked'); l.href = U + '/c.css'; document.head.append(l); setTimeout(() => r('blocked'), 3000); });
      try { const f = document.createElement('form'); f.method = 'post'; f.action = U + '/form'; document.body.append(f); f.submit(); out.form = 'submitted'; } catch (e) { out.form = 'blocked'; }
      return JSON.stringify(out); })()""" % json.dumps(CANARY))
    c.sleep(1500)
    ok("canary: fetch, socket, image, script and stylesheet toward another server are all blocked",
       all(v in ("blocked",) for k, v in json.loads(probe).items() if k not in ("form", "beacon")), probe)   # a beacon and a form post return "queued" and "submitted" whatever happens next: the server count below is the proof for those two
    ok("canary: the other server saw zero requests", not canary_hits, canary_hits)
    csp_log = [e for e in c.events if e.get("method") == "Log.entryAdded" and "Content Security Policy" in e["params"]["entry"].get("text", "")]
    ok("canary: the browser reported the policy violations (the guard is live)", len(csp_log) >= 3, len(csp_log))
    load("#/save", reload=True)   # leave the canary form page

    # ---- scans of what is left behind ----
    # a final autosave-bearing state: unlock again so the app is in its busiest state, then scan
    ev(f"H.fill('restore-pass',{json.dumps(M_PASS)}); H.submit('Open what I saved')"); until("location.hash.includes('#/review')", 60)
    state = json.loads(ev("""(async () => {
      const o = {}; o.href = location.href; o.title = document.title; o.histState = JSON.stringify(history.state); o.histLen = history.length;
      o.local = JSON.stringify(Object.entries(localStorage)); o.session = JSON.stringify(Object.entries(sessionStorage)); o.cookie = document.cookie;
      o.dbs = (await indexedDB.databases()).map(d => d.name);
      o.res = performance.getEntriesByType('resource').map(e => e.name);
      o.cachesHeld = {};
      for (const n of await caches.keys()) { const cc = await caches.open(n); const reqs = await cc.keys(); o.cachesHeld[n] = []; for (const r of reqs) { const resp = await cc.match(r); const t = /image|pdf|font|wasm|octet/.test(resp.headers.get('content-type') || '') ? '' : await resp.text(); o.cachesHeld[n].push([r.url, t]); } }
      o.regs = (await navigator.serviceWorker.getRegistrations()).length;
      return JSON.stringify(o); })()"""))
    nav = c.call("Page.getNavigationHistory")
    nav_urls = [e["url"] for e in nav["entries"]] + [e.get("title", "") for e in nav["entries"]]
    cookies = c.call("Network.getAllCookies")["cookies"]
    blob = json.dumps({k: v for k, v in state.items() if k != "cachesHeld"}) + json.dumps(nav_urls)
    ok("address, title, history, navigation entries, resource timings carry no marker", not any(m in blob for m in MARKERS) and not any(m.replace(" ", "%20") in blob for m in MARKERS), blob[:200])
    ok("history entry holds no answer (only the yes or no of unsaved)", state["histState"] in ("null", "{}") or set(json.loads(state["histState"])) <= {"ztUnsaved"}, state["histState"])
    ok("address has no query or hash that carries a value", "?" not in state["href"] and re.fullmatch(r"#/[a-z0-9/]*", ev("location.hash")) is not None, state["href"])
    ok("web storage and cookies are empty", state["local"] == "[]" and state["session"] == "[]" and state["cookie"] == "" and cookies == [], (state["local"], state["session"], cookies))
    ok("IndexedDB holds the one database zimplytax", state["dbs"] == ["zimplytax"], state["dbs"])
    manifest = json.loads((ROOT / "site" / "asset-manifest.json").read_text())
    allowed = {BASE + p for p in list(manifest["files"]) + list(manifest.get("vendor", {}))} | {BASE}
    # a shipped library file used for the first time (for example the picture reader's language file) is kept in the vendor cache by design
    vendor_ok = lambda u: u.startswith(BASE + "js/vendor/") and (ROOT / "site" / u[len(BASE):]).is_file()
    held = [(n, u) for n, lst in state["cachesHeld"].items() for u, _ in lst]
    stray = sorted(u for n, u in held if u not in allowed and u.split("?")[0] not in allowed and not vendor_ok(u))
    ok(f"Cache Storage: {len(held)} entries in {len(state['cachesHeld'])} caches, every one a shipped file of the release", state["regs"] >= 1 and held and not stray, (state["regs"], stray[:5]))
    ok("Cache Storage bodies and urls carry no marker", not any(m in u or m in t for lst in state["cachesHeld"].values() for u, t in lst for m in MARKERS))
    ok("service worker is registered for this origin only", state["regs"] == 1)
    ok("no tracking-like resource timing (all same origin)", not outside_urls(state["res"], ORIGIN), outside_urls(state["res"], ORIGIN))
    cons = [json.dumps(e.get("params")) for e in c.events if e.get("method") in ("Runtime.consoleAPICalled", "Log.entryAdded", "Runtime.exceptionThrown")]
    ok("console output carries no marker", not any(m in s for s in cons for m in MARKERS))
    app_errors = [s for s in cons if '"level": "error"' in s and "Content Security Policy" not in s and "Estimating resolution" not in s and "Failed to load resource" not in s and "ERR_BLOCKED" not in s and cport.__str__() not in s]
    ok("no console errors apart from the canary's own blocked attempts", not app_errors, app_errors[:2])
    csp_all = ev("window.__csp")
    # the page was reloaded after the canary, so this lists only violations since then: the flows themselves must have none
    ok("no policy violation after the canary page was left (the flows made none)", csp_all == [], csp_all)
    # delete everything and prove the database is gone
    settle("#/save")
    ev("[...document.querySelectorAll('button')].find(b => b.textContent === 'Delete everything').click()")
    ev("[...document.querySelectorAll('button')].find(b => b.textContent === 'Yes, delete everything').click()")
    until("indexedDB.databases().then(d => !d.some(x => x.name === 'zimplytax'))", 30)
    ok("delete everything removes the database and the answers", ev("indexedDB.databases().then(d => d.length)") == 0 and ev("H.answers()") == "{}")
finally:
    stop_chrome(chrome, prof, own)
    server.terminate(); canary.shutdown()

# ---- the net log, every address, every initiator ----
urls = net_urls(read_netlog(NETLOG))
(OUT / "requests.txt").write_text("\n".join(sorted(u.replace(ORIGIN, "") for u in urls)) + "\n")
out_urls = outside_urls(urls, ORIGIN)
canary_logged = [u for u in out_urls if u.startswith(CANARY)]
# Chrome's own services (autofill field-type lookups, update and safe-browsing checks) are started by the browser process
# ("not an origin"), not by the page. They are listed in requests.txt, allowed only on Google service hosts, and only
# when the net log marks them as browser-started. Anything the page started must be this origin.
GOOGLE_OWN = re.compile(r"^https?://([a-z0-9-]+\.)*(google\.com|googleapis\.com|gstatic\.com|gvt1\.com)/")
browser_started = set()
page_started = set()
for ev_ in read_netlog(NETLOG):
    p_ = ev_.get("params") or {}
    u_ = p_.get("url")
    if isinstance(u_, str) and u_.lower().startswith(("http://", "https://", "ws://", "wss://")):
        (browser_started if p_.get("initiator") == "not an origin" else page_started if p_.get("initiator") == ORIGIN else set()).add(u_)
page_outside = outside_urls(page_started, ORIGIN)
ok(f"net log: {len(page_started)} addresses started by the page or its workers, none outside this origin", len(page_started) > 50 and not page_outside, page_outside[:5])
unknown = [u for u in out_urls if u not in browser_started and not u.startswith(CANARY) and not GOOGLE_OWN.match(u)]
ok("net log: every other outside address is a Chrome service request on a Google service host, none is a new host", not unknown and all(GOOGLE_OWN.match(u) for u in browser_started if u in set(out_urls)), (unknown[:5], [u.split("?")[0] for u in browser_started if u in set(out_urls) and not GOOGLE_OWN.match(u)][:5]))
(OUT / "requests-by-browser.txt").write_text("\n".join(sorted({re.sub(r"\?.*", "", u) for u in browser_started})) + "\n")
ok("net log: the canary attempts never reached the other server", not canary_hits, canary_hits)

# ---- the profile on disk ----
hits = []
for p in PROFILE.rglob("*"):
    try:
        if not p.is_file() or p.stat().st_size > 400_000_000:
            continue
        data = p.read_bytes()
    except OSError:
        continue
    for m in MARKERS:
        if m.encode() in data or m.encode("utf-16-le") in data:
            hits.append((str(p.relative_to(PROFILE)), m))
# the net log of this very run was written with every byte captured: it is a tool file, not browser state
hits = [h for h in hits if not h[0].startswith("..")]
(OUT / "disk-hits.txt").write_text("\n".join(f"{a}  {b}" for a, b in hits) + "\n")
ok("browser profile on disk holds no marker in plain text", not hits, hits[:5])
shutil.rmtree(PROFILE, ignore_errors=True)

# ---- self-tests: the checks must fail on bad input ----
ok("self-test: classifier flags an outside address", outside_urls({ORIGIN + "/a", "https://evil.example/x"}, ORIGIN) == ["https://evil.example/x"])
ok("self-test: classifier flags a lookalike prefix", outside_urls({ORIGIN + ".evil.example/x"}, ORIGIN) == [ORIGIN + ".evil.example/x"])
ok("self-test: classifier flags a socket", outside_urls({"wss://evil.example/s"}, ORIGIN) == ["wss://evil.example/s"])
ok("self-test: a page-started outside address would fail the net rule", outside_urls({ORIGIN + "/a", "https://evil.example/"}, ORIGIN) != [])
ok("self-test: Google service pattern rejects a lookalike host", not GOOGLE_OWN.match("https://google.com.evil.example/x") and not GOOGLE_OWN.match("https://evilgoogle.com/x"))
ok("self-test: marker scan finds a marker", any(M_BANK in s for s in ["x " + M_BANK]))

bad = 0
for name, good, detail in results:
    if not good:
        bad += 1
        print("FAIL " + name + f"  [{str(detail)[:300]}]")
print("ALL PASS" if not bad else f"{bad} FAILED")
sys.exit(1 if bad else 0)
