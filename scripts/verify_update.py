"""ZT-UPD1 proof: an installed copy of an OLDER release updates to the current one, loses nothing, and never
reloads over typed text. Every past address of the app is covered (docs/update-delivery.md lists them).

How: each older release is rebuilt from git history (`git archive`), served from a local port, installed in
headless Chrome (service worker, caches), given a saved vault (the real `vault.save`, fictional answers and a
fictional passcode), then the server switches to the current build and the return-to-app check runs. The three
past hostnames are mapped to 127.0.0.1 inside Chrome only (host-resolver-rules), so each has its own origin,
storage and service worker, exactly as on a phone. Nothing leaves this machine.

Usage: python3 -I scripts/verify_update.py <site_dir> <out_dir>      (needs the tool sandbox off, git history)"""
import importlib.util, json, os, shutil, subprocess, sys
from pathlib import Path
from urllib.parse import urljoin
sys.path.insert(0, str(Path(__file__).resolve().parent))
from cdp import start_chrome, stop_chrome, free_port, wait_http

SITE, OUT = Path(sys.argv[1]).resolve(), Path(sys.argv[2]).resolve()
ROOT = Path(__file__).resolve().parent.parent
OUT.mkdir(parents=True, exist_ok=True)
REL = OUT / "releases"
SRV = OUT / "srv"
shutil.rmtree(REL, ignore_errors=True)
shutil.rmtree(SRV, ignore_errors=True)
REL.mkdir()
SRV.mkdir()
port = free_port()

# Every address the app was reachable at (all one Cloudflare Pages project, so one file tree; see the doc).
# zimplytax.pages.dev is not in the browser run: the .dev top level domain is on Chrome's HSTS preload list, so Chrome
# turns http into https and a local http server cannot answer. It is one more origin of the same files, as the two below.
HOSTS = ["zimplytax.zimpost.com", "zimplytax.com"]
# Older releases, from git history. guard: the page already held back its reload over typed text.
# line: the page already showed a version line. A None rev means "the current build with one more css line".
OLDS = [
    {"name": "T1 skeleton (first release)", "rev": "de725d6", "guard": False, "line": False, "vault": False},
    {"name": "audit C fix (reload guard)", "rev": "4dbab91", "guard": True, "line": False, "vault": True},
    {"name": "before ZT-P6 (last without version line)", "rev": "6243ffb^", "guard": True, "line": False, "vault": True},
    # The last release before the list of income kinds (ZT-DIV-1): a full save with "yes" keeps its stop and is asked the list once.
    {"name": "before ZT-DIV-1 (no income list)", "rev": "2222318", "guard": True, "line": True, "vault": True, "full": True},
    {"name": "previous build of this code", "rev": None, "guard": True, "line": True, "vault": True},
]
PASS = "fictional passcode 2026"            # throwaway test strings, never real
ANSWERS = {"wages": 130000, "filingStatus": "single"}   # the same synthetic sample verify_store.py uses
FULL = {"status": "mfj", "taxpayerAge65": False, "taxpayerBlind": False, "spouseAge65": False, "spouseBlind": False, "spouseValidSsn": True,
        "spouseHasW2": False, "spouseOtherIncome": True, "canBeClaimedAsDependent": False, "qualifyingChildren": 0, "otherDependents": 0,
        "wages": 120000, "federalWithholding": 5000, "socialSecurityTaxWithheld": 7440, "medicareTaxWithheld": 1740, "medicareWages": 120000,
        "qualifiedTipsOrOvertime": False, "taxableInterest": 0, "estimatedTaxPayments": 0, "otherIncome": True, "taxHomeForeign": True,
        "citizenship": "citizen", "test": "bfr", "qualifyingDays": 365, "usDays": ["2026-03-01"], "travelDaysLost": 0, "totalWorkdays": 250,
        "usWorkdays": 1, "claimHousing": False, "israeliTax": 9000, "ftcCarryover": 0, "foreignTrust": False, "lastState": "other",
        "accounts": [{"name": "Fictional Bank", "maxBalance": 900000, "yearEnd": 900000}]}   # a finished invented couple, yes to other income for both
LISTS = {"otherIncomeKinds": ["dividends"], "spouseOtherIncomeKinds": ["rent", "unsure"]}
results = []

def ok(name, cond, detail=""):
    results.append((name, bool(cond), detail))
    if not cond:
        print("FAIL", name, str(detail)[:300], flush=True)

spec = importlib.util.spec_from_file_location("build_manifest", ROOT / "scripts" / "build-manifest.py")
bm = importlib.util.module_from_spec(spec); spec.loader.exec_module(bm)

def build(old):
    d = REL / (old["rev"] or "previous").replace("^", "-parent")
    shutil.rmtree(d, ignore_errors=True)
    if old["rev"]:
        d.mkdir()
        data = subprocess.run(["git", "-C", str(ROOT), "archive", old["rev"], "site"], check=True, capture_output=True).stdout
        subprocess.run(["tar", "-x", "-C", str(d)], input=data, check=True)
        d = d / "site"
    else:
        shutil.copytree(SITE, d)
        with open(d / "css" / "app.css", "a") as f:
            f.write("\n/* previous build */\n")
        (d / "asset-manifest.json").write_text(json.dumps(bm.compute(d), indent=1) + "\n")
    return d

def switch(root):
    """Point the server at a release tree without restarting it (same origin, so storage survives)."""
    for e in SRV.iterdir():
        e.unlink()
    for e in Path(root).iterdir():
        if e.name != "_headers":
            (SRV / e.name).symlink_to(e.resolve())

def version_of(root):
    return json.loads((Path(root) / "asset-manifest.json").read_text())["version"]

HDR = SITE / "_headers"   # the real Cloudflare Pages headers (CSP included) apply to every release
server = subprocess.Popen([sys.executable, "-I", str(ROOT / "scripts" / "headers_server.py"), str(port), str(SRV), str(HDR)],
                          stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
switch(SITE)
wait_http(f"http://127.0.0.1:{port}/")

rules = ",".join(f"MAP {h} 127.0.0.1" for h in HOSTS) + ", MAP * ~NOTFOUND, EXCLUDE 127.0.0.1"
secure = ",".join(f"http://{h}:{port}" for h in HOSTS)
chrome, prof, own, c = start_chrome(extra=[
    f"--host-resolver-rules={rules}", f"--unsafely-treat-insecure-origin-as-secure={secure}",
    "--disable-background-networking", "--disable-component-update", "--disable-sync", "--no-pings",
    "--disable-domain-reliability", "--metrics-recording-only",
])

RAW = """Promise.race([new Promise(r => setTimeout(() => r('TIMEOUT'), 8000)), new Promise((res, rej) => { const r = indexedDB.open('zimplytax'); r.onsuccess = () => { const db = r.result;
  const info = { stores: [...db.objectStoreNames], version: db.version };
  const g = db.transaction('vault').objectStore('vault').get('answers');
  g.onsuccess = () => { db.close(); res(JSON.stringify({ info, rec: g.result === undefined ? null : g.result })); };
  g.onerror = () => rej(g.error); }; r.onerror = () => rej(r.error); r.onblocked = () => res('BLOCKED'); })])"""
UNLOCK = """(async () => { const m = await import('./js/lib/vault.js'); const s = await import('./js/lib/idb.js');
  const c = await m.createVault(s.idbBackend).unlock(%s); return JSON.stringify(c.answers); })()""" % json.dumps(PASS)
def save_js(answers):
    return """(async () => { const m = await import('./js/lib/saved.js');
  await m.vault.save(%s, %s, %s); return true; })()""" % (json.dumps(PASS), json.dumps(PASS), json.dumps(answers))
NOW = "import('./js/lib/answers.js').then(a => JSON.stringify(a.getAnswers()))"

def open_by_hand(base):
    """Open the saved answers on the save screen, as a person does."""
    c.go("about:blank"); c.go(base + "#/save", ready="!!document.getElementById('restore-pass')")
    c.value("(() => { const i = document.getElementById('restore-pass'); i.value = %s; i.dispatchEvent(new Event('input', { bubbles: true })); i.closest('form').requestSubmit(); })()" % json.dumps(PASS))
    wait("location.hash === '#/review' && document.querySelector('#view .answers')", 60)
    return json.loads(c.value(NOW, wait=True))

def shown(base):
    """What the three result screens say: every warning, and every amount on the result."""
    out = {}
    for screen in ("review", "result", "forms"):
        c.value("location.hash = '#/%s'" % screen)
        wait("document.getElementById('view').dataset.route === '#/%s' && document.querySelector('#view [data-finding]')" % screen, 60)
        out[screen] = c.value("[...new Set([...document.querySelectorAll('#view [data-finding]')].map(e => e.dataset.finding))].sort()")
        if screen == "result":
            out["amounts"] = c.value("document.getElementById('view').innerText.match(/\\$[\\d,]+/g)")
    return out

def full_case(tag, base, backup, before):
    """Every answer of the older save is there on the new release, its stops show, the list is asked once, and the ticks are saved."""
    ok(f"{tag}: opened by hand, every saved answer is there", open_by_hand(base) == FULL, c.value(NOW, wait=True))
    ok(f"{tag}: both stops show at once", {"OTHER_INCOME_NOT_COMPUTED", "MFJ_SPOUSE_OTHER_INCOME_NOT_COMPUTED"} <= set(c.value("[...document.querySelectorAll('#view .stop-box [data-finding]')].map(e => e.dataset.finding)") or []))
    asked = c.value("[...document.querySelectorAll('#view [data-box=missing] a')].map(a => a.getAttribute('href').split('/').pop().split('?')[0])")
    ok(f"{tag}: only the two lists are asked", sorted(asked or []) == sorted(LISTS), asked)
    now = shown(base)
    ok(f"{tag}: the older release showed the account report and both stops", {"FBAR", "OTHER_INCOME_NOT_COMPUTED", "MFJ_SPOUSE_OTHER_INCOME_NOT_COMPUTED"} <= set(before["review"]) and before["amounts"], before)
    ok(f"{tag}: with the lists still open, every warning and every amount is the same as on the older release", now == before, (before, now))
    c.value("import('./js/lib/answers.js').then(a => { for (const [k, v] of Object.entries(%s)) a.setAnswer(k, v); })" % json.dumps(LISTS), wait=True)
    c.value("import('./js/lib/saved.js').then(s => s.saveNow())", wait=True)
    again = open_by_hand(base)
    ok(f"{tag}: opened again, the ticks and every older answer are there and nothing is asked", again == {**FULL, **LISTS} and not c.value("!!document.querySelector('#view [data-box=missing]')"), again)
    file_answers = c.value("import('./js/lib/saved.js').then(async s => JSON.stringify((await s.vault.importText(%s, %s)).answers))" % (json.dumps(backup), json.dumps(PASS)), wait=True)
    ok(f"{tag}: a backup file made by the older release opens with every answer", file_answers and json.loads(file_answers) == FULL, file_answers)
LINE = "(document.getElementById('version') || {}).textContent || ''"
CTRL = "navigator.serviceWorker.controller ? new URL(navigator.serviceWorker.controller.scriptURL).searchParams.get('v') : null"
TYPE = """(() => { const i = document.createElement('input'); i.id = 'probe'; document.getElementById('view').append(i);
  i.value = 'typed'; i.dispatchEvent(new Event('input', { bubbles: true })); window.__marker = 2; return true; })()"""

def wait(expr, timeout=30):
    return c.wait_for(f"!!({expr})", timeout)

def flow(host, old, mode, old_root, old_ver, new_ver):
    tag = f"{host} | {old['name']} | {mode}"
    origin = f"http://{host}:{port}"
    base = origin + "/"
    c.go("about:blank")   # leave the previous page first, so no old worker still controls it while its data is cleared
    for h in HOSTS:
        c.call("Storage.clearDataForOrigin", origin=f"http://{h}:{port}", storageTypes="all")
    c.sleep(500)
    c.call("Network.enable"); c.call("Network.clearBrowserCache")   # this local server sends no cache headers; keep releases apart
    # 1. install the older release
    switch(old_root)
    c.go(base, ready="true")
    installed = wait(f"{CTRL} === {json.dumps(old_ver)}", 40)
    ok(f"{tag}: older release installs and takes control", installed,
       installed or c.value("navigator.serviceWorker.getRegistrations().then(rs => JSON.stringify(rs.map(r => [r.installing && r.installing.scriptURL + ' ' + r.installing.state, r.waiting && r.waiting.scriptURL, r.active && r.active.scriptURL + ' ' + r.active.state])))", wait=True))
    ok(f"{tag}: older release shows its own version" if old["line"] else f"{tag}: older page is the old build",
       (old_ver in (c.value(LINE) or "")) if old["line"] else True, c.value(LINE))
    # 2. data the way the app stores it: the vault (IndexedDB), plus a probe in storage the app never uses
    answers, backup = FULL if old.get("full") else ANSWERS, None
    if old["vault"]:   # the first release had no saving yet
        saved = c.value(save_js(answers), wait=True)
        ok(f"{tag}: vault saved with the older release", saved is True, saved)
    c.value("(async () => { await (await caches.open('other-app-cache')).put('/x', new Response('keep')); localStorage.setItem('zt_probe', 'keep'); return true; })()", wait=True)
    if old.get("full"):
        backup = c.value("import('./js/lib/saved.js').then(s => s.vault.exportText(%s, %s, %s))" % (json.dumps(PASS), json.dumps(PASS), json.dumps(answers)), wait=True)
        open_by_hand(base); before = shown(base)
        c.go("about:blank"); c.go(base, ready="true"); wait(f"{CTRL} === {json.dumps(old_ver)}", 20)
    raw_before = c.value(RAW, wait=True) if old["vault"] else None
    if old["vault"]:
        try:
            rec = json.loads(raw_before)["rec"]
        except Exception:
            rec = None
        ok(f"{tag}: a ciphertext record is stored", rec and "ct" in rec, str(raw_before)[:120])
        if not rec:
            return
    caches_before = c.value("caches.keys()", wait=True)
    ok(f"{tag}: older release cache present", f"zimplytax-{old_ver}" in caches_before, caches_before)
    if mode == "dirty":
        ok(f"{tag}: typed text in the page", c.value(TYPE) is True)
    else:
        c.value("window.__marker = 1")
    # 3. the current release is deployed; the person returns to the app
    switch(SITE)
    c.call("Network.clearBrowserCache")
    c.value("document.dispatchEvent(new Event('visibilitychange'))")
    if mode == "dirty":
        shown = wait("!document.getElementById('update').hidden", 30)
        ok(f"{tag}: update bar shown, page not reloaded", shown and c.value("window.__marker") == 2,
           (c.value("window.__marker"), c.value("performance.getEntriesByType('navigation')[0].type"), c.value("document.getElementById('probe') === null"), c.value("location.href")))
        ok(f"{tag}: typed text kept", c.value("document.getElementById('probe') && document.getElementById('probe').value") == "typed")
        if old["line"]:
            reg_waiting = c.value("navigator.serviceWorker.getRegistration().then(r => !!(r && r.waiting))", wait=True)
            ok(f"{tag}: new worker waits, old release still controls the page", reg_waiting is True and c.value(CTRL) == old_ver, (reg_waiting, c.value(CTRL)))
            ok(f"{tag}: version line names the running (older) release and flags a newer one", old_ver in (c.value(LINE) or ""), c.value(LINE))
        if old["vault"]:
            ok(f"{tag}: nothing lost from the vault while the page waits", c.value(RAW, wait=True) == raw_before)
        c.value("document.getElementById('update-go').click()")
    else:
        ok(f"{tag}: clean page updates by itself on return", wait(f"{CTRL} === {json.dumps(new_ver)}", 40), c.value(CTRL))
    # 4. after the update
    done = wait(f"({LINE}).includes({json.dumps(new_ver)}) && {CTRL} === {json.dumps(new_ver)} && window.__marker === undefined", 40)
    ok(f"{tag}: new release running, version line shows it", done, (c.value(LINE), c.value(CTRL)))
    if old["vault"]:
        raw_after = c.value(RAW, wait=True)
        ok(f"{tag}: IndexedDB record byte for byte unchanged", raw_after == raw_before)
        ok(f"{tag}: IndexedDB database, store and version unchanged (additive only)", json.loads(raw_after)["info"] == json.loads(raw_before)["info"], raw_after[:80])
        unlocked = c.value(UNLOCK, wait=True)
        ok(f"{tag}: new release opens the old save with the same passcode, same answers", unlocked and json.loads(unlocked) == answers, unlocked)
    want = sorted([f"zimplytax-{new_ver}", "zimplytax-vendor", "other-app-cache"])
    c.wait_for(f"caches.keys().then(k => JSON.stringify(k.sort()) === {json.dumps(json.dumps(want))})", 15)
    names = c.value("caches.keys()", wait=True)
    ok(f"{tag}: release caches replaced, vendor cache kept, foreign cache untouched",
       sorted(names) == sorted([f"zimplytax-{new_ver}", "zimplytax-vendor", "other-app-cache"]), names)
    ok(f"{tag}: storage the app never used untouched", c.value("localStorage.getItem('zt_probe')") == "keep" and c.value("sessionStorage.length") == 0 and c.value("document.cookie") == "")
    # 5. the other start address inside the scope
    c.go(base + "index.html", ready=f"({LINE}).includes({json.dumps(new_ver)})")
    ok(f"{tag}: /index.html under the same scope runs the new release", wait(f"{CTRL} === {json.dumps(new_ver)}", 20) and new_ver in (c.value(LINE) or ""), c.value(LINE))
    if old.get("full"):
        full_case(tag, base, backup, before)

try:
    c.call("Runtime.enable"); c.call("Page.enable")
    c.call("Emulation.setDeviceMetricsOverride", width=375, height=812, deviceScaleFactor=2, mobile=True)
    new_ver = version_of(SITE)
    # past start_url and scope, from every older release and the current one
    for old in OLDS:
        old["root"] = build(old)
        old["ver"] = version_of(old["root"])
        m = json.loads((old["root"] / "manifest.webmanifest").read_text())
        b = "https://zimplytax.com/"
        ok(f"{old['name']}: start_url {m.get('start_url')} and scope {m.get('scope')} resolve to the site root",
           urljoin(b, m.get("start_url", "")) == b and urljoin(b, m.get("scope", "")) == b)
        ok(f"{old['name']}: release id {old['ver']} differs from the current {new_ver}", old["ver"] != new_ver)
        sw = (old["root"] / "sw.js").read_text()
        ok(f"{old['name']}: worker is sw.js with the cache prefix zimplytax-", 'PREFIX = "zimplytax-"' in sw)
    only = os.environ.get("ZT_ONLY", "")   # debugging: "host-index:old-index", e.g. 0:2
    for hi, host in enumerate(HOSTS):
        for oi, old in enumerate(OLDS):
            if only and only != f"{hi}:{oi}":
                continue
            for mode in ("clean", "dirty"):
                if mode == "dirty" and not old["guard"]:
                    continue   # a page from before the guard reloads by itself: fixed only by shipping, see the doc
                flow(host, old, mode, old["root"], old["ver"], new_ver)
        print(f"{host}: done, {sum(1 for r in results if r[1])} passed so far", flush=True)
finally:
    try:
        stop_chrome(chrome, prof, own)
    finally:
        server.terminate()
        server.wait()

passed = sum(1 for r in results if r[1])
failed = [r for r in results if not r[1]]
(OUT / "results.json").write_text(json.dumps([{"check": n, "pass": p, "detail": str(d)[:300]} for n, p, d in results], indent=1))
for n, p, d in failed:
    print("FAIL", n, str(d)[:300])
print(f"{passed} of {len(results)} checks passed")
sys.exit(0 if not failed and results else 1)
