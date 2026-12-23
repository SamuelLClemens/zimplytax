"""ZT-P2 proof: the honest error screen on the real screen, at 375 and 1280 px.
Forces each failure in headless Chrome: a data file that answers HTTP 500 (load), a figures file that is valid
but empty so the engine throws (calc), and IndexedDB that refuses to open (a save). For each it checks: the failure
screen (not "page not found"), plain words with what failed, that answers are kept, and what to do next; no raw
error text; the answers still in memory; no sideways scroll; taps 44 px or more; focus on the heading; Try again
recovers when the failure is lifted. Also: a made-up address still shows "page not here". Screenshots go to OUT.
Usage: python3 -I scripts/verify_errors.py <repo_root> <out_dir>   (needs the tool sandbox off)"""
import json, sys, threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from cdp import start_chrome, stop_chrome, shot, free_port, wait_http

ROOT, OUT = Path(sys.argv[1]).resolve(), Path(sys.argv[2])
OUT.mkdir(parents=True, exist_ok=True)
BREAK = {}   # url path -> "500" or "empty"

class H(SimpleHTTPRequestHandler):
    def handle(self):
        try: super().handle()
        except (BrokenPipeError, ConnectionResetError): pass
    def log_message(self, *a): pass
    def do_GET(self):
        mode = BREAK.get(self.path.split("?")[0])
        if mode == "500":
            self.send_response(500); self.send_header("Content-Length", "0"); self.end_headers(); return
        if mode == "empty":
            body = b"{}"
            self.send_response(200); self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body))); self.end_headers(); self.wfile.write(body); return
        super().do_GET()

port = free_port()
BASE = f"http://127.0.0.1:{port}/"
ThreadingHTTPServer.request_queue_size = 128   # the default of 5 can turn a file away on a busy machine, and one lost file is a blank page
srv = ThreadingHTTPServer(("127.0.0.1", port), partial(H, directory=str(ROOT / "site")))
threading.Thread(target=srv.serve_forever, daemon=True).start()
wait_http(BASE)
chrome, prof, own, c = start_chrome(extra=["--disable-background-networking", "--disable-component-update", "--no-pings"])
results = []
def ok(name, cond, detail=""): results.append((name, bool(cond), detail))

SEED = """(async () => {
  const A = await import('./js/lib/answers.js'), I = await import('./js/lib/interview.js');
  const T = { status: 'single', taxpayerAge65: false, taxpayerBlind: false, canBeClaimedAsDependent: false, qualifyingChildren: 0,
    otherDependents: 0, wages: 120000, federalWithholding: 5000, socialSecurityTaxWithheld: 7440, medicareTaxWithheld: 1740, medicareWages: 120000, qualifiedTipsOrOvertime: false, citizenship: 'citizen',
    taxableInterest: 0, estimatedTaxPayments: 0, otherIncome: false, taxHomeForeign: true, test: 'bfr', qualifyingDays: 365, totalWorkdays: 250,
    usWorkdays: 0, claimHousing: false, israeliTax: 0, ftcCarryover: 0, lastState: 'other', foreignTrust: false, usDays: ['2026-03-02', '2026-03-03'], travelDaysLost: 0,
    accounts: [{ name: 'Example Bank', country: 'Israel', maxBalance: 18000 }] };
  const g = await A.loadGraph(); let n = 0;
  for (;;) { const q = I.firstUnanswered(g, A.getAnswers()); if (!q || n++ > 80) break;
    if (!(q.id in T)) return 'unknown question ' + q.id; A.setAnswer(q.id, T[q.id]); }
  return 'ok';
})()"""
STATE = """(() => { const v = document.querySelector('#view');
  const taps = [...v.querySelectorAll('a,button')].filter(e => e.offsetParent).map(e => [e.textContent.trim().slice(0,24), Math.round(e.getBoundingClientRect().height)]).filter(x => x[1] < 44);
  return JSON.stringify({ kind: (v.querySelector('[data-failure]') || {dataset:{}}).dataset.failure || null, h1: (v.querySelector('h1') || { textContent: 'NO HEADING' }).textContent,
    text: v.innerText, focus: document.activeElement && document.activeElement.tagName, sw: document.documentElement.scrollWidth, taps }); })()"""
KEYS = "(async () => JSON.stringify(Object.keys((await import('./js/lib/answers.js')).getAnswers()).length))()"

def go(h, wait=600):
    c.value(f"location.hash={json.dumps(h)}"); c.sleep(150)
    for _ in range(40):   # wait up to 6 s for a screen with a heading, never a fixed sleep alone
        if c.value("!!document.querySelector('#view h1')"): break
        c.sleep(150)
    c.sleep(250)
def state(): return json.loads(c.value(STATE))
def unfinished():
    """The requests of this page load that failed or never ended: the evidence when the app does not start."""
    path, state = {}, {}
    for e in c.events:
        m, p = e.get("method"), e.get("params", {})
        if m == "Network.requestWillBeSent": path[p["requestId"]] = p["request"]["url"].replace(BASE, "/"); state[p["requestId"]] = "no end"
        elif m == "Network.loadingFinished": state.pop(p["requestId"], None)
        elif m == "Network.loadingFailed": state[p["requestId"]] = p.get("errorText", "failed")
    return [f"{path.get(i, '?')}: {why}" for i, why in state.items()]
def fresh(blockers=None):
    BREAK.clear(); BREAK.update(blockers or {}); c.events.clear()
    c.call("Page.navigate", url=BASE); c.sleep(1200)
    for _ in range(60):   # the app must have drawn its first screen before a proof starts (a busy machine needs more than 1.2 s)
        if c.value("!!document.querySelector('#view h1') && 'route' in document.getElementById('view').dataset"): return
        c.sleep(250)
    ok("the app starts within 16 s", False, c.value("document.readyState + ' | ' + document.body.innerText.slice(0, 200)") + f" | requests: {unfinished()}")

try:
    c.call("Runtime.enable"); c.call("Page.enable"); c.call("Network.enable")
    c.call("Network.setBypassServiceWorker", bypass=True)
    c.call("Network.setCacheDisabled", cacheDisabled=True)
    for w, hgt, mobile in ((1280, 800, False), (375, 812, True)):
        c.call("Emulation.setDeviceMetricsOverride", width=w, height=hgt, deviceScaleFactor=1, mobile=mobile)
        tag = f"{w}px"
        raw_bits = ["interview.json", "tax-2026.json", "HTTP 500", "TypeError", "undefined", "Error:"]

        def judge(name, want, st):
            t = st["text"]
            ok(f"{name} {tag}: failure screen of kind {want}", st["kind"] == want, st["kind"])
            ok(f"{name} {tag}: not the 'not here' page", "not here" not in t and "not found" not in t.lower(), st["h1"])
            ok(f"{name} {tag}: says answers are kept", "answers are kept" in t.lower(), t[:200])
            ok(f"{name} {tag}: no raw error text", not any(b in t for b in raw_bits), t)
            ok(f"{name} {tag}: no sideways scroll", st["sw"] <= w, st["sw"])
            ok(f"{name} {tag}: taps 44 px or more", not st["taps"], st["taps"])
            ok(f"{name} {tag}: focus on the heading", st["focus"] == "H1", st["focus"])

        # 1. load failure: a data file answers HTTP 500, then lifts and Try again recovers
        fresh()
        ok(f"seed {tag}", c.value(SEED, wait=True) == "ok")
        n_before = json.loads(c.value(KEYS, wait=True))
        fresh_graph = c.value("(async()=>{const m=await import('./js/lib/answers.js'); return 1})()", wait=True)
        # break after the seed: the graph is cached in memory, so break the figures file and open the result
        BREAK["/data/tax-2026.json"] = "500"
        go("#/result", 900)
        st = state(); judge("load", "load", st)
        shot(c, OUT / f"load-{w}.png", w, max(hgt, c.value("document.documentElement.scrollHeight")))
        ok(f"load {tag}: answers still in memory", json.loads(c.value(KEYS, wait=True)) == n_before, n_before)
        BREAK.clear()
        c.value("[...document.querySelectorAll('button')].find(b=>b.textContent.includes('Try again')).click()"); c.sleep(900)
        ok(f"load {tag}: Try again recovers to the result", "Here is what I found" in state()["text"], state()["h1"])

        # 2. calc failure: figures file is valid JSON but empty, so the engine throws
        fresh(); c.value(SEED, wait=True); n_before = json.loads(c.value(KEYS, wait=True))
        BREAK["/data/tax-2026.json"] = "empty"
        go("#/result", 900)
        st = state(); judge("calc", "calc", st)
        ok(f"calc {tag}: way back to the answers", "Check my answers" in st["text"])
        shot(c, OUT / f"calc-{w}.png", w, max(hgt, c.value("document.documentElement.scrollHeight")))
        ok(f"calc {tag}: answers still in memory", json.loads(c.value(KEYS, wait=True)) == n_before, n_before)

        # 3. save failure: IndexedDB refuses to open; the save screen opens and the failed save says so in plain words
        fresh(); c.value(SEED, wait=True); n_before = json.loads(c.value(KEYS, wait=True))
        c.value("indexedDB.open = () => { throw new Error('forced') }")
        go("#/save", 900)
        c.value("""(() => { const set = (id, v) => { const e = document.getElementById(id); e.value = v; e.dispatchEvent(new Event('input', {bubbles: true})); };
          set('save-pass', 'test passcode 2026'); set('save-pass2', 'test passcode 2026');
          [...document.querySelectorAll('button')].find(b => b.textContent.trim() === 'Save my answers').click(); })()""")
        for _ in range(60):   # the key step is slow: poll for the message, up to 15 s
            if c.value("!!document.querySelector('.field-error[role=alert]:not(:empty)')"): break
            c.sleep(250)
        msg = c.value("(document.querySelector('.field-error[role=alert]:not(:empty)') || {}).textContent || ''")
        ok(f"save {tag}: a failed save says what failed and that answers are kept", "cannot save" in msg and "kept" in msg, msg)
        ok(f"save {tag}: no raw error text", "forced" not in msg and "Error" not in msg, msg)
        shot(c, OUT / f"save-{w}.png", w, max(hgt, c.value("document.documentElement.scrollHeight")))
        ok(f"save {tag}: answers still in memory", json.loads(c.value(KEYS, wait=True)) == n_before, n_before)

        # 4. a screen that throws for another reason is a failure, not "not found"
        fresh(); BREAK["/data/interview.json"] = "500"
        go("#/review", 900)
        st = state(); judge("review-load", "load", st)

        # 5. a made-up address is still "not here"
        fresh(); go("#/zzz", 500)
        st = state(); ok(f"notfound {tag}: still the page-missing screen", st["kind"] is None and "not here" in st["text"], st["h1"])
finally:
    stop_chrome(chrome, prof, own); srv.shutdown()

bad = [r for r in results if not r[1]]
for name, good, detail in results: print(("PASS " if good else "FAIL ") + name + ("" if good else f"  [{detail}]"))
print(f"{len(results) - len(bad)} of {len(results)} passed")
sys.exit(1 if bad else 0)
