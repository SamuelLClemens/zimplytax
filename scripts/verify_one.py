"""ZT-ONE proof, English and Hebrew at 375 and 1440 px, with invented amounts: the interview asks one W-2 amount at a time.
Each of the five boxes is its own screen; empty and unreadable input stay with an error; going back keeps what was typed,
submitted or not, and never traps the person; a change from the review page opens one amount and returns there.
Usage: python3 -I scripts/verify_one.py <site_dir> <out_dir>   (needs the tool sandbox off)"""
import json, subprocess, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from cdp import start_chrome, stop_chrome, shot, free_port, wait_http

ROOT = Path(__file__).resolve().parent.parent
SITE, OUT = Path(sys.argv[1]), Path(sys.argv[2])
OUT.mkdir(parents=True, exist_ok=True)
port = free_port()
BASE = f"http://127.0.0.1:{port}/"
server = subprocess.Popen([sys.executable, "-I", str(ROOT / "scripts" / "headers_server.py"), str(port), str(SITE)],
                          stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
results = []
def ok(name, cond, detail=""):
    results.append((name, bool(cond), detail))

# Box order, with a different invented amount in each so that a mixed-up field shows.
BOXES = [("wages", "120,000", 120000), ("federalWithholding", "5000", 5000), ("socialSecurityTaxWithheld", "7440", 7440),
         ("medicareTaxWithheld", "1740", 1740), ("medicareWages", "120000", 120000)]
BEFORE = {"status": "single", "taxpayerAge65": False, "taxpayerBlind": False, "canBeClaimedAsDependent": False,
          "qualifyingChildren": 0, "otherDependents": 0}
SETTLED = "!!document.querySelector('#view h1, #view h2') && document.getElementById('view').dataset.route === location.hash"

wait_http(BASE)
chrome, prof, own, c = start_chrome(extra=["--disable-background-networking", "--disable-component-update", "--no-pings"])

def settle():
    c.wait_for(SETTLED, 30)
    c.value("new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))", wait=True)
def route(hash_):
    c.value(f"location.hash = {json.dumps(hash_)}"); settle()
def here():
    return c.value("location.hash")
def fields():
    return c.value("[...document.querySelectorAll('#view form input.text-in')].map(i => i.id + '=' + i.value)") or []
def type_in(text):
    c.value(f"(() => {{ const i = document.getElementById('answer'); if (!i) return; i.value = {json.dumps(text)}; i.dispatchEvent(new Event('input', {{bubbles: true}})); }})()")
def submit():
    c.value("document.querySelector('form.question').requestSubmit()"); settle()
def back():
    c.value("document.querySelector('form.question .link-row a').click()"); settle()
def error():
    return c.value("(document.getElementById('answer-error') || {}).textContent || ''")
def stored():
    return c.value("import('./js/lib/answers.js').then((m) => m.getAnswers())", wait=True)

try:
    for m in ("Runtime", "Log", "Page", "Network"):
        c.call(m + ".enable")
    c.call("Network.setBypassServiceWorker", bypass=True)
    for lang in ("en", "he"):
        for w, hgt, mobile in ((375, 812, True), (1440, 900, False)):
            tag = f"{lang} {w}"
            c.call("Emulation.setDeviceMetricsOverride", width=w, height=hgt, deviceScaleFactor=1, mobile=mobile)
            c.go(BASE + f"?lang={lang}&w={w}", ready="!!document.querySelector('#view h1, #view h2')")
            settle()
            c.value(f"(async () => {{ const a = await import('./js/lib/answers.js'); await a.loadGraph(); for (const [k, v] of Object.entries({json.dumps(BEFORE)})) a.setAnswer(k, v); return 1; }})()", wait=True)
            titles = c.value("import('./js/lib/answers.js').then(async (a) => Object.fromEntries((await a.loadGraph()).questions.map((q) => [q.id, q.title])))", wait=True)
            route("#/interview/wages")
            for n, (qid, text, _) in enumerate(BOXES):
                h1 = c.value("document.querySelector('#view h1').textContent")
                ok(f"{tag} box {n + 1}: its own screen with one amount field", here() == "#/interview/" + qid and fields() == ["answer="], [here(), fields()])
                ok(f"{tag} box {n + 1}: the heading is this box's question", h1 == titles[qid], h1)
                sw = c.value("document.documentElement.scrollWidth")
                ok(f"{tag} box {n + 1}: no sideways scroll", sw <= w, sw)
                if n in (0, 1, 4):
                    shot(c, OUT / f"box{n + 1}-{lang}-{w}.png", w, hgt)
                if "W-2" in h1:
                    lines = c.value("[...document.querySelectorAll('#view h1 .keep')].map((s) => s.getClientRects().length)")
                    ok(f"{tag} box {n + 1}: W-2 stays on one line in the heading", lines == [1] * h1.count("W-2"), lines)
                if n == 2 and w == 1440:
                    type_in("5270")
                    c.value("document.querySelector('.sofar-list a[href*=\"/wages?\"]').click()"); settle()
                    route("#/interview/" + qid)
                    ok(f"{tag} box 3: an amount typed but not sent survives the side list", fields() == ["answer=5270"], fields())
                    type_in("")
                submit()
                ok(f"{tag} box {n + 1}: empty stays and says why", here() == "#/interview/" + qid and error() != "", [here(), error()])
                type_in("abc"); submit()
                ok(f"{tag} box {n + 1}: text that is not money stays and says why", here() == "#/interview/" + qid and error() != "", [here(), error()])
                if n == 1:
                    shot(c, OUT / f"error-{lang}-{w}.png", w, hgt)
                    back()
                    ok(f"{tag} box 2: Back is not held by a wrong value", here() == "#/interview/wages", here())
                    ok(f"{tag} box 1: the submitted amount is still there", fields() == ["answer=120000"], fields())
                    submit()
                    ok(f"{tag} box 2: the wrong value was not kept", fields() == ["answer="], fields())
                    type_in("4321"); back()
                    submit()
                    ok(f"{tag} box 2: an amount typed but not sent survives Back", fields() == ["answer=4321"], fields())
                type_in(text); submit()
            ok(f"{tag}: after box 5 comes the next question", here() == "#/interview/qualifiedTipsOrOvertime", here())
            got = stored()
            ok(f"{tag}: the five stored amounts are the typed ones", all(got.get(q) == v for q, _, v in BOXES), {q: got.get(q) for q, _, _ in BOXES})
            ok(f"{tag}: the page reads {'right to left' if lang == 'he' else 'left to right'}",
               c.value("getComputedStyle(document.querySelector('#view h1')).direction") == ("rtl" if lang == "he" else "ltr"))
            route("#/interview/medicareTaxWithheld?edit=1")
            ok(f"{tag}: a change from the review page opens one amount", fields() == ["answer=1740"], fields())
            type_in("1750"); c.value("document.querySelector('form.question').requestSubmit()")
            c.wait_for("location.hash !== '#/interview/medicareTaxWithheld?edit=1'", 30); settle()
            after = stored()
            ok(f"{tag}: the change is stored and only that box moved", after.get("medicareTaxWithheld") == 1750 and after.get("medicareWages") == 120000 and after.get("wages") == 120000,
               {q: after.get(q) for q, _, _ in BOXES})
    errors = [e for e in c.events if e.get("method") == "Runtime.exceptionThrown" or (e.get("method") == "Log.entryAdded" and e["params"]["entry"]["level"] == "error")]
    ok("no console errors", not errors, str(errors)[:300])
finally:
    stop_chrome(chrome, prof, own)
    server.terminate()

failed = 0
for name, good, detail in results:
    print(("PASS " if good else "FAIL ") + name + ("" if good else f"  [{detail}]"))
    failed += not good
print("ALL PASS" if not failed else f"{failed} of {len(results)} FAILED")
sys.exit(1 if failed else 0)
