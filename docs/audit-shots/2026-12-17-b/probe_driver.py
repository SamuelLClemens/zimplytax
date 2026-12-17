"""Probe, 2026-12-17 (read-only on the app): the keyboard run at 375 px with real key input, plus layout shift per page with its source,
a picture of the focused date fields and the place of the "?" in its circle at 200% text. Invented person only. Usage: keyboard_driver.py SITE OUT.json"""
import base64, json, subprocess, sys
from pathlib import Path
REPO = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(REPO / "scripts"))
from cdp import start_chrome, stop_chrome, free_port, wait_http
SITE, OUT = Path(sys.argv[1]), Path(sys.argv[2])
A = {"status": "single", "taxpayerAge65": "no", "taxpayerBlind": "no", "canBeClaimedAsDependent": "no", "qualifyingChildren": "0", "otherDependents": "0",
     "wages": "90000", "federalWithholding": "5000", "socialSecurityTaxWithheld": "5580", "medicareTaxWithheld": "1305", "medicareWages": "90000",
     "qualifiedTipsOrOvertime": "no", "taxableInterest": "0", "estimatedTaxPayments": "0", "taxHomeForeign": "yes", "citizenship": "citizen", "test": "bfr",
     "qualifyingDays": "365", "travelDaysLost": "0", "totalWorkdays": "250", "usWorkdays": "0", "claimHousing": "no", "israeliTax": "9000",
     "ftcCarryover": "0", "foreignTrust": "no", "lastState": "other"}
KEYS = {"Tab": ("Tab", 9, None), "Enter": ("Enter", 13, "\r"), "Space": ("Space", 32, " "), "Down": ("ArrowDown", 40, None)}
port = free_port(); BASE = f"http://127.0.0.1:{port}/"
server = subprocess.Popen([sys.executable, "-I", str(REPO / "scripts" / "headers_server.py"), str(port), str(SITE)], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
wait_http(BASE)
chrome, prof, own, c = start_chrome(extra=["--no-pings"])
R = {"pages": [], "presses": 0, "noRing": [], "finished": False}
ACTIVE = """(()=>{const e=document.activeElement; if(!e||e===document.body) return {tag:'BODY'}; const s=getComputedStyle(e); const l=e.closest('label'); const ls=l?getComputedStyle(l):null;
  const ring=x=>x&&((x.outlineStyle!=='none'&&parseFloat(x.outlineWidth)>0)||x.boxShadow!=='none'); const r=e.getBoundingClientRect();
  return {tag:e.tagName,type:e.type||'',id:e.id,name:e.name||'',value:e.value||'',checked:!!e.checked,text:(e.innerText||'').trim().slice(0,40),href:e.getAttribute('href')||'',down:e.hasAttribute('download'),
    next:e.type==='submit'&&!!e.closest('form.question'),ring:!!(ring(s)||ring(ls)),onScreen:r.bottom>0&&r.top<innerHeight}})()"""
OBS = """(()=>{window.__s=[]; new PerformanceObserver(l=>{for(const e of l.getEntries()) window.__s.push([location.hash,+e.value.toFixed(4),e.hadRecentInput,(e.sources||[]).slice(0,3).map(x=>(x.node&&(x.node.className||x.node.tagName)||'?')+' '+Math.round(x.previousRect.top)+'->'+Math.round(x.currentRect.top))])}).observe({type:'layout-shift',buffered:true}); return 1})()"""
def shot(name):
    (OUT.parent / name).write_bytes(base64.b64decode(c.call("Page.captureScreenshot", format="png")["data"]))
def press(k):
    key, code, text = KEYS[k]; p = dict(key=" " if k == "Space" else key, code=key, windowsVirtualKeyCode=code)
    c.call("Input.dispatchKeyEvent", type="keyDown" if text else "rawKeyDown", **p, **({"text": text} if text else {}))
    c.call("Input.dispatchKeyEvent", type="keyUp", **p); R["presses"] += 1
def settle():
    c.wait_for("!!document.querySelector('#view h1, #view h2') && document.getElementById('view').dataset.route === location.hash", 60); c.sleep(350)
def tab():
    press("Tab"); a = c.value(ACTIVE)
    if a["tag"] != "BODY" and not (a["ring"] and a["onScreen"]): R["noRing"].append([c.value("location.hash"), a["tag"], a["id"], a["text"], a["ring"], a["onScreen"]])
    return a
def follow(test, name, limit=90):
    for n in range(limit):
        a = tab()
        if test(a): press("Enter"); R["pages"].append([name, n + 1]); return
    raise RuntimeError("not reached by Tab: " + name)
try:
    c.call("Runtime.enable"); c.call("Page.enable")
    c.call("Emulation.setDeviceMetricsOverride", width=375, height=812, deviceScaleFactor=2, mobile=True)
    c.go(BASE, ready="!!document.querySelector('#view h1, #view h2')"); c.sleep(800)
    c.value(OBS)
    follow(lambda a: "#/interview" in a["href"], "start"); settle()
    for _ in range(60):
        qid = c.value("location.hash").split("/")[-1].split("?")[0]
        if qid == "interview": qid = "status"
        if qid in ("review", "result"): break
        done, n, h0 = set(), 0, c.value("location.hash")
        while n < 120:
            n += 1; a = tab(); shot("probe-" + a["id"] + ".png") if a["id"] in ("cal-from", "cal-to") and not (OUT.parent / ("probe-" + a["id"] + ".png")).exists() else None; R.setdefault("date", c.value("(()=>{const e=document.getElementById('cal-from'),s=getComputedStyle(e);return [e.matches(':focus'),e.matches(':focus-visible'),e.matches(':focus-within'),s.outline,s.borderColor]})()")) if a["id"] == "cal-from" else None; key = a["name"] or a["id"]; mem = key[7:] if key.startswith("answer-") else (qid if key == "answer" else "")
            if a["type"] == "radio" and mem in A and mem not in done:
                for _ in range(12):
                    v = c.value(ACTIVE)
                    if v["value"] == A[mem]:
                        if not v["checked"]: press("Space")
                        break
                    press("Down")
                done.add(mem)
            elif a["tag"] == "INPUT" and mem in A and mem not in done:
                if a["value"].replace(",", "") != A[mem]:
                    c.value("document.activeElement.select()"); c.call("Input.insertText", text=A[mem])
                done.add(mem)
            elif a["next"]: press("Enter"); break
        c.sleep(300); settle(); R["pages"].append([qid, n])
        if c.value("location.hash") == h0: raise RuntimeError("stuck on " + qid + ": " + c.value("document.getElementById('view').innerText.slice(0,500)"))
    follow(lambda a: a["href"].startswith("#/result"), "review to result"); settle(); c.sleep(1500)
    follow(lambda a: a["href"].startswith("#/forms"), "result to forms"); settle(); c.wait_for("!!document.querySelector('a[download]')", 90)
    for n in range(90):
        if tab()["down"]: R["finished"] = True; R["pages"].append(["download link", n + 1]); break
    c.sleep(3000); R["shifts"] = c.value("window.__s")
    c.value("document.documentElement.style.setProperty('font-size','200%'); location.hash='#/interview/taxHomeForeign'"); c.sleep(1200)
    R["mark200"] = c.value("(()=>{const e=document.querySelector('.explain-mark'),r=document.createRange();r.selectNodeContents(e);const a=e.getBoundingClientRect(),b=r.getBoundingClientRect();return {circle:[a.top,a.bottom],text:[b.top,b.bottom]}})()"); shot("probe-mark200.png")
except Exception as e:
    R["error"] = str(e)[:700]
finally:
    OUT.write_text(json.dumps(R, indent=1, ensure_ascii=False)); stop_chrome(chrome, prof, own); server.terminate()
print("finished", R["finished"], "pages", len(R["pages"]), "presses", R["presses"], "noRing", len(R["noRing"]), R.get("error", ""))
