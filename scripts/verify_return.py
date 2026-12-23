"""ZT-RETURN proof (375 and 1440 px): the welcome screen offers "Continue where you stopped" only when a save exists,
the unlock lands on the review screen with the saved date, and the result screen gives a calendar file with the three
filing dates. The file is read back and its dates are compared with data/tax-2026.json (each date carries 3 sources).
Fictional answers and a throwaway passcode only.
Usage: python3 -I scripts/verify_return.py <site_dir> <out_dir>   (needs the tool sandbox off)"""
import json, subprocess, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from cdp import start_chrome, stop_chrome, free_port, wait_http, shot, read_netlog

ROOT = Path(__file__).resolve().parent.parent
SITE, OUT = Path(sys.argv[1]).resolve(), Path(sys.argv[2])
OUT.mkdir(parents=True, exist_ok=True)
port = free_port()
ORIGIN = f"http://127.0.0.1:{port}"
BASE = ORIGIN + "/"
server = subprocess.Popen([sys.executable, "-I", str(ROOT / "scripts" / "headers_server.py"), str(port), str(SITE)],
                          stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
wait_http(BASE)
NETLOG = OUT / "netlog.json"
chrome, prof, own, c = start_chrome(extra=["--no-pings", f"--log-net-log={NETLOG}", "--net-log-capture-mode=Default"])
results = []
def ok(name, cond, detail=""):
    results.append((name, bool(cond), detail))
    print(("ok   " if cond else "FAIL ") + name + ("" if cond else "  [" + str(detail) + "]"), flush=True)

PASS = "throwaway test phrase 2026"
ANSWERS = {"status": "single", "taxpayerAge65": False, "taxpayerBlind": False, "canBeClaimedAsDependent": False, "qualifyingChildren": 0,
    "otherDependents": 0, "wages": 120000, "federalWithholding": 5000, "socialSecurityTaxWithheld": 7440, "medicareTaxWithheld": 1740,
    "medicareWages": 120000, "qualifiedTipsOrOvertime": False, "taxableInterest": 0, "estimatedTaxPayments": 0, "otherIncome": False, "taxHomeForeign": True,
    "citizenship": "citizen", "test": "bfr", "usDays": ["2026-03-02", "2026-03-03"], "qualifyingDays": 365, "travelDaysLost": 0,
    "totalWorkdays": 250, "usWorkdays": 0, "claimHousing": False, "israeliTax": 0, "ftcCarryover": 0,
    "accounts": [{"name": "Example Bank", "country": "Israel", "maxBalance": 18000}], "foreignTrust": False, "lastState": "FL"}
VIEW = "!!document.querySelector('#view h1, #view h2')"
def load(path):
    c.go(BASE + path, ready=VIEW)
def ev(js): return c.value(js, wait=True)
def wipe():
    ev("(async () => { await new Promise(r => { const q = indexedDB.deleteDatabase('zimplytax'); q.onsuccess = r; q.onerror = r; q.onblocked = r; }); })()")
def seed_save():
    ev("""(async () => { const cr = await import('./js/lib/crypto.js'); const { idbBackend } = await import('./js/lib/idb.js');
        const s = await cr.newSession(%s);
        await idbBackend.put('answers', await cr.seal(s, { schema: 1, savedAt: '2026-12-10T09:30:00.000Z', answers: %s })); })()""" % (json.dumps(PASS), json.dumps(ANSWERS)))

try:
    c.call("Runtime.enable"); c.call("Log.enable"); c.call("Page.enable"); c.call("Network.enable")
    for w, hgt, mobile in ((1440, 900, False), (375, 812, True)):
        tag = str(w)
        c.call("Emulation.setDeviceMetricsOverride", width=w, height=hgt, deviceScaleFactor=1, mobile=mobile)
        load(""); wipe(); load("")
        ok(f"{tag}: no saved return, no welcome-back card", ev("!document.getElementById('back-card')") is True)
        words = ev("""(() => { let n = 0; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
            while (w.nextNode()) { const t = w.currentNode.textContent.trim(); if (!t) continue; const pe = w.currentNode.parentElement;
              const r = document.createRange(); r.selectNodeContents(w.currentNode); const b = r.getBoundingClientRect();
              if (b.width > 0 && b.top < innerHeight && b.bottom > 0 && getComputedStyle(pe).visibility !== 'hidden') n += t.split(/\\s+/).length; } return n; })()""")
        if w == 375: ok("375: first screen has 60 words or fewer (ZT-M10, same rule as scripts/measure_leader.py)", words <= 60, words)
        ok(f"{tag}: start button still shows", ev("!!document.querySelector('a[href=\"#/interview\"]')") is True)
        seed_save(); load("")
        c.wait_for("!!document.getElementById('back-card')", 20)
        ok(f"{tag}: a saved return shows the welcome-back card", ev("!!document.getElementById('back-card')") is True)
        sw = ev("document.documentElement.scrollWidth")
        ok(f"{tag}: welcome has no sideways scroll", sw <= w, sw)
        small = ev("""[...document.querySelectorAll('#view a,#view button')].filter(e=>e.offsetParent)
            .map(e=>[(e.textContent||'').trim().slice(0,24), Math.round(e.getBoundingClientRect().height)]).filter(x=>x[1]<44)""")
        ok(f"{tag}: welcome tap targets >= 44px", not small, small)
        full = ev("document.documentElement.scrollHeight")
        c.call("Emulation.setDeviceMetricsOverride", width=w, height=max(hgt, full), deviceScaleFactor=1, mobile=mobile)
        ev("new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))"); shot(c, OUT / f"welcome-back-{tag}.png", w, max(hgt, full))
        c.call("Emulation.setDeviceMetricsOverride", width=w, height=hgt, deviceScaleFactor=1, mobile=mobile)
        ev("document.querySelector('#back-card a').click()")
        c.wait_for("location.hash === '#/save' && !!document.getElementById('restore-pass')", 20)
        ok(f"{tag}: the card leads to the unlock field", ev("!!document.getElementById('restore-pass')") is True)
        ev("(() => { const i = document.getElementById('restore-pass'); i.value = %s; i.form.requestSubmit(); })()" % json.dumps(PASS))
        c.wait_for("location.hash === '#/review' && !!document.getElementById('opened-note')", 30)
        note = ev("(document.getElementById('opened-note') || {}).textContent") or ""
        ok(f"{tag}: review says when the answers were saved", "December 10, 2026" in note, note)
        # result screen: the calendar file
        ev("location.hash = '#/result'")
        c.wait_for("!!document.getElementById('dates-btn')", 30)
        ok(f"{tag}: result offers the dates file", ev("!!document.getElementById('dates-btn')") is True)
        ev("window.__blob = null; const o = URL.createObjectURL.bind(URL); URL.createObjectURL = (b) => { window.__blob = b; return o(b); }; document.getElementById('dates-btn').click();")
        c.wait_for("!!window.__blob", 10)
        ics = ev("window.__blob ? window.__blob.text() : ''") or ""
        figs = json.loads((SITE / "data" / "tax-2026.json").read_text())["filingDates"]
        want = sorted(v["value"].replace("-", "") for v in figs.values())
        got = sorted(l.split(":")[1] for l in ics.split("\r\n") if l.startswith("DTSTART;VALUE=DATE:"))
        ok(f"{tag}: the file holds the three dates from the data file", got == want and len(got) == 3, (got, want))
        ok(f"{tag}: the file is a calendar file with reminders", ics.startswith("BEGIN:VCALENDAR\r\n") and ics.endswith("END:VCALENDAR\r\n") and ics.count("TRIGGER:-P7D") == 3)
        ok(f"{tag}: every date carries 3 sources", all(len(v["sources"]) >= 3 and len(set(v["sources"])) >= 3 for v in figs.values()))
        sw = ev("document.documentElement.scrollWidth")
        ok(f"{tag}: result has no sideways scroll", sw <= w, sw)
        small = ev("""[...document.querySelectorAll('#view a,#view button')].filter(e=>e.offsetParent)
            .map(e=>[(e.textContent||'').trim().slice(0,24), Math.round(e.getBoundingClientRect().height)]).filter(x=>x[1]<44)""")
        ok(f"{tag}: result tap targets >= 44px", not small, small)
        full = ev("document.documentElement.scrollHeight")
        c.call("Emulation.setDeviceMetricsOverride", width=w, height=max(hgt, full), deviceScaleFactor=1, mobile=mobile)
        ev("new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))"); shot(c, OUT / f"result-dates-{tag}.png", w, max(hgt, full))
        c.call("Emulation.setDeviceMetricsOverride", width=w, height=hgt, deviceScaleFactor=1, mobile=mobile)
        wipe()
    # Hebrew card
    c.call("Emulation.setDeviceMetricsOverride", width=375, height=812, deviceScaleFactor=1, mobile=True)
    load(""); seed_save(); load("?lang=he")
    c.wait_for("!!document.getElementById('back-card')", 20)
    ok("375 he: welcome-back card shows right to left without sideways scroll",
       ev("document.documentElement.dir") == "rtl" and ev("document.documentElement.scrollWidth") <= 375)
    wipe()
    errors = [e for e in c.events if e.get("method") == "Runtime.exceptionThrown"
              or (e.get("method") == "Log.entryAdded" and e["params"]["entry"]["level"] == "error")]
    ok("no console errors", not errors, str(errors)[:400])
finally:
    stop_chrome(chrome, prof, own)
    server.terminate()
urls = set()
for e in read_netlog(NETLOG):
    p = e.get("params") or {}
    u = p.get("url")
    if isinstance(u, str) and u.startswith(("http://", "https://", "ws://", "wss://")) and p.get("initiator") == ORIGIN:
        urls.add(u)
outside = sorted(u for u in urls if not u.startswith(ORIGIN + "/"))
ok(f"net log: {len(urls)} app-started requests, all same-origin", bool(urls) and not outside, outside[:5])
bad = sum(1 for _, g, _ in results if not g)
print("ALL PASS" if not bad else f"{bad} FAILED")
sys.exit(1 if bad else 0)
