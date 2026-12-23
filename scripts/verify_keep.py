"""ZT-KEEP proof (375 px, English and Hebrew): nobody loses answers without a word.
With real taps (the browser only asks after one): no question before any answer; the browser asks after one answer, and
"stay" keeps it; after a confirmed reload one sentence says the answers were not kept, once; every question page has
"Save and continue later", which keeps what was typed and leads back to the same question; nothing is asked after a
save; "Update now" style reloads and a confirmed language change are not asked twice; a passcode change with an
autosave running leaves only the new passcode working. Fictional answers and throwaway passcodes only.
Usage: python3 -I scripts/verify_keep.py <site_dir> <out_dir>   (needs the tool sandbox off)"""
import json, subprocess, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from cdp import start_chrome, stop_chrome, free_port, wait_http, shot, fill_page

ROOT = Path(__file__).resolve().parent.parent
SITE, OUT = Path(sys.argv[1]).resolve(), Path(sys.argv[2])
OUT.mkdir(parents=True, exist_ok=True)
port = free_port()
BASE = f"http://127.0.0.1:{port}/"
server = subprocess.Popen([sys.executable, "-I", str(ROOT / "scripts" / "headers_server.py"), str(port), str(SITE)],
                          stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
wait_http(BASE)
chrome, prof, own, c = start_chrome(extra=["--disable-background-networking", "--disable-component-update", "--no-pings"])
results = []
def ok(name, cond, detail=""):
    results.append(bool(cond))
    print(("ok   " if cond else "FAIL ") + name + ("" if cond else "  [" + str(detail) + "]"), flush=True)

SHORT, PASS, NEWPASS = "short 26", "throwaway test phrase 2026", "another throwaway phrase 77"
VIEW = "!!document.querySelector('#view h1, #view h2')"
W, H = 375, 812
EN = json.loads((SITE / "data" / "i18n" / "en.json").read_text())
HE = json.loads((SITE / "data" / "i18n" / "he.json").read_text())
# The same invented person as scripts/verify_interview.py.
ANSWERS = {"status": "single", "taxpayerAge65": "no", "taxpayerBlind": "no", "canBeClaimedAsDependent": "no",
    "qualifyingChildren": "0", "otherDependents": "0", "wages": "120,000", "federalWithholding": "5000",
    "socialSecurityTaxWithheld": "7440", "medicareTaxWithheld": "1740", "medicareWages": "120,000", "qualifiedTipsOrOvertime": "no",
    "taxableInterest": "0", "estimatedTaxPayments": "0", "otherIncome": "no", "taxHomeForeign": "yes", "citizenship": "citizen", "test": "bfr",
    "qualifyingDays": "365", "travelDaysLost": "0", "totalWorkdays": "250", "usWorkdays": "0", "claimHousing": "no",
    "israeliTax": "0", "ftcCarryover": "0", "foreignTrust": "no", "lastState": "other"}

def ev(js): return c.value(js, wait=True)
def settle():
    c.wait_for(VIEW + " && document.getElementById('view').dataset.route === location.hash", 30)
    ev("new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))")
def tap(sel):
    """A real tap: the browser counts it as the person using the page, which a script click is not."""
    b = ev("(() => { const e = document.querySelector(%s); if (!e) return null; e.scrollIntoView({ block: 'center' }); const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; })()" % json.dumps(sel))
    if not b:
        raise RuntimeError("nothing to tap: " + sel)
    for kind in ("mousePressed", "mouseReleased"):
        c.call("Input.dispatchMouseEvent", type=kind, x=b[0], y=b[1], button="left", clickCount=1)
def asked(since):
    c.sleep(50)   # lets a late event arrive
    return [e["params"]["type"] for e in c.events[since:] if e.get("method") == "Page.javascriptDialogOpening"]
def try_reload(accept=True):
    """Reloads the way the browser button does. Returns the dialogs shown and whether the page is a new one."""
    c.dialogs["beforeunload"] = accept
    n = len(c.events)
    ev("window.__old = 1; setTimeout(() => location.reload(), 0); 1")
    c.wait_for("typeof window.__old === 'undefined'", 20 if accept else 2)
    if accept:
        c.wait_for("document.readyState === 'complete' && " + VIEW, 60); settle()
    c.dialogs["beforeunload"] = True
    return asked(n), ev("typeof window.__old === 'undefined'")
def answers(): return json.loads(ev("import('./js/lib/answers.js').then(m => JSON.stringify(m.getAnswers()))"))
def note(): return ev("(document.getElementById('lost-note') || {}).textContent || ''")
def typed(eid, v):
    ev("(() => { const i = document.getElementById(%s); i.value = %s; i.dispatchEvent(new Event('input', { bubbles: true })); })()" % (json.dumps(eid), json.dumps(v)))
def wipe():
    ev("new Promise(r => { const q = indexedDB.deleteDatabase('zimplytax'); q.onsuccess = q.onerror = q.onblocked = () => r(1); })")
def fresh(path=""):
    c.go("about:blank"); c.go(BASE + path, ready=VIEW); settle()
def opens(p):
    return ev("(async () => { const v = await import('./js/lib/vault.js'); const d = await import('./js/lib/idb.js'); try { return JSON.stringify((await v.createVault(d.idbBackend).unlock(%s)).answers); } catch (e) { return e.code; } })()" % json.dumps(p))
def layout(tag):
    sw = ev("document.documentElement.scrollWidth")
    ok(f"{tag}: no sideways scroll", sw <= W, sw)
    small = ev("""[...document.querySelectorAll('#view a,#view button')].filter(e => e.offsetParent && !e.closest('.cal-grid'))
        .map(e => [(e.textContent || '').trim().slice(0, 24), Math.round(e.getBoundingClientRect().width), Math.round(e.getBoundingClientRect().height)]).filter(x => x[1] < 44 || x[2] < 44)""")
    ok(f"{tag}: tap targets 44 px or more", not small, small)
def snap(tag):
    full = max(H, ev("document.documentElement.scrollHeight"))
    c.call("Emulation.setDeviceMetricsOverride", width=W, height=full, deviceScaleFactor=1, mobile=True); settle()
    shot(c, OUT / f"{tag}-{W}.png", W, full)
    c.call("Emulation.setDeviceMetricsOverride", width=W, height=H, deviceScaleFactor=1, mobile=True)

try:
    c.call("Runtime.enable"); c.call("Log.enable"); c.call("Page.enable")
    c.call("Emulation.setDeviceMetricsOverride", width=W, height=H, deviceScaleFactor=1, mobile=True)

    # 1. Nothing to lose, nothing asked.
    fresh("#/interview"); tap("h1")
    d, new = try_reload()
    ok("no answer yet: a reload asks nothing and says nothing", d == [] and new and not note(), (d, new, note()))

    # 2. One answer: the browser asks; staying keeps it; leaving is followed by one sentence, once.
    tap("input[name=answer][value=single]"); tap("form.question button[type=submit]"); settle()
    ok("one answer is in memory", answers().get("status") == "single", answers())
    d, new = try_reload(accept=False)
    ok("after 1 answer the browser asks before a reload, and staying keeps the answer", d == ["beforeunload"] and not new and answers().get("status") == "single", (d, new))
    d, new = try_reload()
    ok("leaving anyway reloads", d == ["beforeunload"] and new, (d, new))
    ok("after the reload one sentence says the answers were not kept, and why", note() == EN["page.lost"], note())
    ok("the sentence is also read out", ev("document.getElementById('announce').textContent") == EN["page.lost"])
    layout("after the reload"); snap("lost-note")
    d, new = try_reload()
    ok("a second reload with nothing to lose: no question, no sentence", d == [] and new and not note(), (d, note()))
    ok("nothing was stored to do this", ev("sessionStorage.length + localStorage.length") == 0 and ev("indexedDB.databases().then(d => d.length)") == 0)

    fresh("#/save"); tap("h1"); typed("save-pass", PASS)
    d, new = try_reload()
    ok("a typed passcode and no answers: the browser asks, but nothing claims that answers were lost", d == ["beforeunload"] and new and not note(), (d, new, note()))

    # 3. The link is on every question page, keeps what was typed, and leads back to the same question.
    c.go(BASE + "#/interview/status", ready=VIEW); settle()
    pages, missing, wrong = [], [], []
    for _ in range(40):
        where = ev("location.hash")
        if where == "#/review":
            break
        qid = where.split("/")[-1].split("?")[0]
        if qid == "interview": qid = "status"
        pages.append(qid)
        if ev("(document.getElementById('save-later') || {}).textContent") != EN["interview.saveLater"]:
            missing.append(qid)
        else:
            ev("document.getElementById('save-later').click()"); settle()
            at_save = ev("location.hash.split('?')[0]")
            ev("(document.getElementById('back-question') || document.body).click()"); settle()
            if at_save != "#/save" or ev("location.hash") != "#/interview/" + qid:
                wrong.append((qid, at_save, ev("location.hash")))
        if qid in ANSWERS:
            if ev("!!document.querySelector('input[type=radio][name=answer]')"):
                ev("document.querySelector('input[name=answer][value=\"%s\"]').click()" % ANSWERS[qid])
            elif ev("!!document.getElementById('answer')"):
                typed("answer", ANSWERS[qid])
        fill_page(c, ANSWERS)
        if qid == "wages":
            layout("W-2 page"); snap("save-link")
        ev("document.querySelector('form.question').requestSubmit()"); settle()
    ok(f"the whole interview was walked ({len(pages)} pages)", len(pages) >= 14 and ev("location.hash") == "#/review", pages)
    ok("every question page has the save link", not missing, missing)
    ok("the save screen leads back to the same question", not wrong, wrong)

    ev("location.hash = '#/interview/wages'"); settle()
    typed("answer", "98,765")
    tap("#save-later"); settle()
    ok("a number typed but not sent is kept by the save link", answers().get("wages") == 98765, answers().get("wages"))
    layout("save screen with the way back"); snap("save-back")
    tap("#back-question"); settle()
    ok("the number is still in its field", (ev("document.getElementById('answer').value") or "").replace(",", "") == "98765")
    typed("answer", "not a number")
    tap("#save-later"); settle()
    ok("text that is not a number: stays on the page and says what is wrong", ev("location.hash") == "#/interview/wages" and bool(ev("document.getElementById('answer-error').textContent")))
    typed("answer", "98,765")
    ev("location.hash = '#/interview/wages?edit=1'"); settle(); tap("#save-later"); settle(); tap("#back-question"); settle()
    ok("a change from the review page comes back as a change", ev("location.hash") == "#/interview/wages?edit=1", ev("location.hash"))
    for bad in ("nope", "constructor", "//example.com", "%3Cimg%3E"):
        ev("location.hash = '#/save?back=%s'" % bad); settle()
        ok(f"unknown way back is ignored: {bad}", ev("!document.getElementById('back-question') && !!document.getElementById('save-pass')") is True)

    # 4. After a save: no question, no sentence. A change made later asks only until the autosave has stored it.
    ev("location.hash = '#/save?back=wages'"); settle()
    typed("save-pass", PASS); typed("save-pass2", PASS)
    ev("document.getElementById('save-pass').form.requestSubmit()")
    c.wait_for("[...document.querySelectorAll('.panel .note')].some(n => !n.hidden && n.textContent === %s)" % json.dumps(EN["save.savedOk"]), 60)
    ok("saved on the device", json.loads(opens(PASS)).get("wages") == 98765)
    tap("#back-question"); settle(); typed("answer", "55,000")
    tap("form.question button[type=submit]"); settle()
    c.wait_for("import('./js/lib/saved.js').then(m => !m.hasUnsaved())", 60)
    ok("the autosave stored the change", json.loads(opens(PASS)).get("wages") == 55000, opens(PASS)[:80])
    tap("h1")
    d, new = try_reload()
    ok("after a save the browser asks nothing, and no sentence is shown", d == [] and new and not note(), (d, note()))

    # 5. A lock right after a change stores the change first.
    ev("location.hash = '#/save'"); settle()
    typed("restore-pass", PASS); ev("document.getElementById('restore-pass').form.requestSubmit()")
    c.wait_for("location.hash === '#/review'", 60); settle()
    ev("location.hash = '#/save'"); settle()
    ev("import('./js/lib/answers.js').then(m => { m.setAnswer('wages', 44000); document.getElementById('lock-btn').click(); })")
    c.wait_for("!document.getElementById('lock-btn')", 60)
    ok("lock right after a change keeps the change", json.loads(opens(PASS)).get("wages") == 44000, opens(PASS)[:80])

    # 6. A passcode change with an autosave running: only the new passcode works, with the newest answers.
    fresh(); wipe()
    ev("""(async () => { const cr = await import('./js/lib/crypto.js'); const { idbBackend } = await import('./js/lib/idb.js');
        await idbBackend.put('answers', await cr.seal(await cr.newSession(%s), { schema: 1, savedAt: '2026-12-10T09:30:00.000Z', answers: { status: 'single', wages: 1000 } })); })()""" % json.dumps(SHORT))
    fresh("#/save")
    typed("restore-pass", SHORT); ev("document.getElementById('restore-pass').form.requestSubmit()")
    c.wait_for("location.hash === '#/review'", 60); settle()
    ev("location.hash = '#/save'"); settle()
    typed("change-pass", NEWPASS); typed("change-pass2", NEWPASS)
    ev("""(async () => { const a = await import('./js/lib/answers.js'); const s = await import('./js/lib/saved.js');
        document.getElementById('change-pass').form.requestSubmit(); a.setAnswer('wages', 2000); await s.saveNow(); })()""")
    c.wait_for("import('./js/lib/saved.js').then(m => !m.vault.needsStrongerPasscode() && !m.hasUnsaved())", 60)
    ok("after a passcode change with an autosave running the old passcode fails", opens(SHORT) == "bad", opens(SHORT)[:60])
    ok("and the new passcode opens the newest answers", json.loads(opens(NEWPASS) if opens(NEWPASS).startswith("{") else "{}").get("wages") == 2000, opens(NEWPASS)[:60])
    wipe()

    # 7. No double question where the app has already asked.
    fresh("#/interview"); tap("input[name=answer][value=single]"); tap("form.question button[type=submit]"); settle()
    c.dialogs["confirm"] = False; n = len(c.events)
    tap("#lang-link"); c.sleep(500)
    ok("language link, answer no: one question, still here", asked(n) == ["confirm"] and answers().get("status") == "single", asked(n))
    c.dialogs["confirm"] = True; n = len(c.events)
    tap("#lang-link")
    c.wait_for("document.documentElement.lang === 'he' && " + VIEW, 60); settle()
    ok("language link, answer yes: one question only, and no sentence about a choice just made", asked(n) == ["confirm"] and not note(), (asked(n), note()))
    ev("location.hash = '#/interview/status'"); settle()
    tap("input[name=answer][value=single]"); tap("form.question button[type=submit]"); settle()
    ok("Hebrew: the save link is there", ev("document.getElementById('save-later').textContent") == HE["interview.saveLater"])
    layout("Hebrew question"); snap("save-link-he")
    d, new = try_reload()
    ok("Hebrew: the browser asks, and the sentence follows", d == ["beforeunload"] and note() == HE["page.lost"], (d, note()))
    snap("lost-note-he")
    ev("location.hash = '#/interview/status'"); settle()
    tap("input[name=answer][value=single]"); tap("form.question button[type=submit]"); settle()
    n = len(c.events)
    ev("window.__old = 1; import('./js/lib/leave.js').then(m => { m.leaveOnPurpose(); location.reload(); }); 1")
    gone = c.wait_for("typeof window.__old === 'undefined' && document.readyState === 'complete'", 30)
    ok("a reload the person accepted in the update bar is not asked again", gone and asked(n) == [], asked(n))

    errors = [e for e in c.events if e.get("method") == "Runtime.exceptionThrown"
              or (e.get("method") == "Log.entryAdded" and e["params"]["entry"]["level"] == "error")]
    ok("no console errors", not errors, str(errors)[:400])
finally:
    stop_chrome(chrome, prof, own)
    server.terminate()
bad = results.count(False)
print("ALL PASS" if not bad else f"{bad} FAILED")
sys.exit(1 if bad else 0)
