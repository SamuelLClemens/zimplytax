"""ZT-P7 proof: the "Marked ESTIMATED" box on the result screen, at 375 and 1440 px.
Seeds a fictional person with Israeli housing costs above the Tel Aviv limit (so the city limit decides Form 2555
line 29b) and checks: the box shows with the housing line; no sideways scroll; taps 44 px or more. A second case (US-based, taxable income
under 100,000) shows only the Tax Table line. A third case (housing costs below the limit) shows no box at all. Screenshots go to OUT.
Usage: python3 -I scripts/verify_estimated.py <repo_root> <out_dir>   (needs the tool sandbox off)"""
import json, sys, threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from cdp import start_chrome, stop_chrome, shot, free_port, wait_http

ROOT, OUT = Path(sys.argv[1]).resolve(), Path(sys.argv[2])
OUT.mkdir(parents=True, exist_ok=True)


class H(SimpleHTTPRequestHandler):
    def handle(self):
        try: super().handle()
        except (BrokenPipeError, ConnectionResetError): pass
    def log_message(self, *a): pass


port = free_port()
BASE = f"http://127.0.0.1:{port}/"
srv = ThreadingHTTPServer(("127.0.0.1", port), partial(H, directory=str(ROOT / "site")))
threading.Thread(target=srv.serve_forever, daemon=True).start()
wait_http(BASE)
chrome, prof, own, c = start_chrome(extra=["--disable-background-networking", "--disable-component-update", "--no-pings"])
results = []
def ok(name, cond, detail=""): results.append((name, bool(cond), detail))

SEED = """(async (extra) => {
  const A = await import('./js/lib/answers.js'), I = await import('./js/lib/interview.js');
  const T = Object.assign({ status: 'single', taxpayerAge65: false, taxpayerBlind: false, canBeClaimedAsDependent: false, qualifyingChildren: 0,
    otherDependents: 0, wages: 120000, federalWithholding: 5000, socialSecurityTaxWithheld: 7440, medicareTaxWithheld: 1740, medicareWages: 120000, qualifiedTipsOrOvertime: false, citizenship: 'citizen',
    taxableInterest: 0, estimatedTaxPayments: 0, otherIncome: false, taxHomeForeign: true, test: 'bfr', qualifyingDays: 365, totalWorkdays: 250,
    usWorkdays: 0, claimHousing: false, israeliTax: 0, ftcCarryover: 0, lastState: 'other', foreignTrust: false, usDays: ['2026-03-02', '2026-03-03'], travelDaysLost: 0,
    accounts: [{ name: 'Example Bank', country: 'Israel', maxBalance: 18000 }] }, extra);
  const g = await A.loadGraph(); let n = 0;
  for (;;) { const q = I.firstUnanswered(g, A.getAnswers()); if (!q || n++ > 80) break;
    if (!(q.id in T)) return 'unknown question ' + q.id; A.setAnswer(q.id, T[q.id]); }
  return 'ok';
})"""
STATE = """(() => { const v = document.querySelector('#view');
  const box = v.querySelector('.note-box.estimated');
  const taps = [...v.querySelectorAll('a,button')].filter(e => e.offsetParent).map(e => [e.textContent.trim().slice(0,24), Math.round(e.getBoundingClientRect().height)]).filter(x => x[1] < 44);
  return JSON.stringify({ h1: (v.querySelector('h1') || {}).textContent, box: box ? box.innerText : null, sw: document.documentElement.scrollWidth, taps }); })()"""


def go(h):
    c.value(f"location.hash={json.dumps(h)}"); c.sleep(150)
    for _ in range(40):
        if c.value("!!document.querySelector('#view h1')"): break
        c.sleep(150)
    c.sleep(300)


def run(tag, w, hgt, extra, name, want_table, want_housing):
    c.call("Page.navigate", url=BASE); c.sleep(1200)
    ok(f"seed {name} {tag}", c.value(f"({SEED})({json.dumps(extra)})", wait=True) == "ok")
    go("#/result")
    st = json.loads(c.value(STATE))
    ok(f"{name} {tag}: result screen", st["h1"] == "Here is what I found", st["h1"])
    box = st["box"] or ""
    ok(f"{name} {tag}: box heading says ESTIMATED when something is estimated", ("Marked ESTIMATED" in box) == (want_table or want_housing), box[:80])
    ok(f"{name} {tag}: tax table line", ("Tax Table" in box) == want_table, box)
    ok(f"{name} {tag}: housing line", ("housing cost limit" in box) == want_housing, box)
    ok(f"{name} {tag}: no sideways scroll", st["sw"] <= w, st["sw"])
    ok(f"{name} {tag}: taps 44 px or more", not st["taps"], st["taps"])
    full = c.value("document.documentElement.scrollHeight")
    import base64
    data = c.call("Page.captureScreenshot", format="png", captureBeyondViewport=True,
                  clip={"x": 0, "y": 0, "width": w, "height": full, "scale": 1})["data"]
    (OUT / f"{name}-{w}.png").write_bytes(base64.b64decode(data))


try:
    c.call("Runtime.enable"); c.call("Page.enable"); c.call("Network.enable")
    c.call("Network.setBypassServiceWorker", bypass=True)
    c.call("Network.setCacheDisabled", cacheDisabled=True)
    for w, hgt, mobile in ((1440, 900, False), (375, 812, True)):
        c.call("Emulation.setDeviceMetricsOverride", width=w, height=hgt, deviceScaleFactor=1, mobile=mobile)
        tag = f"{w}px"
        run(tag, w, hgt, {"claimHousing": True, "housingExpenses": 70000, "housingLocation": "telAviv"}, "city", False, True)
        run(tag, w, hgt, {"wages": 60000, "medicareWages": 60000, "medicareTaxWithheld": 870, "socialSecurityTaxWithheld": 3720, "taxHomeForeign": False}, "plain", True, False)
        run(tag, w, hgt, {"claimHousing": True, "housingExpenses": 30000, "housingLocation": "telAviv"}, "below", False, False)
finally:
    stop_chrome(chrome, prof, own); srv.shutdown()

bad = [r for r in results if not r[1]]
for n, o, d in results:
    print(("PASS " if o else "FAIL ") + n + ("" if o else "  -> " + str(d)))
print(f"{len(results) - len(bad)} of {len(results)} passed")
sys.exit(1 if bad else 0)
