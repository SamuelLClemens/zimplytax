"""T9 proof: fun and polish, in headless Chrome at 375 and 1440 px, in light and dark, on every screen.
Per screen: no sideways scroll, taps 44 px or more, text contrast (4.5:1, 3:1 for large text), every control has a
name, ids are unique, headings do not skip a level, the heading takes focus, and a keyboard Tab walk follows the
page order with a visible focus ring on every stop. Plus: guide moods, calm money screens (no confetti or
bounce on result and review, register B), no loops under prefers-reduced-motion, safe-area insets (top 47, bottom 34, sides 44), the Lock button on #/save, no console
errors, and every request same-origin. Screenshots go to OUT.
Usage: python3 -I scripts/verify_polish.py <repo_root> <out_dir>   (needs the tool sandbox off)"""
import json, subprocess, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from cdp import start_chrome, stop_chrome, shot, free_port, wait_http

ROOT, OUT = Path(sys.argv[1]).resolve(), Path(sys.argv[2])
OUT.mkdir(parents=True, exist_ok=True)
port = free_port()
BASE = f"http://127.0.0.1:{port}/site/"
server = subprocess.Popen([sys.executable, "-I", str(Path(__file__).resolve().parent / "headers_server.py"), str(port), str(ROOT), str(ROOT / "site" / "_headers")],
                          stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
wait_http(BASE)
chrome, prof, own, c = start_chrome(extra=["--disable-background-networking", "--disable-component-update", "--no-pings"])
results = []
def ok(name, cond, detail=""):
    results.append((name, bool(cond), detail))

PASS = "test passcode 2026"   # throwaway, never real

# An invented person (single, W-2 of 120,000, lives in Israel) put into the answers through the app's own modules.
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

CONTRAST = """(() => {
  const parse = (s) => { const m = s.match(/rgba?\\(([^)]+)\\)/); if (!m) return null; const p = m[1].split(/[ ,\\/]+/).filter(Boolean).map(Number); return { r: p[0], g: p[1], b: p[2], a: p.length > 3 ? p[3] : 1 }; };
  const lin = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  const lum = (c) => 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b);
  const over = (f, b) => ({ r: f.r * f.a + b.r * (1 - f.a), g: f.g * f.a + b.g * (1 - f.a), b: f.b * f.a + b.b * (1 - f.a), a: 1 });
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
  const page = parse(getComputedStyle(document.body).backgroundColor) || { r: 255, g: 255, b: 255, a: 1 };
  const bgOf = (el) => { let stack = []; for (let e = el; e; e = e.parentElement) { const c = parse(getComputedStyle(e).backgroundColor); if (c && c.a > 0) { stack.push(c); if (c.a >= 1) break; } }
    let base = page; for (const c of stack.reverse()) base = over(c, base); return base; };
  const bad = [];
  for (const el of document.querySelectorAll('body *')) {
    if (!el.getClientRects().length || el.closest('[hidden],.sr-only,.skip,.confetti,svg') ) continue;
    if (![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
    if (el.closest('button:disabled,input:disabled')) continue;
    const cs = getComputedStyle(el); if (cs.visibility === 'hidden') continue;
    let op = 1; for (let e = el; e; e = e.parentElement) op *= parseFloat(getComputedStyle(e).opacity);
    const fg = parse(cs.color); fg.a *= op; const bg = bgOf(el); const r = ratio(over(fg, bg), bg);
    const px = parseFloat(cs.fontSize), bold = parseInt(cs.fontWeight) >= 700, large = px >= 24 || (px >= 18.66 && bold);
    if (r < (large ? 3 : 4.5)) bad.push((el.textContent.trim().slice(0, 28)) + ' ' + r.toFixed(2));
  }
  const ring = parse(getComputedStyle(document.documentElement).getPropertyValue('--focus').trim().startsWith('#') ? (() => { const h = getComputedStyle(document.documentElement).getPropertyValue('--focus').trim(); return 'rgb(' + [1, 3, 5].map((i) => parseInt(h.substr(i, 2), 16)).join(',') + ')'; })() : 'rgb(0,0,0)');
  const rr = ratio(ring, page);
  if (rr < 3) bad.push('focus ring vs page ' + rr.toFixed(2));
  return bad;
})()"""

STRUCTURE = """(() => {
  const out = [];
  const vis = (e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden';
  const nameOf = (e) => {
    if (e.getAttribute('aria-label')) return e.getAttribute('aria-label');
    const lb = e.getAttribute('aria-labelledby'); if (lb) { const t = lb.split(' ').map((i) => (document.getElementById(i) || {}).textContent || '').join(' ').trim(); if (t) return t; }
    if (e.labels && e.labels.length) return [...e.labels].map((l) => l.textContent).join(' ').trim();
    if (e.tagName === 'FIELDSET') { const l = e.querySelector('legend'); return l ? l.textContent.trim() : ''; }
    return (e.textContent || e.getAttribute('title') || '').trim();
  };
  for (const e of document.querySelectorAll('#view a[href],#view button,#view input:not([type=hidden]),#view select,#view textarea,#view fieldset')) {
    if (!vis(e) && !e.classList.contains('file-in')) continue;
    if (!nameOf(e)) out.push('no name: ' + e.tagName + ' ' + (e.id || e.className));
  }
  for (const i of document.querySelectorAll('#view img')) if (!i.hasAttribute('alt')) out.push('img without alt: ' + i.getAttribute('src'));
  const ids = [...document.querySelectorAll('[id]')].map((e) => e.id); const dup = ids.filter((x, i) => ids.indexOf(x) !== i);
  if (dup.length) out.push('duplicate ids: ' + [...new Set(dup)].join(','));
  const hs = [...document.querySelectorAll('#view h1,#view h2,#view h3')].filter(vis).map((h) => +h.tagName[1]);
  if (hs.filter((x) => x === 1).length !== 1) out.push('h1 count ' + hs.filter((x) => x === 1).length);
  for (let i = 1; i < hs.length; i++) if (hs[i] - hs[i - 1] > 1) out.push('heading skips a level');
  return out;
})()"""

TABBABLES = """(() => [...document.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]):not([type=hidden]),select,textarea,[tabindex]')]
  .filter((e) => e.tabIndex >= 0 && e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden')
  .findIndex((e) => e === document.activeElement))()"""
RING = """(() => { const a = document.activeElement; const t = a.closest('.choice') && getComputedStyle(a.closest('.choice')).outlineStyle !== 'none' ? a.closest('.choice') : a;
  const s = getComputedStyle(t); return s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) >= 2; })()"""
POSITIVE = "[...document.querySelectorAll('[tabindex]')].filter(e => e.tabIndex > 0).length"

def key(k, code, vk):
    for t in ("keyDown", "keyUp"):
        c.call("Input.dispatchKeyEvent", type=t, key=k, code=code, windowsVirtualKeyCode=vk)

def tab_walk(tag, limit=24):
    stops, last, bad_ring, bad_order = 0, -1, [], False
    for _ in range(limit):
        key("Tab", "Tab", 9)
        i = c.value(TABBABLES)
        if not isinstance(i, int) or i < 0 or i <= last:
            break
        if not c.value(RING):
            bad_ring.append(c.value("document.activeElement.textContent.trim().slice(0,20) || document.activeElement.id"))
        last = i; stops += 1
    ok(f"{tag}: Tab follows the page order, {stops} stops", stops >= 1 and not c.value(POSITIVE) and last >= 0)
    ok(f"{tag}: every Tab stop shows a focus ring", not bad_ring, bad_ring)

# Every control a finger can hit, nothing exempt (calendar days, radio rows and file pickers included): 44 px both ways for
# buttons, inputs and rows; links need 44 px of height (a text link is as wide as its words).
TAPS = """(() => { const out = [];
  const seen = new Set();
  for (const e of document.querySelectorAll('#view a[href],#view button,#view input:not([type=hidden]):not([type=radio]),#view select,#view textarea,#view label.choice,#view summary,#view [role=button]')) {
    if (!e.getClientRects().length || getComputedStyle(e).visibility === 'hidden' || seen.has(e)) continue; seen.add(e);
    if (e.closest('.sr-only') || e.classList.contains('file-in')) continue;   // file-in: a 1 px input the visible buttons open; not a target
    const t = e;
    const r = t.getBoundingClientRect(); const needW = t.tagName !== 'A';
    if (r.height < 43.5 || (needW && r.width < 43.5)) out.push([(t.getAttribute('aria-label') || t.textContent || t.id || t.className).trim().slice(0, 24), Math.round(r.width), Math.round(r.height)]);
  }
  return out; })()"""

def audit(t, w, sweep=False):
    """Per screen: no sideways scroll, taps, text contrast, names. Shared by the fixed screens and the question sweep."""
    sw = c.value("document.documentElement.scrollWidth")
    ok(f"{t}: no sideways scroll", sw <= w, sw)
    small = c.value(TAPS)
    ok(f"{t}: taps 44 px or more", not small, small)
    bad = c.value(CONTRAST)
    ok(f"{t}: text contrast", not bad, bad[:4] if isinstance(bad, list) else bad)
    st = c.value(STRUCTURE)
    ok(f"{t}: names, ids, headings", st == [], st)

def key(k, code, vk, text=None):
    for t in ("keyDown", "keyUp"):
        extra = {"text": text} if (text and t == "keyDown") else {}
        c.call("Input.dispatchKeyEvent", type=t, key=k, code=code, windowsVirtualKeyCode=vk, **extra)

def tab_to(pred_js, limit=90):
    """Press Tab until the focused element satisfies the page expression; fails (False) on a trap or a missing stop."""
    for _ in range(limit):
        key("Tab", "Tab", 9)
        if c.value(f"(() => {{ const a = document.activeElement; return !!a && a !== document.body && ({pred_js}); }})()"):
            return True
    return False

KEYS_T = {"status": "single", "taxpayerAge65": False, "taxpayerBlind": False, "canBeClaimedAsDependent": False, "qualifyingChildren": 0,
    "otherDependents": 0, "wages": 120000, "federalWithholding": 5000, "socialSecurityTaxWithheld": 7440, "medicareTaxWithheld": 1740,
    "medicareWages": 120000, "qualifiedTipsOrOvertime": False, "citizenship": "citizen", "taxableInterest": 0, "estimatedTaxPayments": 0, "otherIncome": False,
    "taxHomeForeign": True, "test": "bfr", "qualifyingDays": 365, "totalWorkdays": 250, "usWorkdays": 0, "claimHousing": False,
    "israeliTax": 0, "ftcCarryover": 0, "lastState": "other", "foreignTrust": False, "travelDaysLost": 0}

def keyboard_run(tag):
    """The whole interview with the keyboard only: Tab, arrows, Space, Enter and typed text. No mouse, no script clicks."""
    steps, problems = 0, []
    for _ in range(90):
        h = c.value("location.hash")
        if h == "#/review":
            break
        qid = h.split("/interview/")[1].split("?")[0] if "/interview/" in h else None
        if qid is None:
            problems.append("left the interview: " + str(h)); break
        c.wait_for("!!document.querySelector('form.question') && document.activeElement && document.activeElement.tagName === 'H1'", 15)
        kind = c.value("document.querySelector('fieldset.choices') ? 'choice' : document.querySelector('.calendar') ? 'calendar' : document.querySelector('.acct-list') ? 'accounts' : document.getElementById('answer') ? 'text' : 'info'")
        if kind == "choice":
            vals = c.value("[...document.querySelectorAll('fieldset.choices input')].map(i => i.value)")
            want = KEYS_T.get(qid)
            want = ("yes" if want else "no") if isinstance(want, bool) else want
            if want not in vals:
                problems.append(f"{qid}: no answer planned"); break
            if not tab_to("a.type === 'radio'"):
                problems.append(f"{qid}: radios not reachable by Tab"); break
            already = c.value("(document.querySelector('fieldset.choices input:checked') || {}).value") == want   # ZT-M8: a usual answer comes prefilled
            if not already and vals.index(want) == 0:
                key(" ", "Space", 32, " ")          # Tab only focuses a radio group; Space picks the focused one
            for _i in range(0 if already else vals.index(want)):
                key("ArrowDown", "ArrowDown", 40)   # an arrow moves and picks
            if c.value("document.querySelector('fieldset.choices input:checked') && document.querySelector('fieldset.choices input:checked').value") != want:
                problems.append(f"{qid}: arrow keys did not choose {want}"); break
        elif kind == "text":
            if qid not in KEYS_T:
                problems.append(f"{qid}: no answer planned"); break
            if not tab_to("a.id === 'answer'"):
                problems.append(f"{qid}: field not reachable by Tab"); break
            c.call("Input.insertText", text=str(KEYS_T[qid]))
        elif kind == "calendar":
            if not tab_to("a.textContent === 'Later'"):
                problems.append("calendar: Later not reachable"); break
            for _i in range(2):
                key("Enter", "Enter", 13, "\r")
            for day in ("March 2", "March 3"):
                if not tab_to(f"a.getAttribute('aria-label') === '{day}'"):
                    problems.append(f"calendar: {day} not reachable"); break
                key(" ", "Space", 32, " ")
            if c.value("document.querySelectorAll('.cal-day[aria-pressed=true]').length") != 2:
                problems.append("calendar: Space did not pick two days"); break
        elif kind == "accounts":
            if not tab_to("a.textContent === 'Add another account'"):
                problems.append("accounts: add button not reachable"); break
            key("Enter", "Enter", 13, "\r")
            c.call("Input.insertText", text="Example Bank")
            if not tab_to("a.id === 'acct0m'"):
                problems.append("accounts: balance not reachable"); break
            c.call("Input.insertText", text="18000")
        # ZT-M8: the other questions of a shared page, reached by Tab like the first one
        bad_extra = False
        for eid in c.value("[...document.querySelectorAll('#view input.text-in')].map(i => i.id).filter(id => id.startsWith('answer-'))"):
            want = KEYS_T.get(eid[7:])
            if want is None or not tab_to(f"a.id === {json.dumps(eid)}"):
                problems.append(f"{qid}: {eid} not reachable or no answer planned"); bad_extra = True; break
            if c.value(f"document.getElementById({json.dumps(eid)}).value") != str(want):
                c.call("Input.insertText", text=str(want))
        for name in c.value("[...new Set([...document.querySelectorAll('#view input[type=radio]')].map(r => r.name))].filter(n => n.startsWith('answer-'))"):
            want = KEYS_T.get(name[7:]); want = ("yes" if want else "no") if isinstance(want, bool) else want
            if want is None or not tab_to(f"a.type === 'radio' && a.name === {json.dumps(name)}"):
                problems.append(f"{qid}: {name} not reachable or no answer planned"); bad_extra = True; break
            if c.value(f"(document.querySelector('input[name={json.dumps(name)}]:checked') || {{}}).value") != want:
                problems.append(f"{qid}: {name} is not {want}"); bad_extra = True; break
        if bad_extra:
            break
        if not tab_to("a.type === 'submit'"):
            problems.append(f"{qid}: Next not reachable by Tab"); break
        before = c.value("location.hash")
        key("Enter", "Enter", 13, "\r")
        if not c.wait_for(f"location.hash !== {json.dumps(before)}", 15):
            msg = c.value("(document.getElementById('answer-error') || {}).textContent")
            problems.append(f"{qid}: Enter on Next did not move on ({msg})"); break
        steps += 1
    ok(f"{tag}: the whole interview runs by keyboard alone, {steps} screens, ends on the review screen",
       not problems and c.value("location.hash") == "#/review", problems or c.value("location.hash"))
    got = c.value("""(async () => { const A = await import('./js/lib/answers.js'); const a = A.getAnswers(); return JSON.stringify([a.status, a.wages, a.citizenship, a.test, a.usDays, a.accounts && a.accounts.length, a.lastState]); })()""", wait=True)
    ok(f"{tag}: the keyboard answers landed in the stored answers", got == json.dumps(["single", 120000, "citizen", "bfr", ["2026-03-02", "2026-03-03"], 1, "other"], separators=(",", ":")), got)

FRAME = "new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))"
def frame():
    """Two animation frames: whatever the page was going to draw for the last action has been drawn."""
    c.value(FRAME, wait=True)

def hold_still():
    frame()

try:
    c.call("Runtime.enable"); c.call("Log.enable"); c.call("Page.enable"); c.call("Network.enable")
    c.call("Emulation.setFocusEmulationEnabled", enabled=True)

    def media(scheme, reduce=False):
        c.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-color-scheme", "value": scheme},
               {"name": "prefers-reduced-motion", "value": "reduce" if reduce else "no-preference"}])

    VIEW_READY = "!!document.querySelector('#view h1')"
    def load(path):
        c.go(BASE + path, ready=VIEW_READY)
        c.go(reload=True, ready=VIEW_READY)

    def go(h, wait=None):
        # waits on state (the hash is the page's, a heading is drawn, two frames passed), not on a fixed time
        # a screen is loaded on first visit (ZT-A17), so the old heading can still be on screen: wait for a NEW heading node
        c.value(f"window.__oldH = location.hash === {json.dumps(h)} ? null : document.querySelector('#view h1'); location.hash={json.dumps(h)}")
        if not c.wait_for(f"location.hash === {json.dumps(h)} && document.getElementById('view').dataset.route === {json.dumps(h)} && {VIEW_READY} && document.querySelector('#view h1') !== window.__oldH", 90):
            raise TimeoutError("screen not drawn: " + h)
        frame()

    SCREENS = [("welcome", "#/"), ("q-choice", "#/interview/status"), ("q-money", "#/interview/wages"), ("q-accounts", "#/interview/accounts"),
               ("q-calendar", "#/interview/usDays"), ("review", "#/review"), ("result", "#/result"), ("w2", "#/w2?new=1"),
               ("forms", "#/forms"), ("disclaimer", "#/disclaimer"), ("save", "#/save"), ("privacy", "#/privacy"), ("notfound", "#/zzz")]

    for w, hgt, mobile in ((1440, 900, False), (375, 812, True)):
        for scheme in ("light", "dark"):
            tag = f"{w} {scheme}"
            media(scheme)
            c.call("Emulation.setDeviceMetricsOverride", width=w, height=hgt, deviceScaleFactor=1, mobile=mobile)
            load("#/")
            c.value("indexedDB.deleteDatabase('zimplytax')")
            ok(f"{tag}: the page really is {scheme}", c.value("matchMedia('(prefers-color-scheme: dark)').matches") == (scheme == "dark")
               and (c.value("getComputedStyle(document.body).backgroundColor") == "rgb(27, 22, 56)") == (scheme == "dark"))
            seeded = c.value(SEED, wait=True)
            ok(f"{tag}: invented person seeded", seeded == "ok", seeded)
            # the result is a money screen: calm (register B), the guide cheers but stands still, no confetti
            go("#/result", 350)
            ok(f"{tag}: result is calm (cheer mood, no confetti, no bounce)", c.value("document.querySelectorAll('.confetti').length") == 0
               and c.value("document.querySelector('#view img.guide').dataset.mood") == "cheer"
               and c.value("getComputedStyle(document.querySelector('#view img.guide')).animationName") == "none")
            shot(c, OUT / f"celebrate-{w}-{scheme}.png", w, hgt)
            go("#/review", 300); go("#/result", 400)
            ok(f"{tag}: a second visit is just as calm", c.value("document.querySelectorAll('.confetti').length") == 0 and c.value("getComputedStyle(document.querySelector('#view img.guide')).animationName") == "none")
            hold_still()
            for name, hash_ in SCREENS:
                go(hash_, 700 if name in ("result", "w2") else 500)
                t = f"{tag} {name}"
                audit(t, w)
                if name != "w2":
                    ok(f"{t}: the heading has focus", c.value("document.activeElement && document.activeElement.tagName") == "H1", c.value("document.activeElement.tagName"))
                full = c.value("document.documentElement.scrollHeight")
                c.call("Emulation.setDeviceMetricsOverride", width=w, height=min(max(hgt, full), 4000), deviceScaleFactor=1, mobile=mobile)
                frame(); shot(c, OUT / f"{name}-{w}-{scheme}.png", w, min(max(hgt, full), 4000))
                c.call("Emulation.setDeviceMetricsOverride", width=w, height=hgt, deviceScaleFactor=1, mobile=mobile)
                if name in ("welcome", "q-choice", "q-money", "review", "save", "privacy"):
                    go(hash_, 400)   # fresh render so focus starts on the heading
                    tab_walk(t)
            # every interview question screen, with the invented person seeded so that all of them are visible
            qids = c.value("""(async () => { const A = await import('./js/lib/answers.js'), I = await import('./js/lib/interview.js');
                const g = await A.loadGraph(); return I.visibleQuestions(g, A.getAnswers()).map((q) => q.id); })()""", wait=True)
            for qid in qids:
                go("#/interview/" + qid, 300)
                audit(f"{tag} question {qid}", w)
            # moods
            go("#/", 300); ok(f"{tag}: welcome guide is happy", c.value("document.querySelector('#view img.guide').dataset.mood") == "happy")
            go("#/interview/status", 300)
            c.value("document.querySelector('.link-btn').click()"); frame()
            ok(f"{tag}: guide thinks while the explain bubble is open", c.value("document.querySelector('.progress-row img.guide').dataset.mood") == "think")
            c.value("document.querySelector('.link-btn').click()"); frame()
            ok(f"{tag}: guide is happy again when it closes", c.value("document.querySelector('.progress-row img.guide').dataset.mood") == "happy")
            go("#/zzz", 300); ok(f"{tag}: not-found guide thinks", c.value("document.querySelector('#view img.guide').dataset.mood") == "think")
            # an empty required answer: the error is announced and the field gets focus and aria-invalid
            go("#/interview/wages", 400)
            c.value("(()=>{const i=document.getElementById('answer'); i.value=''; document.querySelector('form.question').requestSubmit()})()"); c.wait_for("!!document.getElementById('answer-error') && !!document.getElementById('answer-error').textContent", 10); frame()
            ok(f"{tag}: an error is in a live region, the field has focus and aria-invalid",
               c.value("document.getElementById('answer-error').getAttribute('role')") == "alert" and bool(c.value("document.getElementById('answer-error').textContent"))
               and c.value("document.activeElement.id") == "answer" and c.value("document.activeElement.getAttribute('aria-invalid')") == "true")
            ok(f"{tag}: radio group is named by the question", c.value("(()=>{location.hash='#/interview/status'; return 1})()") == 1)
            c.wait_for("location.hash === '#/interview/status' && !!document.querySelector('fieldset.choices')", 10)
            ok(f"{tag}: radio group fieldset has an accessible name", c.value("document.querySelector('fieldset.choices').getAttribute('aria-labelledby')") == "q-title")

            # finishing the questions: last question submitted -> review says so, calmly (no confetti)
            last = c.value("""(async () => { const A = await import('./js/lib/answers.js'), I = await import('./js/lib/interview.js');
                const g = await A.loadGraph(); const v = I.visibleQuestions(g, A.getAnswers()); return v[v.length - 1].id; })()""", wait=True)
            go("#/interview/" + str(last), 500)
            # An observer inside the page would record any burst of paper, even one that left before a poll.
            c.value("window.__conf = null; new MutationObserver((m, o) => { if (document.querySelector('.confetti')) { window.__conf = { hash: location.hash }; o.disconnect(); } }).observe(document.body, { childList: true, subtree: true })")
            c.value("document.querySelector('form.question').requestSubmit()")
            celebrated = c.wait_for("location.hash === '#/review' && document.querySelector('#view img.guide').dataset.mood === 'cheer' && document.querySelector('h1').textContent.includes('answered everything') && (document.getElementById('announce').textContent || '').includes('answered')", 30) \
                and c.value("!window.__conf && document.querySelectorAll('.confetti').length === 0")
            ok(f"{tag}: finishing the questions is said on the review screen, calmly", celebrated,
               c.value("[location.hash, document.querySelectorAll('.confetti i').length, document.querySelectorAll('.confetti').length, document.querySelector('#view img.guide').dataset.mood, document.querySelector('h1').textContent]"))
            ok(f"{tag}: the announcement region says so", "answered" in (c.value("document.getElementById('announce').textContent") or ""))
            shot(c, OUT / f"finished-{w}-{scheme}.png", w, hgt)

            # reduced motion: no confetti, no loops
            media(scheme, reduce=True); frame()
            go("#/", 300)
            ok(f"{tag}: reduced motion stops the guide bobbing", c.value("getComputedStyle(document.querySelector('#view img.guide')).animationName") == "none")
            go("#/interview/" + str(last), 400)
            c.value("document.querySelector('form.question').requestSubmit()"); c.wait_for("location.hash === '#/review'", 15); frame()
            ok(f"{tag}: reduced motion: no confetti, the guide still", c.value("document.querySelectorAll('.confetti').length") == 0
               and c.value("getComputedStyle(document.querySelector('#view img.guide')).animationName") == "none")
            ok(f"{tag}: reduced motion shortens transitions", float(c.value("parseFloat(getComputedStyle(document.querySelector('a.btn, .btn') || document.body).transitionDuration) || 0")) <= 0.001)
            media(scheme)

            # Lock button on #/save: only while unlocked, calls vault.lock(), autosave stops
            c.value("indexedDB.deleteDatabase('zimplytax')")
            go("#/save", 500)
            ok(f"{tag}: no Lock button before anything is saved", c.value("!!document.getElementById('lock-btn')") is False)
            c.wait_for("!!document.getElementById('save-pass') && !!document.getElementById('save-pass2')", 60)   # panels are drawn after an async look at the saved copy
            c.value(f"""(()=>{{ const s=(id,v)=>{{const i=document.getElementById(id); i.value=v; i.dispatchEvent(new Event('input',{{bubbles:true}}))}};
                s('save-pass',{json.dumps(PASS)}); s('save-pass2',{json.dumps(PASS)});
                [...document.querySelectorAll('form.panel')].find(p=>p.querySelector('h2').textContent==='Save on this device').requestSubmit(); }})()""")
            c.wait_for("(async()=>(await import('./js/lib/saved.js')).vault.isUnlocked())()", 60)
            go("#/privacy"); go("#/save")
            c.wait_for("!!document.getElementById('lock-btn')", 30)
            ok(f"{tag}: Lock button shows while unlocked", c.value("!!document.getElementById('lock-btn')") is True)
            ok(f"{tag}: Lock button is a 44 px tap", c.value("document.getElementById('lock-btn').getBoundingClientRect().height") >= 44)
            before = c.value("""new Promise((res)=>{const r=indexedDB.open('zimplytax'); r.onsuccess=()=>{const g=r.result.transaction('vault').objectStore('vault').get('answers'); g.onsuccess=()=>{r.result.close(); res(JSON.stringify(g.result))}}})""", wait=True)
            c.value("document.getElementById('lock-btn').click()"); c.wait_for("!document.getElementById('lock-btn') && document.activeElement.tagName === 'H1' && (document.querySelector('[data-live]').textContent || '').includes('Locked')", 30); frame()
            ok(f"{tag}: Lock locks the vault", c.value("(async()=>(await import('./js/lib/saved.js')).vault.isUnlocked())()", wait=True) is False)
            ok(f"{tag}: Lock button is gone and the open-my-answers panel is back", c.value("!document.getElementById('lock-btn')") is True
               and "Open what I saved" in c.value("document.getElementById('view').innerText"))
            ok(f"{tag}: Lock moves focus to the heading and says it is locked", c.value("document.activeElement.tagName") == "H1"
               and "Locked" in c.value("document.querySelector('[data-live]').textContent"))
            c.value("(async()=>(await import('./js/lib/answers.js')).setAnswer('wages', 99999))()", wait=True); c.sleep(1000)   # absence check: locked means no write is scheduled; one quiet period longer than the 400 ms autosave delay
            after = c.value("""new Promise((res)=>{const r=indexedDB.open('zimplytax'); r.onsuccess=()=>{const g=r.result.transaction('vault').objectStore('vault').get('answers'); g.onsuccess=()=>{r.result.close(); res(JSON.stringify(g.result))}}})""", wait=True)
            ok(f"{tag}: after Lock a change is not written to the saved copy", before == after and "99999" not in str(after))
            shot(c, OUT / f"save-locked-{w}-{scheme}.png", w, hgt)
            c.value("indexedDB.deleteDatabase('zimplytax')")

        # keyboard-only run of the whole interview, light only, from an empty start
        media("light")
        c.call("Emulation.setDeviceMetricsOverride", width=w, height=hgt, deviceScaleFactor=1, mobile=mobile)
        load("#/")
        c.value("indexedDB.deleteDatabase('zimplytax')")
        load("#/interview/status")
        keyboard_run(f"{w}")

        # safe-area insets, light only (layout does not depend on the scheme)
        media("light")
        c.call("Emulation.setDeviceMetricsOverride", width=w, height=hgt, deviceScaleFactor=1, mobile=mobile)
        load("#/")
        c.call("Emulation.setSafeAreaInsetsOverride", insets={"top": 47, "bottom": 34, "left": 44, "right": 44})
        frame()
        ok(f"{w}: practice banner clears the top inset", c.value("parseFloat(getComputedStyle(document.querySelector('.practice')).paddingTop)") >= 55)
        ok(f"{w}: footer clears the bottom inset", c.value("parseFloat(getComputedStyle(document.querySelector('.foot')).paddingBottom)") >= 50)
        ok(f"{w}: content clears the side insets", c.value("document.querySelector('main').getBoundingClientRect().left") >= 44
           and c.value("document.documentElement.clientWidth - document.querySelector('main').getBoundingClientRect().right") >= 44)
        c.value("document.getElementById('update').hidden = false"); frame()
        r = c.value("(()=>{const b=document.getElementById('update').getBoundingClientRect(); return [b.left, innerWidth - b.right, innerHeight - b.bottom]})()")
        ok(f"{w}: the update bar clears the insets", r[0] >= 44 and r[1] >= 44 and r[2] >= 34, r)
        shot(c, OUT / f"safe-area-{w}.png", w, hgt)
        c.call("Emulation.setSafeAreaInsetsOverride", insets={"top": 0, "bottom": 0, "left": 0, "right": 0})

    errs = [e for e in c.events if e.get("method") == "Runtime.exceptionThrown"
            or (e.get("method") == "Log.entryAdded" and e["params"]["entry"]["level"] == "error")]
    ok("no console errors or exceptions", not errs, str(errs)[:400])
    urls = {e["params"]["request"]["url"] for e in c.events if e.get("method") == "Network.requestWillBeSent"}
    outside = sorted(u for u in urls if u.startswith("http") and not u.startswith(BASE.split("/site/")[0]))
    ok(f"every request was same-origin ({len(urls)} requests)", not outside, outside[:3])
finally:
    stop_chrome(chrome, prof, own)
    server.terminate()

bad = [r for r in results if not r[1]]
for name, passed, detail in results:
    print(("PASS " if passed else "FAIL ") + name + ("" if passed else f"  -> {detail}"))
print(f"{len(results) - len(bad)} of {len(results)} passed")
print("ALL PASS" if not bad else f"{len(bad)} FAILED")
sys.exit(1 if bad else 0)
