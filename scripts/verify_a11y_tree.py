"""ZT-M3: accessibility tree check of every screen (what a screen reader is given), at 375 px.
Uses Chrome's own accessibility tree (CDP Accessibility.getFullAXTree), not the page's HTML:
 - every control (button, link, text box, radio, check box, select, spin button) has a non-empty name
 - exactly one level-1 heading, one main landmark, a language on the page, no image without a name unless decorative
 - radio buttons are grouped (a group or fieldset name) and a text box has its label
 - after each navigation the focus lands on the heading (screen readers announce it)
It does NOT replace a listening test with VoiceOver; that stays an owner or tester step (see docs/proof-flow.md).
Usage: python3 -I scripts/verify_a11y_tree.py <site_dir> <out_dir>   (needs the tool sandbox off)"""
import json, subprocess, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from cdp import start_chrome, stop_chrome, free_port, wait_http

ROOT = Path(__file__).resolve().parent.parent
SITE, OUT = Path(sys.argv[1]), Path(sys.argv[2])
OUT.mkdir(parents=True, exist_ok=True)
port = free_port()
BASE = f"http://127.0.0.1:{port}/"
server = subprocess.Popen([sys.executable, "-I", str(ROOT / "scripts" / "headers_server.py"), str(port), str(SITE)],
                          stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
wait_http(BASE)
chrome, prof, own, c = start_chrome(extra=["--no-pings"])
results = []
def ok(name, cond, detail=""):
    results.append((name, bool(cond), detail))
ANSWERS = {"status": "single", "taxpayerAge65": "no", "taxpayerBlind": "no", "canBeClaimedAsDependent": "no", "qualifyingChildren": "0",
    "otherDependents": "0", "wages": "120,000", "federalWithholding": "5000", "socialSecurityTaxWithheld": "7440", "medicareTaxWithheld": "1740",
    "medicareWages": "120,000", "qualifiedTipsOrOvertime": "no", "taxableInterest": "0", "estimatedTaxPayments": "0", "taxHomeForeign": "yes",
    "citizenship": "citizen", "test": "bfr", "qualifyingDays": "365", "travelDaysLost": "0", "totalWorkdays": "250", "usWorkdays": "0",
    "claimHousing": "no", "israeliTax": "0", "ftcCarryover": "0", "foreignTrust": "no", "lastState": "other"}
CHOICE = {"status", "citizenship", "test", "testPpt", "lastState", "housingLocation"}
VIEW = "!!document.querySelector('#view h1, #view h2')"
CONTROLS = {"button", "link", "textbox", "radio", "checkbox", "combobox", "spinbutton", "searchbox", "switch", "slider"}
def settle():
    c.wait_for(VIEW, 30)
    c.value("new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))", wait=True)
def audit(tag, focus_check=True):
    nodes = c.call("Accessibility.getFullAXTree")["nodes"]
    def val(n, k): return (n.get(k) or {}).get("value")
    live = [n for n in nodes if not n.get("ignored")]
    controls = [n for n in live if val(n, "role") in CONTROLS]
    unnamed = [f"{val(n,'role')}#{n.get('backendDOMNodeId')}" for n in controls if not (val(n, "name") or "").strip()]
    ok(f"{tag}: every control has a name ({len(controls)} controls)", not unnamed, unnamed[:6])
    h1 = [n for n in live if val(n, "role") == "heading" and any((p.get("name") == "level" and p["value"]["value"] == 1) for p in n.get("properties", []))]
    ok(f"{tag}: exactly one level-1 heading", len(h1) == 1, len(h1))
    ok(f"{tag}: one main landmark", sum(1 for n in live if val(n, "role") == "main") == 1)
    imgs = [n for n in live if val(n, "role") == "img" and not (val(n, "name") or "").strip()]
    ok(f"{tag}: no image without a name that is not hidden", not imgs, len(imgs))
    radios = c.value("""[...document.querySelectorAll('#view input[type=radio]')].filter(r=>!r.closest('fieldset,[role=radiogroup],[role=group]')).length""")
    ok(f"{tag}: radio buttons sit in a group", radios == 0, radios)
    focus = c.value("document.activeElement && document.activeElement.tagName")
    if focus_check: ok(f"{tag}: focus lands on the heading after navigation", focus in ("H1", "H2"), focus)
try:
    c.call("Runtime.enable"); c.call("Page.enable"); c.call("Accessibility.enable")
    c.call("Emulation.setDeviceMetricsOverride", width=375, height=812, deviceScaleFactor=1, mobile=True)
    c.go(BASE, ready=VIEW)
    ok("page language is set", bool(c.value("document.documentElement.lang")), c.value("document.documentElement.lang"))
    for hashpath in ("#/", "#/privacy", "#/disclaimer", "#/save", "#/w2", "#/nope-xyz"):
        c.value(f"location.hash='{hashpath}'"); settle(); audit(hashpath)
    # walk the interview and audit each question screen
    c.value("location.hash='#/interview/status'"); settle()
    seen = 0
    while seen < 80:
        qid = (c.value("location.hash") or "").split("/")[-1].split("?")[0]
        if qid in ("review", "result", ""):
            break
        seen += 1
        audit("q-" + qid)
        if qid == "usDays":
            c.value("document.getElementById('cal-from').value='2026-03-02';document.getElementById('cal-to').value='2026-03-12';[...document.querySelectorAll('button')].find(b=>b.textContent=='Add these days').click()"); settle()
            audit("q-usDays-filled", False)
        elif qid == "accounts":
            c.value("[...document.querySelectorAll('button')].find(b=>b.textContent=='Add another account').click()"); settle()
            c.value("""(()=>{const s=(id,v)=>{const i=document.getElementById(id);i.value=v;i.dispatchEvent(new Event('input',{bubbles:true}))};s('acct0n','Example Bank');s('acct0m','18000')})()""")
            audit("q-accounts-with-account", False)
        elif qid == "stateNote":
            pass
        elif qid in ANSWERS:
            v = ANSWERS[qid]
            if v in ("yes", "no") or qid in CHOICE:
                c.value(f"document.querySelector('input[name=answer][value=\"{v}\"]').click()")
            else:
                c.value(f"""(()=>{{const i=document.getElementById('answer'); i.value={json.dumps(v)}; i.dispatchEvent(new Event('input',{{bubbles:true}}))}})()""")
        else:
            ok(f"unexpected question {qid}", False); break
        c.value("document.querySelector('form.question').requestSubmit()"); settle()
    ok("walked every question", seen >= 25, seen)
    audit("#/review")
    c.value("location.hash='#/result'"); c.wait_for("(document.getElementById('view').innerText || '').includes('FBAR')", 60); settle(); audit("#/result")
    c.value("[...document.querySelectorAll('a')].find(a=>a.textContent=='Make my forms').click()"); settle()
    for _ in range(80):
        if c.value("!!document.querySelector('a[download]')"): break
        c.sleep(500)
    audit("#/forms")
finally:
    stop_chrome(chrome, prof, own); server.terminate()
bad = 0
for name, good, detail in results:
    print(("PASS " if good else "FAIL ") + name + ("" if good else f"  [{detail}]"))
    bad += not good
print(f"{len(results)} checks; " + ("ALL PASS" if not bad else f"{bad} FAILED"))
sys.exit(1 if bad else 0)
