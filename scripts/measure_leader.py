"""ZT-M4 (C12): read ten numbers from the first screen of a page at 375 px, the same way for any URL.
Used for the side-by-side of ZimplyTax (local server) and a leader's public landing page.
It opens only the one URL given, never signs in, never types, never bypasses a bot check (it reports one).
Usage: python3 -I scripts/measure_leader.py URL OUT_PREFIX     (needs the tool sandbox off)
Writes OUT_PREFIX.json and OUT_PREFIX.png."""
import json, sys, time, urllib.parse
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from cdp import start_chrome, stop_chrome, shot

URL, PREFIX = sys.argv[1], Path(sys.argv[2])
PREFIX.parent.mkdir(parents=True, exist_ok=True)
page_host = urllib.parse.urlparse(URL).hostname

JS = r"""
(() => {
  const vw = innerWidth, vh = innerHeight;
  const lum = (c) => { const f = v => { v/=255; return v<=0.03928 ? v/12.92 : Math.pow((v+0.055)/1.055, 2.4); };
    return 0.2126*f(c[0]) + 0.7152*f(c[1]) + 0.0722*f(c[2]); };
  const cv = document.createElement('canvas'); cv.width = cv.height = 1; const cx = cv.getContext('2d', {willReadFrequently: true});
  // any CSS colour (rgb, oklch, color()) is normalised through a canvas pixel
  const parse = (s) => { if (!s || s === 'transparent') return null; cx.clearRect(0,0,1,1); cx.fillStyle = '#000'; cx.fillStyle = s;
    cx.fillRect(0,0,1,1); const d = cx.getImageData(0,0,1,1).data; const m = s.match(/rgba\([^)]*,\s*([\d.]+)\)/);
    return {c: [d[0], d[1], d[2]], a: /^rgba?\(/.test(s) ? (m ? Number(m[1]) : 1) : d[3]/255}; };
  const bgOf = (el) => { for (let e = el; e; e = e.parentElement) { const p = parse(getComputedStyle(e).backgroundColor);
    if (p && p.a > 0.5) return p.c; } return [255,255,255]; };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05); };
  const vis = (el) => { const r = el.getBoundingClientRect(); const s = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && s.visibility !== 'hidden' && s.display !== 'none' && r.top < vh && r.bottom > 0 && r.right > 0 && r.left < vw; };
  const text = document.body ? document.body.innerText : '';
  const clickable = [...document.querySelectorAll('a[href], button')].filter(vis);
  const anyClickable = [...document.querySelectorAll('a[href], button')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; });
  // primary action: the first button in page order that has its own filled background and is at least 150 x 40 px
  let best = null, bestArea = 0;
  for (const el of anyClickable) {
    const s = getComputedStyle(el); const p = parse(s.backgroundColor);
    const grad = s.backgroundImage && s.backgroundImage !== 'none';
    if ((!p || p.a < 0.5) && !grad) continue;
    const r = el.getBoundingClientRect(); const area = r.width * r.height;
    if (r.height >= 40 && r.width >= 150 && area > 0) { best = el; break; }
  }
  const out = {vw, vh, scrollWidth: document.documentElement.scrollWidth, scrollHeight: document.documentElement.scrollHeight,
    title: document.title, h1: (document.querySelector('h1') || {}).textContent || null};
  const h1 = document.querySelector('h1');
  out.h1FontPx = h1 ? parseFloat(getComputedStyle(h1).fontSize) : null;
  out.bodyFontPx = parseFloat(getComputedStyle(document.body).fontSize);
  // words in the first screen: text nodes whose box starts inside the viewport
  let words = 0; const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = walker.nextNode());) { const t = n.textContent.trim(); if (!t) continue;
    const pe = n.parentElement; if (!pe || ['SCRIPT','STYLE','NOSCRIPT'].includes(pe.tagName)) continue;
    const rg = document.createRange(); rg.selectNodeContents(n); const r = rg.getBoundingClientRect();
    if (r.width > 0 && r.top < vh && r.bottom > 0 && getComputedStyle(pe).visibility !== 'hidden') words += t.split(/\s+/).length; }
  out.wordsFirstScreen = words;
  out.clickablesFirstScreen = clickable.length;
  if (best) { const r = best.getBoundingClientRect(); const s = getComputedStyle(best);
    const fg = parse(s.color).c, pb = parse(s.backgroundColor);
    // a gradient button: read the colour of its first stop as the background
    const gm = (s.backgroundImage || '').match(/(rgba?|oklch|color)\([^)]+\)/); const bg = (pb && pb.a >= 0.5) ? pb.c : (gm ? parse(gm[0]).c : bgOf(best));
    out.primary = {topPx: Math.round(r.top + scrollY), bottomPx: Math.round(r.bottom + scrollY), aboveTheFold: (r.bottom <= vh), label: best.textContent.trim().slice(0, 60), heightPx: Math.round(r.height), widthPx: Math.round(r.width),
      contrast: Math.round(ratio(fg, bg) * 100) / 100, fontPx: parseFloat(s.fontSize)}; }
  // all clickables below 44 px tall in the first screen
  const small = clickable.filter(e => e.getBoundingClientRect().height < 44);
  out.smallTargets = small.length; out.smallTargetLabels = small.map(e => e.textContent.trim().slice(0, 40));
  // body text contrast (the body element, on its real background)
  const bt = parse(getComputedStyle(document.body).color);
  out.bodyContrast = bt ? Math.round(ratio(bt.c, bgOf(document.body)) * 100) / 100 : null;
  const fams = new Set(); const all = [...document.querySelectorAll('body *')].filter(vis).slice(0, 400);
  for (const e of all) fams.add(getComputedStyle(e).fontFamily.split(',')[0].replace(/["']/g, '').trim());
  out.fontFamiliesFirstScreen = [...fams];
  out.botCheckSeen = /(verify you are human|checking your browser|just a moment|captcha|access denied|are you a robot)/i.test(text);
  return JSON.stringify(out);
})()
"""

chrome, prof, own, c = start_chrome(extra=["--disable-background-networking", "--disable-component-update", "--no-pings"])
res = {"url": URL}
try:
    c.call("Runtime.enable"); c.call("Page.enable"); c.call("Network.enable")
    c.call("Emulation.setDeviceMetricsOverride", width=375, height=812, deviceScaleFactor=1, mobile=True)
    hosts, count = {}, 0
    t0 = time.time()
    c.call("Page.navigate", url=URL)
    # wait for load, then settle
    deadline = time.time() + 45
    while time.time() < deadline:
        if c.value("document.readyState") == "complete":
            break
        time.sleep(0.2)
    res["loadMs"] = round((time.time() - t0) * 1000)
    c.sleep(3000)
    for ev in c.events:
        if ev.get("method") == "Network.requestWillBeSent":
            h = urllib.parse.urlparse(ev["params"]["request"]["url"]).hostname
            if h:
                hosts[h] = hosts.get(h, 0) + 1
    res["requests"] = sum(hosts.values())
    res["hosts"] = hosts
    res["thirdPartyHosts"] = sorted(h for h in hosts if h != page_host and not h.endswith("." + page_host.split(".", 1)[-1]))
    res["page"] = json.loads(c.value(JS))
    shot(c, Path(str(PREFIX) + ".png"), 375, 812)
finally:
    stop_chrome(chrome, prof, own)
Path(str(PREFIX) + ".json").write_text(json.dumps(res, indent=1))
print(json.dumps(res, indent=1))
