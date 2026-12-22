"""Design audit driver (read-only on the app). Usage: audit.py SITE OUTDIR CONFIG   CONFIG = m375 | d375 | w1440"""
import json, subprocess, sys, base64
from pathlib import Path
REPO = Path(__file__).resolve().parents[2]   # the repository root, wherever it is checked out
sys.path.insert(0, str(REPO / "scripts"))
from cdp import start_chrome, stop_chrome, free_port, wait_http, fill_members

SITE, OUT, CFG = Path(sys.argv[1]), Path(sys.argv[2]), sys.argv[3]
OUT.mkdir(parents=True, exist_ok=True)
W, H, DARK, INSETS = {"m375": (375, 812, False, True), "d375": (375, 812, True, True), "w1440": (1440, 900, False, False)}[CFG]
port = free_port()
BASE = f"http://127.0.0.1:{port}/"
server = subprocess.Popen([sys.executable, "-I", str(REPO / "scripts" / "headers_server.py"), str(port), str(SITE)],
                          stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
wait_http(BASE)
chrome, prof, own, c = start_chrome(extra=["--no-pings"])
ANSWERS = {"status": "single", "taxpayerAge65": "no", "taxpayerBlind": "no", "canBeClaimedAsDependent": "no", "qualifyingChildren": "0",
    "otherDependents": "0", "wages": "120,000", "federalWithholding": "5000", "socialSecurityTaxWithheld": "7440", "medicareTaxWithheld": "1740",
    "medicareWages": "120,000", "qualifiedTipsOrOvertime": "no", "taxableInterest": "0", "estimatedTaxPayments": "0", "taxHomeForeign": "yes",
    "citizenship": "citizen", "test": "bfr", "qualifyingDays": "365", "travelDaysLost": "0", "totalWorkdays": "250", "usWorkdays": "0",
    "claimHousing": "no", "israeliTax": "0", "ftcCarryover": "0", "foreignTrust": "no", "lastState": "other"}
VIEW = "!!document.querySelector('#view h1, #view h2')"

MEASURE = r"""(() => {
  const vis = e => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e);
    return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && s.opacity !== '0'; };
  const txt = e => (e.innerText || e.value || e.getAttribute('aria-label') || e.title || e.tagName).trim().replace(/\s+/g,' ').slice(0, 40);
  const out = {};
  out.url = location.hash; out.title = document.title;
  out.vw = innerWidth; out.scrollW = document.documentElement.scrollWidth; out.bodyScrollW = document.body.scrollWidth;
  out.docH = document.documentElement.scrollHeight;
  out.overflowX = out.scrollW > innerWidth + 0;
  // overflowing elements
  out.wide = [...document.querySelectorAll('body *')].filter(e => vis(e) && e.getBoundingClientRect().right > innerWidth + 1).slice(0, 5).map(e => e.tagName + '.' + (e.className||'') + ' right=' + Math.round(e.getBoundingClientRect().right));
  // headings
  out.headings = [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].filter(vis).map(h => [+h.tagName[1], txt(h)]);
  let prev = 0, skips = []; for (const [l, t] of out.headings) { if (prev && l > prev + 1) skips.push(prev + '->' + l + ' ' + t); prev = l; }
  out.headingSkips = skips; out.h1count = out.headings.filter(h => h[0] === 1).length;
  out.landmarks = { main: document.querySelectorAll('main,[role=main]').length, nav: document.querySelectorAll('nav,[role=navigation]').length,
    header: document.querySelectorAll('header,[role=banner]').length, footer: document.querySelectorAll('footer,[role=contentinfo]').length };
  // touch targets
  const sel = 'a[href],button,input:not([type=hidden]),select,textarea,summary,[role=button],[role=link],[tabindex]:not([tabindex="-1"])';
  const tg = [...document.querySelectorAll(sel)].filter(vis);
  const rows = tg.map(e => { let r = e.getBoundingClientRect();
    // a radio or checkbox inside a label counts as the label's box
    const lab = e.closest('label'); if (lab && (e.type === 'radio' || e.type === 'checkbox')) r = lab.getBoundingClientRect();
    const inline = e.tagName === 'A' && getComputedStyle(e).display === 'inline' && e.closest('p,li,span');
    return { t: e.tagName.toLowerCase() + (e.type ? '[' + e.type + ']' : ''), text: txt(e), w: Math.round(r.width), h: Math.round(r.height), inline: !!inline }; });
  out.targets = tg.length;
  out.small44 = rows.filter(r => (r.h < 44 || r.w < 44)).filter(r => !r.inline);
  out.small44inline = rows.filter(r => (r.h < 44 || r.w < 44) && r.inline).length;
  out.small24 = rows.filter(r => (r.h < 24 || r.w < 24)).length;
  // labels
  const ctl = [...document.querySelectorAll('input:not([type=hidden]),select,textarea')].filter(vis);
  out.unlabelled = ctl.filter(e => !(e.labels && e.labels.length) && !e.getAttribute('aria-label') && !e.getAttribute('aria-labelledby')).map(e => e.outerHTML.slice(0, 80));
  out.noAutocomplete = 0;
  // images
  out.imgNoAlt = [...document.querySelectorAll('img')].filter(e => vis(e) && e.getAttribute('alt') === null).length;
  out.svgNoName = [...document.querySelectorAll('svg')].filter(e => vis(e) && !e.getAttribute('aria-hidden') && !e.getAttribute('aria-label') && !e.querySelector('title')).length;
  // contrast
  const parse = s => { const m = s.match(/rgba?\(([^)]+)\)/); if (!m) return null; const p = m[1].split(/[ ,\/]+/).filter(Boolean).map(Number); return [p[0], p[1], p[2], p.length > 3 ? p[3] : 1]; };
  const over = (f, b) => [f[0]*f[3]+b[0]*(1-f[3]), f[1]*f[3]+b[1]*(1-f[3]), f[2]*f[3]+b[2]*(1-f[3]), 1];
  const lum = c => { const f = v => { v /= 255; return v <= 0.03928 ? v/12.92 : Math.pow((v+0.055)/1.055, 2.4); }; return 0.2126*f(c[0]) + 0.7152*f(c[1]) + 0.0722*f(c[2]); };
  const bgOf = e => { const stack = []; let n = e; let img = false; while (n && n.nodeType === 1) { const s = getComputedStyle(n);
      const c = parse(s.backgroundColor); if (s.backgroundImage !== 'none') img = true; if (c && c[3] > 0) stack.push(c); if (c && c[3] === 1) break; n = n.parentElement; }
    let b = [255,255,255,1]; const root = parse(getComputedStyle(document.documentElement).backgroundColor); if (root && root[3] > 0) b = root;
    if (!stack.length || stack[stack.length-1][3] < 1) { const bb = parse(getComputedStyle(document.body).backgroundColor); if (bb && bb[3] === 1) b = bb; }
    for (let i = stack.length - 1; i >= 0; i--) b = over(stack[i], b); return { b, img }; };
  const seen = new Set(), fails = []; let min = 99, n = 0;
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) { const tn = walker.currentNode; if (!tn.nodeValue.trim()) continue; const e = tn.parentElement;
    if (!e || seen.has(e) || !vis(e) || e.closest('script,style,noscript')) continue; seen.add(e);
    const s = getComputedStyle(e); let fg = parse(s.color); if (!fg) continue; const { b, img } = bgOf(e); fg = over([fg[0],fg[1],fg[2],fg[3] * (+s.opacity)], b);
    const l1 = lum(fg), l2 = lum(b); const ratio = (Math.max(l1,l2)+0.05)/(Math.min(l1,l2)+0.05);
    const px = parseFloat(s.fontSize), bold = +s.fontWeight >= 700; const large = px >= 24 || (px >= 18.66 && bold); const need = large ? 3 : 4.5; n++;
    if (!img) min = Math.min(min, ratio);
    if (ratio < need) fails.push({ text: txt(e), ratio: +ratio.toFixed(2), need, px, img }); }
  out.contrastChecked = n; out.contrastMin = +min.toFixed(2); out.contrastFails = fails.slice(0, 8); out.contrastFailCount = fails.length;
  // fonts
  out.minFont = Math.min(...[...seen].map(e => parseFloat(getComputedStyle(e).fontSize)));
  out.bodyFont = parseFloat(getComputedStyle(document.body).fontSize);
  out.families = [...new Set([...seen].map(e => getComputedStyle(e).fontFamily.split(',')[0].trim()))];
  // fixed bars and insets
  out.fixed = [...document.querySelectorAll('body *')].filter(e => getComputedStyle(e).position === 'fixed' && vis(e)).map(e => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e);
    return { el: e.tagName + '#' + (e.id||'') + '.' + (e.className||''), top: Math.round(r.top), bottom: Math.round(r.bottom), h: Math.round(r.height), padB: s.paddingBottom, padT: s.paddingTop, txt: txt(e) }; });
  out.insetTop = getComputedStyle(document.documentElement).getPropertyValue('--sat') || null;
  out.lineLen = (() => { const p = [...document.querySelectorAll('#view p')].filter(vis).sort((a,b)=>b.innerText.length-a.innerText.length)[0]; if (!p) return null; const s = getComputedStyle(p); const r = p.getBoundingClientRect(); return { chars: Math.round(r.width / (parseFloat(s.fontSize) * 0.5)), w: Math.round(r.width) }; })();
  out.words = (document.getElementById('view').innerText || '').trim().split(/\s+/).length;
  return out;
})()"""

FOCUS_JS = r"""(() => { const e = document.activeElement; if (!e || e === document.body) return null; const s = getComputedStyle(e);
  const vis = (s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0) || (s.boxShadow && s.boxShadow !== 'none');
  let host = null; const l = e.closest('label'); if (!vis && l) { const ls = getComputedStyle(l); host = (ls.outlineStyle !== 'none' && parseFloat(ls.outlineWidth) > 0); }
  return { t: e.tagName + (e.type ? '[' + e.type + ']' : ''), text: (e.innerText || e.value || '').slice(0, 24), outline: s.outlineStyle + ' ' + s.outlineWidth, ok: !!(vis || host) }; })()"""

events_seen = [0]
def drain_errors():
    errs = []
    for ev in c.events[events_seen[0]:]:
        m = ev.get("method")
        if m == "Runtime.exceptionThrown":
            errs.append("exception: " + str(ev["params"]["exceptionDetails"].get("text")) + " " + str(ev["params"]["exceptionDetails"].get("exception", {}).get("description", ""))[:120])
        elif m == "Runtime.consoleAPICalled" and ev["params"]["type"] in ("error", "warning"):
            errs.append(ev["params"]["type"] + ": " + " ".join(str(a.get("value", a.get("description", ""))) for a in ev["params"]["args"])[:160])
        elif m == "Log.entryAdded" and ev["params"]["entry"]["level"] in ("error", "warning"):
            errs.append("log " + ev["params"]["entry"]["level"] + ": " + ev["params"]["entry"]["text"][:120] + " " + ev["params"]["entry"].get("url", "")[-60:])
    events_seen[0] = len(c.events)
    return errs

def settle():
    c.wait_for(VIEW + " && document.getElementById('view').dataset.route === location.hash", 30)
    c.value("new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))", wait=True)
    c.sleep(250)

def keyTab(n):
    for _ in range(n):
        for typ in ("rawKeyDown", "keyUp"):
            c.call("Input.dispatchKeyEvent", type=typ, key="Tab", code="Tab", windowsVirtualKeyCode=9)

def snap(name, full=False):
    path = OUT / f"{CFG}-{name}.jpg"
    params = dict(format="jpeg", quality=62)
    if full:
        h = min(int(c.value("document.documentElement.scrollHeight")), 3000)
        params["clip"] = {"x": 0, "y": 0, "width": W, "height": h, "scale": 1}
        params["captureBeyondViewport"] = True
    path.write_bytes(base64.b64decode(c.call("Page.captureScreenshot", **params)["data"]))

RESULTS = {}
def capture(name, shot=True, full=False, focus=True):
    m = c.value(MEASURE)
    if focus:
        c.value("window.scrollTo(0,0); document.activeElement && document.activeElement.blur && document.activeElement.blur()")
        keyTab(12)
        fr = []
        # walk focus 14 more times, sampling after each
        c.value("document.activeElement && document.activeElement.blur()")
        c.value("window.scrollTo(0,0)")
        for _ in range(14):
            keyTab(1); r = c.value(FOCUS_JS)
            if r: fr.append(r)
        m["focusSteps"] = len(fr); m["focusMissing"] = [f for f in fr if not f["ok"]][:5]; m["focusDistinct"] = len({(f["t"], f["text"]) for f in fr})
        c.value("window.scrollTo(0,0); document.activeElement && document.activeElement.blur()")
    m["cls"] = c.value("window.__cls || 0")
    m["errors"] = drain_errors()
    RESULTS[name] = m
    if shot: snap(name, full)

try:
    c.call("Runtime.enable"); c.call("Page.enable"); c.call("Log.enable")
    c.call("Page.addScriptToEvaluateOnNewDocument", source="window.__cls=0;try{new PerformanceObserver(l=>{for(const e of l.getEntries()) if(!e.hadRecentInput) window.__cls+=e.value}).observe({type:'layout-shift',buffered:true})}catch(e){}")
    c.call("Emulation.setDeviceMetricsOverride", width=W, height=H, deviceScaleFactor=1, mobile=(W < 800))
    c.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-color-scheme", "value": "dark" if DARK else "light"}])
    if INSETS:
        c.call("Emulation.setSafeAreaInsetsOverride", insets={"top": 47, "bottom": 34, "left": 0, "right": 0})
    c.go(BASE, ready=VIEW)
    c.sleep(800)
    # cold-load timing and CLS for the start screen
    nav = c.value("(()=>{const n=performance.getEntriesByType('navigation')[0];const p=performance.getEntriesByType('paint').find(x=>x.name==='first-contentful-paint');return {load:Math.round(n.loadEventEnd), dcl:Math.round(n.domContentLoadedEventEnd), fcp:p?Math.round(p.startTime):null, reqs:performance.getEntriesByType('resource').length}})()")
    RESULTS["_coldload"] = nav
    capture("01-welcome", full=True)
    for name, hp in (("02-privacy", "#/privacy"), ("03-disclaimer", "#/disclaimer"), ("04-save", "#/save"), ("05-w2", "#/w2"), ("06-notfound", "#/nope-xyz")):
        c.value(f"location.hash='{hp}'"); settle(); capture(name, full=True)
    # empty states: result and review and forms with no answers
    for name, hp in (("07-empty-review", "#/review"), ("08-empty-result", "#/result"), ("09-empty-forms", "#/forms")):
        c.value(f"location.hash='{hp}'"); settle(); c.sleep(600); capture(name, full=True)
    # interview walk
    c.value("location.hash='#/interview/status'"); settle()
    seen = 0; first_error_done = False
    while seen < 80:
        qid = (c.value("location.hash") or "").split("/")[-1].split("?")[0]
        if qid in ("review", "result", ""): break
        seen += 1
        keep = qid in ("status", "wages", "usDays", "accounts", "test", "stateNote", "lastState", "israeliTax") or seen == 1
        capture("10-q-" + qid, shot=keep, full=False)
        if qid == "wages" and not first_error_done:
            first_error_done = True
            c.value("(()=>{const i=document.getElementById('answer');i.value='abc';i.dispatchEvent(new Event('input',{bubbles:true}));document.querySelector('form.question').requestSubmit()})()")
            c.sleep(500)
            capture("11-error-wages", full=False, focus=False)
            c.value("document.getElementById('answer').value='';document.querySelector('form.question').requestSubmit()"); c.sleep(400)
            capture("11-error-wages-empty", shot=False, focus=False)
        if qid == "usDays":
            c.value("document.getElementById('cal-from').value='2026-03-02';document.getElementById('cal-to').value='2026-03-12';[...document.querySelectorAll('button')].find(b=>b.textContent=='Add these days').click()"); settle()
            capture("10-q-usDays-filled", shot=True, focus=False)
        elif qid == "accounts":
            c.value("[...document.querySelectorAll('button')].find(b=>b.textContent=='Add another account').click()"); settle()
            c.value("""(()=>{const s=(id,v)=>{const i=document.getElementById(id);i.value=v;i.dispatchEvent(new Event('input',{bubbles:true}))};s('acct0n','Example Bank');s('acct0m','18000')})()""")
            capture("10-q-accounts-filled", shot=True, focus=False)
        elif qid in ANSWERS:
            fill_members(c, qid, ANSWERS)
        c.value("document.querySelector('form.question').requestSubmit()"); settle()
    capture("12-review", full=True)
    c.value("location.hash='#/result'"); c.wait_for("(document.getElementById('view').innerText || '').includes('FBAR')", 60); settle(); c.sleep(500)
    capture("13-result", full=True)
    c.value("[...document.querySelectorAll('a')].find(a=>a.textContent=='Make my forms').click()"); settle()
    for _ in range(80):
        if c.value("!!document.querySelector('a[download]')"): break
        c.sleep(500)
    capture("14-forms", full=True)
    RESULTS["_walked"] = seen
finally:
    (OUT / f"{CFG}.json").write_text(json.dumps(RESULTS, indent=1))
    stop_chrome(chrome, prof, own); server.terminate()
print("done", CFG, len(RESULTS))
