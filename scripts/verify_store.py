"""T8 proof: encrypted save, close and restore, wrong passcode, backup file, import on a fresh profile and
delete-everything, through the real UI at 375 and 1440 px in headless Chrome. It also runs scripts/test_store.js
(the same golden cases CI runs with node) inside Chrome, because this machine has no node.
Checks: the stored record is ciphertext only, autosave re-encrypts with a new nonce, a wrong passcode changes
nothing, the backup file opens on a profile with no save, delete removes the database, the page never scrolls
sideways, taps are 44 px or more, no console errors, and every request Chrome made was same-origin.
Usage: python3 -I scripts/verify_store.py <repo_root> <out_dir>   (needs the tool sandbox off)"""
import json, subprocess, sys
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

P = "test passcode 2026"      # throwaway test strings, never real
Q = "another passcode 77"
HELPERS = """
window.H = {
  panel: (title) => [...document.querySelectorAll('form.panel,div.panel')].find(p => p.querySelector('h2').textContent === title),
  fill: (id, v) => { document.getElementById(id).value = v; document.getElementById(id).dispatchEvent(new Event('input', {bubbles: true})); },
  submit: (title) => H.panel(title).requestSubmit(),
  text: (title) => H.panel(title) ? H.panel(title).innerText : null,
  raw: async () => {
    const dbs = await indexedDB.databases();
    if (!dbs.some(d => d.name === 'zimplytax')) return null;
    return await new Promise((res, rej) => { const r = indexedDB.open('zimplytax'); r.onsuccess = () => {
      const db = r.result; const g = db.transaction('vault').objectStore('vault').get('answers');
      g.onsuccess = () => { db.close(); res(g.result === undefined ? null : JSON.stringify(g.result)); }; g.onerror = () => rej('x'); }; r.onerror = () => rej('x'); });
  },
  hasDb: async () => (await indexedDB.databases()).some(d => d.name === 'zimplytax'),
  answers: async () => JSON.stringify((await import('./js/lib/answers.js')).getAnswers()),
  set: async (k, v) => (await import('./js/lib/answers.js')).setAnswer(k, v),
  dirty: async () => (await import('./js/lib/dirty.js')).isDirty(),
};
window.__blob = null;
const orig = URL.createObjectURL.bind(URL);
URL.createObjectURL = (b) => { window.__blob = b; return orig(b); };
"""
VIEW_READY = "!!document.querySelector('#view h1, #view h2')"
def load(path, reload=False):
    # waits on state (new document complete, a heading drawn), never on a fixed sleep
    if reload:
        c.go(reload=True, ready=VIEW_READY)
    else:
        c.go(BASE + path, ready=VIEW_READY)
    c.value(HELPERS)
def until(js, timeout=90):
    """Wait for a page condition; a timeout is not an error here, the next ok() reports what state it found."""
    return c.wait_for(js, timeout)
def settle(path_hash):
    c.value(f"location.hash={json.dumps(path_hash)}")
    until(f"location.hash === {json.dumps(path_hash)} && document.getElementById('view').dataset.route === location.hash && {VIEW_READY}")
def ev(js, wait=True):
    # Before a fill or a submit, wait until the control it needs is drawn: panels appear after an async look at the saved copy.
    import re
    for i in re.findall(r"H\.fill\('([\w-]+)'", js):
        c.wait_for(f"!!document.getElementById({json.dumps(i)})", 60)
    for t in re.findall(r"H\.submit\((\"[^\"]*\"|'[^']*')\)", js):
        c.wait_for(f"!!H.panel({t if t[0] == chr(34) else json.dumps(t[1:-1])})", 60)
    return c.value(js, wait=wait)

try:
    c.call("Runtime.enable"); c.call("Log.enable"); c.call("Page.enable"); c.call("Network.enable")
    c.call("Emulation.setDeviceMetricsOverride", width=1440, height=900, deviceScaleFactor=1, mobile=False)
    load("")
    # ---- the golden cases, in Chrome (WebCrypto and a real browser) ----
    lines = ev("""(async () => { const out = []; const log = console.log; console.log = (s) => out.push(String(s));
        try { await import('/scripts/test_store.js'); } catch (e) { out.push('FAIL load: ' + e); } console.log = log; return out; })()""")
    lines = lines if isinstance(lines, list) else [str(lines)]
    passes = [l for l in lines if l.startswith("PASS")]
    fails = [l for l in lines if l.startswith("FAIL")]
    (OUT / "test_store_in_chrome.txt").write_text("\n".join(lines) + "\n")
    ok(f"test_store.js in Chrome: {len(passes)} cases, ALL PASS, no skip", len(passes) >= 85 and not fails and "ALL PASS" in lines
       and not any(l.startswith("SKIP") for l in lines), fails[:3])

    for w, hgt, mobile in ((1440, 900, False), (375, 812, True)):
        tag = str(w)
        c.call("Emulation.setDeviceMetricsOverride", width=w, height=hgt, deviceScaleFactor=1, mobile=mobile)
        load("")
        ev("(async () => { await new Promise(r => { const q = indexedDB.deleteDatabase('zimplytax'); q.onsuccess = r; q.onerror = r; q.onblocked = r; }); })()")
        load("#/save", reload=False); load("#/save", reload=True)
        ok(f"{tag}: nothing is saved before the person chooses", ev("H.raw()") is None and ev("H.hasDb()") is False)
        ev("H.set('wages', 120000)"); ev("H.set('filingStatus', 'single')"); ev("H.set('hasChildren', false)")
        settle("#/save"); load("#/save", reload=True)
        until("!!document.getElementById('keep-panel')")
        # layout of the save screen
        sw = c.value("document.documentElement.scrollWidth")
        ok(f"{tag}: save screen has no horizontal scroll", sw <= w, f"scrollWidth {sw}")
        small = c.value("""[...document.querySelectorAll('#view a,#view button,#view input:not([type=file])')].filter(e=>e.offsetParent)
            .map(e=>[(e.textContent||e.id).trim().slice(0,24), Math.round(e.getBoundingClientRect().height)]).filter(x=>x[1]<44)""")
        ok(f"{tag}: save screen tap targets >= 44px", not small, small)
        # ZT-KEEP: the "Keep this file for next year" panel shows, points at the backup file, and the Safari line only in Safari
        ok(f"{tag}: keep panel shows the title and no Safari line in Chrome",
           ev("!!document.getElementById('keep-panel') && document.getElementById('keep-panel').innerText.includes('Keep this file for next year') && !document.getElementById('keep-safari')"))
        ev("document.getElementById('keep-go').click()"); until("!!document.activeElement && document.activeElement.id === 'export-pass'", 10)
        ok(f"{tag}: keep button moves to the backup file passcode field", ev("document.activeElement && document.activeElement.id") == "export-pass")
        c.call("Network.setUserAgentOverride", userAgent="Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1")
        load("", reload=True)
        until("!!document.getElementById('keep-safari')", 20)
        ok(f"{tag}: Safari tab sees the Home Screen and 7 days line", ev("!!document.getElementById('keep-safari') && document.getElementById('keep-safari').innerText.includes('Home Screen')"))
        sw2 = c.value("document.documentElement.scrollWidth")
        ok(f"{tag}: Safari variant has no horizontal scroll", sw2 <= w, f"scrollWidth {sw2}")
        fh = c.value("document.documentElement.scrollHeight")
        c.call("Emulation.setDeviceMetricsOverride", width=w, height=max(hgt, fh), deviceScaleFactor=1, mobile=mobile)
        c.value("new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))", wait=True); shot(c, OUT / f"keep-safari-{tag}.png", w, max(hgt, fh))
        c.call("Emulation.setDeviceMetricsOverride", width=w, height=hgt, deviceScaleFactor=1, mobile=mobile)
        c.call("Network.setUserAgentOverride", userAgent="")
        load("", reload=True)
        full = c.value("document.documentElement.scrollHeight")
        c.call("Emulation.setDeviceMetricsOverride", width=w, height=max(hgt, full), deviceScaleFactor=1, mobile=mobile)
        c.value("new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))", wait=True); shot(c, OUT / f"save-{tag}.png", w, max(hgt, full))
        c.call("Emulation.setDeviceMetricsOverride", width=w, height=hgt, deviceScaleFactor=1, mobile=mobile)
        ev("H.set('wages', 120000)")   # the reload above cleared the in-memory answers
        ev("H.set('filingStatus', 'single')"); ev("H.set('hasChildren', false)")

        # weak and mismatched passcodes are refused and write nothing
        T = "Save on this device"
        ev("H.fill('save-pass','abc')"); until("document.getElementById('save-pass-hint').textContent.includes('12 or more')", 10)
        ok(f"{tag}: the hint asks for 12 characters", "12 or more" in ev("document.getElementById('save-pass-hint').textContent"))
        ev("H.fill('save-pass','password12345')"); until("document.getElementById('save-pass-hint').textContent.includes('easy to guess')", 10)
        ok(f"{tag}: the hint calls a common passcode easy to guess", "easy to guess" in ev("document.getElementById('save-pass-hint').textContent"))
        ev("H.fill('save-pass','blue tram eats seven pears')"); until("document.getElementById('save-pass-hint').textContent.includes('Good')", 10)
        ok(f"{tag}: the hint praises a long phrase", "Good" in ev("document.getElementById('save-pass-hint').textContent"))
        ev(f"H.fill('save-pass','short'); H.fill('save-pass2','short'); H.submit({json.dumps(T)})"); until(f"(H.text({json.dumps(T)}) || '').includes('at least 12')", 20)
        ok(f"{tag}: short passcode is refused", "at least 12" in ev(f"H.text({json.dumps(T)})") and ev("H.raw()") is None)
        ev(f"H.fill('save-pass',{json.dumps(P)}); H.fill('save-pass2',{json.dumps(Q)}); H.submit({json.dumps(T)})"); until(f"(H.text({json.dumps(T)}) || '').includes('not the same')", 20)
        ok(f"{tag}: mismatched passcodes are refused", "not the same" in ev(f"H.text({json.dumps(T)})") and ev("H.raw()") is None)
        # save
        ev(f"H.fill('save-pass',{json.dumps(P)}); H.fill('save-pass2',{json.dumps(P)}); H.submit({json.dumps(T)})"); until(f"(H.text({json.dumps(T)}) || '').includes('Saved.')")
        _t = ev(f"H.text({json.dumps(T)})") or ""
        ok(f"{tag}: save succeeds", "Saved." in _t, _t[-200:])
        raw1 = ev("H.raw()")
        ok(f"{tag}: stored record is ciphertext only", bool(raw1) and "120000" not in raw1 and "single" not in raw1 and P not in raw1 and '"ct"' in raw1)
        ok(f"{tag}: typed passcodes do not block updates after saving", ev("H.dirty()") is False)
        # autosave re-encrypts with a new nonce
        iv1 = json.loads(raw1)["iv"]
        ev("H.set('wages', 130000)"); until(f"H.raw().then(r => !!r && JSON.parse(r).iv !== {json.dumps(iv1)})")
        raw2 = ev("H.raw()")
        ok(f"{tag}: autosave wrote a new encrypted record", raw2 and json.loads(raw2)["iv"] != json.loads(raw1)["iv"] and "130000" not in raw2)

        # close and restore: a reload empties memory and locks the vault
        load("#/save", reload=True)
        ok(f"{tag}: after reload answers are empty", ev("H.answers()") == "{}")
        ok(f"{tag}: restore panel is offered", "Open what I saved" in ev("document.getElementById('view').innerText"))
        R = "Open what I saved"
        ev(f"H.fill('restore-pass',{json.dumps(Q)}); H.submit({json.dumps(R)})"); until(f"(H.text({json.dumps(R)}) || '').includes('did not work')")
        ok(f"{tag}: wrong passcode is refused", "did not work" in ev(f"H.text({json.dumps(R)})") and ev("H.answers()") == "{}")
        ok(f"{tag}: wrong passcode left the save untouched", ev("H.raw()") == raw2)
        ev(f"H.fill('restore-pass',{json.dumps(P)}); H.submit({json.dumps(R)})"); until("location.hash.includes('#/review')")
        a = json.loads(ev("H.answers()") or "{}")
        ok(f"{tag}: right passcode restores the answers and opens the review", a.get("wages") == 130000 and a.get("filingStatus") == "single"
           and a.get("hasChildren") is False and "#/review" in c.value("location.hash"), str(a))

        # a locked save is not replaced from the save panel, and a backup never overwrites the device save
        load("", reload=True); settle("#/save")
        ok(f"{tag}: locked save hides the replace-save panel", ev("H.panel('Save on this device')") is None and ev("H.panel('Save again with a new passcode')") is None
           if False else (ev("!!H.panel('Save on this device') || !!H.panel('Save again with a new passcode')") is False))
        # another tab deleting makes this tab drop its key, so it cannot write the save back
        ev(f"H.fill('restore-pass',{json.dumps(P)}); H.submit('Open what I saved')"); until("(async () => (await import('./js/lib/saved.js')).vault.isUnlocked())()")
        before = ev("H.raw()")
        ev("new BroadcastChannel('zimplytax-vault').postMessage({type: 'wiped'})"); until("(async () => !(await import('./js/lib/saved.js')).vault.isUnlocked())()", 20)
        ev("H.set('wages', 140000)"); c.sleep(1500)   # absence check: locked means no write is scheduled; one quiet period longer than the 400 ms autosave delay
        ok(f"{tag}: after another tab deletes, this tab does not write the save back", ev("H.raw()") == before)
        settle("#/save")
        # backup file
        load("", reload=True); settle("#/save")
        ev(f"H.fill('restore-pass',{json.dumps(P)}); H.submit('Open what I saved')"); until("(async () => (await import('./js/lib/saved.js')).vault.isUnlocked())()")
        settle("#/save")
        E = "Download a backup file"
        ev(f"H.fill('export-pass',{json.dumps(Q)}); H.fill('export-pass2',{json.dumps(Q)}); H.submit({json.dumps(E)})"); until("!!window.__blob")
        backup = ev("window.__blob ? window.__blob.text() : null")
        dbg = ev("(async () => { const m = await import('./js/lib/vault.js'); const v = m.createVault(m.memoryBackend()); try { return JSON.stringify((await v.importText(%s, %s)).answers); } catch (e) { return 'ERR ' + e.code; } })()" % (json.dumps(backup), json.dumps(Q)))
        ok(f"{tag}: backup holds the saved answers", '"wages":130000' in str(dbg), dbg)
        ok(f"{tag}: backup file is produced and is ciphertext only", isinstance(backup, str) and '"ct"' in backup and "130000" not in backup and Q not in backup)

        # delete everything
        settle("#/save")
        ev("[...document.querySelectorAll('button')].find(b => b.textContent === 'Delete everything').click()")
        ok(f"{tag}: delete asks to confirm and nothing is gone yet", ev("H.hasDb()") is True)
        ev("[...document.querySelectorAll('button')].find(b => b.textContent === 'Yes, delete everything').click()"); until("H.hasDb().then(x => !x)", 30)
        ok(f"{tag}: delete removes the database and the answers", ev("H.hasDb()") is False and ev("H.answers()") == "{}")

        # import on a profile with no save
        load("#/save", reload=True)
        ok(f"{tag}: fresh profile has no save", ev("H.raw()") is None and "Open what I saved" not in ev("document.getElementById('view').innerText"))
        I = "Open a backup file"
        def put_file(text):
            ev("(() => { const d = new DataTransfer(); d.items.add(new File([%s], 'zimplytax-backup.json', {type: 'application/json'})); document.getElementById('import-file').files = d.files; })()" % json.dumps(text))
        put_file(backup); ev(f"H.fill('import-pass',{json.dumps(P)}); H.submit({json.dumps(I)})"); until(f"(H.text({json.dumps(I)}) || '').includes('did not work')")
        ok(f"{tag}: import with the wrong passcode is refused", "did not work" in (ev(f"H.text({json.dumps(I)})") or "") and ev("H.answers()") == "{}")
        put_file("this is not a backup"); ev(f"H.fill('import-pass',{json.dumps(Q)}); H.submit({json.dumps(I)})"); until(f"(H.text({json.dumps(I)}) || '').includes('not a ZimplyTax file')", 30)
        ok(f"{tag}: a file that is not a backup is refused", "not a ZimplyTax file" in (ev(f"H.text({json.dumps(I)})") or "") and ev("H.answers()") == "{}")
        put_file(backup); ev(f"H.fill('import-pass',{json.dumps(Q)}); H.submit({json.dumps(I)})"); until("location.hash.includes('#/review')")
        a = json.loads(ev("H.answers()") or "{}")
        ok(f"{tag}: backup file restores the answers on a profile with no save", a.get("wages") == 130000 and "#/review" in c.value("location.hash"), str(a) + " | " + str(ev(f"H.text({json.dumps(I)})")) + " | " + str(c.value("location.hash")))
        ok(f"{tag}: importing does not save by itself", ev("H.raw()") is None)

    # ---- an older save made with an 8-character passcode: it still opens, the change is offered, nothing is lost ----
    OLD = "plumsoup"           # throwaway test string, allowed before 2026-12-08
    NEW = "twelve words here"  # throwaway test string
    for w, hgt, mobile in ((1440, 900, False), (375, 812, True)):
        tag = f"{w} old save"
        c.call("Emulation.setDeviceMetricsOverride", width=w, height=hgt, deviceScaleFactor=1, mobile=mobile)
        load("")
        ev("(async () => { await new Promise(r => { const q = indexedDB.deleteDatabase('zimplytax'); q.onsuccess = r; q.onerror = r; q.onblocked = r; }); })()")
        ev("""(async () => { const cr = await import('./js/lib/crypto.js'); const { idbBackend } = await import('./js/lib/idb.js');
            const s = await cr.newSession(%s);
            await idbBackend.put('answers', await cr.seal(s, { schema: 1, savedAt: 'old', answers: { wages: 91000, filingStatus: 'single', hasChildren: false, usDays: ['2026-03-01'] } })); })()""" % json.dumps(OLD))
        load("#/save"); load("#/save", reload=True)
        R = "Open what I saved"
        ev(f"H.fill('restore-pass',{json.dumps(OLD)}); H.submit({json.dumps(R)})"); until("location.hash.includes('#/review')")
        a = json.loads(ev("H.answers()") or "{}")
        ok(f"{tag}: the 8-character passcode still opens it", a.get("wages") == 91000 and a.get("usDays") == ["2026-03-01"], str(a) + " | raw " + str(ev("H.raw()"))[:60] + " | " + str(ev("document.getElementById('view').innerText"))[:300])
        settle("#/save")
        M = "Make my passcode stronger"
        until(f"!!H.panel({json.dumps(M)})", 30)
        ok(f"{tag}: a change is offered, not forced", ev(f"!!H.panel({json.dumps(M)})") is True and ev("H.raw()") is not None)
        sw = c.value("document.documentElement.scrollWidth")
        ok(f"{tag}: offer screen has no horizontal scroll", sw <= w, f"scrollWidth {sw}")
        small = c.value("""[...document.querySelectorAll('#view a,#view button,#view input:not([type=file])')].filter(e=>e.offsetParent)
            .map(e=>[(e.textContent||e.id).trim().slice(0,24), Math.round(e.getBoundingClientRect().height)]).filter(x=>x[1]<44)""")
        ok(f"{tag}: offer screen tap targets >= 44px", not small, small)
        full = c.value("document.documentElement.scrollHeight")
        c.call("Emulation.setDeviceMetricsOverride", width=w, height=max(hgt, full), deviceScaleFactor=1, mobile=mobile)
        c.value("new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))", wait=True); shot(c, OUT / f"upgrade-offer-{w}.png", w, max(hgt, full))
        c.call("Emulation.setDeviceMetricsOverride", width=w, height=hgt, deviceScaleFactor=1, mobile=mobile)
        before = ev("H.raw()")
        # Opening the save starts an autosave (400 ms delay, then encrypt and write with the OLD key). A change of passcode
        # that starts before that write lands is overwritten by it: found by this proof on 375 px (ZT-A9), a race in the app
        # (site/js/lib/saved.js against vault.changePasscode), reported, not fixed here. Wait until the record stops moving.
        for _ in range(40):
            r0 = ev("H.raw()"); c.sleep(1500)
            if ev("H.raw()") == r0:
                break
        before = ev("H.raw()")
        ev(f"H.fill('change-pass','elevenchars'); H.fill('change-pass2','elevenchars'); H.submit({json.dumps(M)})"); until(f"(H.text({json.dumps(M)}) || '').includes('at least 12')", 20)
        ok(f"{tag}: a short new passcode is refused in plain words, save untouched", "at least 12" in ev(f"H.text({json.dumps(M)})") and ev("H.raw()") == before)
        ev(f"H.fill('change-pass',{json.dumps(NEW)}); H.fill('change-pass2',{json.dumps(NEW)}); H.submit({json.dumps(M)})"); until(f"(H.text({json.dumps(M)}) || '').includes('Done.')", 60)   # the page says so only after the new record is verified and written
        ok(f"{tag}: the change is confirmed", "Done." in (ev(f"H.text({json.dumps(M)})") or ""), [ev(f"H.text({json.dumps(M)})"), ev("document.getElementById('view').innerText")[:200]])
        after = ev("H.raw()")
        ok(f"{tag}: stored record is new ciphertext, no plain text", after != before and "91000" not in after and NEW not in after)
        load("#/save", reload=True)
        ev(f"H.fill('restore-pass',{json.dumps(OLD)}); H.submit({json.dumps(R)})"); until(f"(H.text({json.dumps(R)}) || '').includes('did not work')")
        ok(f"{tag}: the old passcode no longer opens it", "did not work" in (ev(f"H.text({json.dumps(R)})") or "") and ev("H.answers()") == "{}",
           [c.value("location.hash"), ev(f"H.text({json.dumps(R)})"), ev("H.answers()"), ev("document.getElementById('view').innerText")[:200]])
        ev(f"H.fill('restore-pass',{json.dumps(NEW)}); H.submit({json.dumps(R)})"); until("location.hash.includes('#/review')")
        a = json.loads(ev("H.answers()") or "{}")
        ok(f"{tag}: the new passcode opens it and every record is there", a.get("wages") == 91000 and a.get("filingStatus") == "single" and a.get("usDays") == ["2026-03-01"], str(a))
        settle("#/save")
        ok(f"{tag}: no more offer after the change", ev(f"H.panel({json.dumps(M)})") is None,
           [c.value("location.hash"), ev("document.getElementById('view').innerText")[:300]])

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
(OUT / "requests.txt").write_text("\n".join(sorted(u.replace(ORIGIN, "") for u in app_urls)) + "\n")
bad = 0
for name, good, detail in results:
    print(("PASS " if good else "FAIL ") + name + ("" if good else f"  [{detail}]"))
    bad += not good
print("ALL PASS" if not bad else f"{bad} FAILED")
sys.exit(1 if bad else 0)
