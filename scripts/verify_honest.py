"""ZT-HONEST proof: what the app says about progress, the result and its certainty is true and readable.
Two invented persons (a full year in Israel; moved to Israel on June 30) answer every question, at 375 and 1440 px in
English and at 375 px in Hebrew. Checks: the same "of 5" on every page, the part and the bar never go back; each reason
once on the result, with a working link to the period question; a tie is said as "the same amount"; the result is calm
(no confetti, the guide stands still in its band, register B); the coral frame only for things to do or check; readable colours in
light and dark; no sideways scroll; taps 44 px. Screenshots of the result in light and dark.
PR 136 recheck: a way that leaves out the alternative minimum tax says so on its card (and only such a way); zero pay
carries the stock option warning; on a phone the forms page says the amount to pay right under the warnings.
Usage: python3 -I scripts/verify_honest.py <site_dir> <out_dir>   (needs the tool sandbox off)"""
import base64, json, re, subprocess, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
from cdp import start_chrome, stop_chrome, shot, free_port, wait_http, fill_members

ROOT = Path(__file__).resolve().parent.parent
SITE, OUT = Path(sys.argv[1]), Path(sys.argv[2])
OUT.mkdir(parents=True, exist_ok=True)
WORDS = {l: json.loads((SITE / "data" / "i18n" / f"{l}.json").read_text(encoding="utf-8")) for l in ("en", "he")}
port = free_port()
BASE = f"http://127.0.0.1:{port}/"
server = subprocess.Popen([sys.executable, "-I", str(ROOT / "scripts" / "headers_server.py"), str(port), str(SITE)],
                          stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
results = []
def ok(name, cond, detail=""):
    results.append((name, bool(cond), detail))

FULL = {"status": "single", "taxpayerAge65": "no", "taxpayerBlind": "no", "canBeClaimedAsDependent": "no", "qualifyingChildren": "0",
        "otherDependents": "0", "wages": "120000", "federalWithholding": "5000", "socialSecurityTaxWithheld": "7440", "medicareTaxWithheld": "1740",
        "medicareWages": "120000", "qualifiedTipsOrOvertime": "no", "taxableInterest": "0", "estimatedTaxPayments": "0", "otherIncome": "no", "taxHomeForeign": "yes",
        "citizenship": "citizen", "test": "bfr", "qualifyingDays": "365", "travelDaysLost": "0", "totalWorkdays": "250", "usWorkdays": "0",
        "claimHousing": "no", "israeliTax": "0", "ftcCarryover": "0", "foreignTrust": "no", "lastState": "other"}
PART = {**FULL, "wages": "80000", "medicareWages": "80000", "socialSecurityTaxWithheld": "4960", "medicareTaxWithheld": "1160", "federalWithholding": "9000",
        "test": "ppt", "periodChoice": "calendar", "usWorkdays": "125"}
PEOPLE = {"full-year": (FULL, None), "part-year": (PART, ("2026-01-01", "2026-06-29"))}

VIEW = "!!document.querySelector('#view h1, #view h2')"
STATE = """(() => {
  const all = (s) => [...document.querySelectorAll('#view ' + s)];
  const rgb = (s) => (s.match(/[\\d.]+/g) || []).map(Number);
  const lum = (c) => { const f = c.slice(0, 3).map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * f[0] + 0.7152 * f[1] + 0.0722 * f[2]; };
  const back = (e) => { for (; e; e = e.parentElement) { const c = rgb(getComputedStyle(e).backgroundColor); if (c.length === 3 || c[3] > 0) return c; } return [255, 255, 255]; };
  const fade = (e) => { let o = 1; for (; e; e = e.parentElement) o *= Number(getComputedStyle(e).opacity); return o; };
  const ratio = (e) => { const b = back(e), o = fade(e), f = rgb(getComputedStyle(e).color).slice(0, 3).map((v, i) => v * o + b[i] * (1 - o)); const [x, y] = [lum(f), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const probe = document.createElement('i'); document.body.append(probe);
  const token = (n) => { probe.style.color = 'var(' + n + ')'; return getComputedStyle(probe).color; };
  const coral = token('--coral'), sky = token('--sky'); probe.remove();
  return JSON.stringify({
    cards: all('.opt').map((e) => ({ off: e.classList.contains('off'), names: [...e.querySelectorAll('strong')].map((s) => s.textContent), why: [...e.querySelectorAll('.why')].map((s) => s.textContent), link: e.querySelector('a') && e.querySelector('a').getAttribute('href') })),
    low: all('.opt strong, .opt .why, .opt .opt-missing, .opt .amt, .opt a, .note-box p, .alert-box p, .best-way').filter((e) => ratio(e) < 4.5).map((e) => e.textContent.slice(0, 30) + ' ' + ratio(e).toFixed(2)),
    alerts: all('.alert-box').map((e) => ({ t: e.innerText.slice(0, 60), right: getComputedStyle(e).borderTopColor === coral })),
    notes: all('.note-box:not(.stop-box)').map((e) => ({ t: e.innerText.slice(0, 60), right: getComputedStyle(e).borderTopColor === sky })),
    text: document.getElementById('view').innerText, sw: document.documentElement.scrollWidth,
    small: all('a, button, input:not([type=radio]), label.choice').filter((e) => e.offsetParent && !e.closest('.cal-grid')).map((e) => [(e.textContent || e.id).trim().slice(0, 24), e.getBoundingClientRect()]).filter((x) => x[1].height < 44 || x[1].width < 44).map((x) => x[0] + ' ' + Math.round(x[1].width) + 'x' + Math.round(x[1].height)) });
})()"""
PARTY = """(() => { const s = document.querySelector('#view .stage'), b = s && s.getBoundingClientRect(), h = document.querySelector('#view h1').getBoundingClientRect();
  return JSON.stringify({ pieces: document.querySelectorAll('.confetti i').length, inBand: document.querySelectorAll('.stage .confetti i').length,
    clip: s ? getComputedStyle(s).overflowY : '', words: s ? s.innerText.trim() : '', apart: !!b && (b.bottom <= h.top + 1 || b.top >= h.bottom - 1) }); })()"""

wait_http(BASE)
chrome, prof, own, c = start_chrome(extra=["--disable-background-networking", "--disable-component-update", "--no-pings"])
def settle():
    c.wait_for(VIEW + " && document.getElementById('view').dataset.route === location.hash", 30)
    c.value("new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))", wait=True)

def walk(name, answers, stay, lang, tag):
    """Answer every page; return (text, value, max) of the progress row on each one."""
    seen = []
    for _ in range(60):
        h = c.value("location.hash")
        if h == "#/review":
            return seen
        qid = h.split("?")[0].split("/")[-1]
        qid = "status" if qid == "interview" else qid
        seen.append(json.loads(c.value("""(() => { const p = document.querySelector('#view progress'), s = document.querySelector('.progress-row span');
          return JSON.stringify([s ? s.textContent : '', p ? p.value : -1, p ? p.max : -1, location.hash]); })()""")))
        if qid == "usDays" and stay:
            c.value(f"document.getElementById('cal-from').value='{stay[0]}';document.getElementById('cal-to').value='{stay[1]}';"
                    f"[...document.querySelectorAll('button')].find(b=>b.textContent==={json.dumps(WORDS[lang][ADD])}).click()")
            settle()
        fill_members(c, qid, answers)
        c.value("document.querySelector('form.question').requestSubmit()"); settle()
        if c.value("location.hash") == h:
            ok(f"{tag}: page {qid} accepts its answers", False, c.value("(document.querySelector('.error:not(:empty), [id^=answer-error]:not(:empty)') || {}).textContent"))
            return seen
    return seen

ADD = next(k for k, v in WORDS["en"].items() if v == "Add these days")

# PR 136 recheck. Typed as the interview stores them, so set straight into the answers.
OWES = {"status": "single", "taxpayerAge65": False, "taxpayerBlind": False, "canBeClaimedAsDependent": False, "qualifyingChildren": 0,
        "otherDependents": 0, "wages": 200000, "federalWithholding": 0, "socialSecurityTaxWithheld": 11439, "medicareTaxWithheld": 2900,
        "medicareWages": 200000, "qualifiedTipsOrOvertime": False, "taxableInterest": 0, "estimatedTaxPayments": 0, "otherIncome": True, "otherIncomeKinds": ["dividends"],
        "taxHomeForeign": True, "citizenship": "citizen", "test": "bfr", "qualifyingDays": 365, "travelDaysLost": 0, "totalWorkdays": 250,
        "usWorkdays": 0, "claimHousing": False, "israeliTax": 0, "ftcCarryover": 0, "foreignTrust": False, "lastState": "other",
        "usDays": [], "accounts": []}
# The foreign tax credit way alone lacks the figure (a carryover); the other two ways have it.
MIXED = {**OWES, "wages": 150000, "medicareWages": 150000, "federalWithholding": 30000, "otherIncome": False, "israeliTax": 7500, "ftcCarryover": 60000}
ZERO = {**OWES, "wages": 0, "medicareWages": 0, "socialSecurityTaxWithheld": 0, "medicareTaxWithheld": 0, "otherIncome": False}
RECHECK = """(() => { const q = (s) => document.querySelector('#view ' + s), r = (s) => q(s) && q(s).getBoundingClientRect();
  const top = q('.owe-top'), shown = !!top && getComputedStyle(top).display !== 'none', head = [...document.querySelectorAll('#view h2')].find((e) => e.textContent.includes('$'));
  return JSON.stringify({ missing: [...document.querySelectorAll('#view .opt')].map((e) => [...e.querySelectorAll('.opt-missing')].map((m) => m.textContent).join()),
    warned: !!q('[data-box=total]'), shown, text: shown ? top.textContent : '', head: head ? head.textContent : '',
    above: shown && r('[data-box=stop]') ? Math.round(r('.owe-top').top - r('[data-box=stop]').bottom) : null,
    below: shown && r('[data-box=total]') ? Math.round(r('[data-box=total]').top - r('.owe-top').bottom) : null,
    sw: document.documentElement.scrollWidth }); })()"""

def recheck():
    for w, hgt, mobile, lang in ((375, 812, True, "en"), (1440, 900, False, "en"), (375, 812, True, "he")):
        c.call("Emulation.setDeviceMetricsOverride", width=w, height=hgt, deviceScaleFactor=1, mobile=mobile)
        words = WORDS[lang]
        for name, answers in (("owes", OWES), ("mixed", MIXED), ("zero", ZERO)):
            tag = f"recheck {name} {lang} {w}"
            c.go(BASE + f"?lang={lang}&p=recheck-{name}{w}", ready=VIEW); settle()
            c.value(f"(async () => {{ const a = await import('./js/lib/answers.js'); await a.loadGraph(); for (const [k, v] of Object.entries({json.dumps(answers)})) a.setAnswer(k, v); return 1; }})()", wait=True)
            c.value("location.hash='#/result'"); settle(); c.wait_for("!!document.querySelector('#view .opt')", 30)
            p = json.loads(c.value(RECHECK))
            line = words["result.optNoAmt"]
            want = {"owes": [line] * 3, "mixed": [line, "", ""], "zero": [""] * 3}[name]
            ok(f"{tag}: exactly the ways without the minimum tax say so", p["missing"] == want and p["sw"] <= w, p)
            if name == "zero":
                ok(f"{tag}: the result carries the stock option warning", p["warned"], p)
            shot(c, OUT / f"recheck-result-{name}-{lang}-{w}.png", w, hgt)
            c.value("location.hash='#/forms'"); settle()
            p = json.loads(c.value(RECHECK))
            if name == "zero":
                ok(f"{tag}: the forms page carries the stock option warning", p["warned"], p)
            if name != "owes":
                ok(f"{tag}: no amount line where nothing is owed", not p["shown"] and p["sw"] <= w, p)
            elif mobile:
                amount = re.search(r"\$[\d,]+", p["head"]).group(0)
                ok(f"{tag}: the amount to pay is right under the warnings", p["shown"] and p["text"] == words["result.owe"].replace("{amount}", amount)
                   and 0 <= p["above"] <= 60 and 0 <= p["below"] <= 60 and p["sw"] <= w, p)
                c.value("document.querySelector('#view .owe-top').scrollIntoView({block: 'center'})")
                shot_at = c.value("window.scrollY")
                png = c.call("Page.captureScreenshot", format="png", captureBeyondViewport=True, clip={"x": 0, "y": shot_at, "width": w, "height": hgt, "scale": 1})["data"]
                (OUT / f"recheck-forms-{lang}-{w}.png").write_bytes(base64.b64decode(png))
            else:
                ok(f"{tag}: the wide page keeps one amount, in the right column", not p["shown"] and "$" in p["head"], p)
try:
    for m in ("Runtime", "Log", "Page", "Network"):
        c.call(m + ".enable")
    for w, hgt, mobile, lang in ((375, 812, True, "en"), (1440, 900, False, "en"), (375, 812, True, "he")):
        c.call("Emulation.setDeviceMetricsOverride", width=w, height=hgt, deviceScaleFactor=1, mobile=mobile)
        for name, (answers, stay) in PEOPLE.items():
            tag = f"{name} {lang} {w}"
            words = WORDS[lang]
            c.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-color-scheme", "value": "light"}])
            c.go(BASE + f"?lang={lang}&p={name}#/interview", ready=VIEW); settle()
            seen = walk(name, answers, stay, lang, tag)
            ok(f"{tag}: reached the review", c.value("location.hash") == "#/review", c.value("location.hash"))
            pattern = re.escape(words["interview.progressText"]).replace(r"\{index\}", r"(\d+)").replace(r"\{total\}", r"(\d+)")
            hits = [re.fullmatch(pattern, s[0]) for s in seen]
            ok(f"{tag}: progress words on all {len(seen)} pages", len(seen) > 10 and all(hits), [s for s, m in zip(seen, hits) if not m][:3])
            pairs = [(int(m.group(1)), int(m.group(2))) for m in hits if m]
            ok(f"{tag}: the total is 5 on every page", pairs and {p[1] for p in pairs} == {5}, pairs)
            ok(f"{tag}: the part starts at 1, ends at 5, never goes back", pairs and pairs[0][0] == 1 and pairs[-1][0] == 5 and pairs == sorted(pairs), pairs)
            bar = [s[1] / s[2] for s in seen]
            ok(f"{tag}: the bar never goes back and is not full before the end", bar == sorted(bar) and 0 <= bar[0] and bar[-1] <= 1, bar)

            c.value("location.hash='#/result'"); settle()
            c.wait_for("!!document.querySelector('#view .opt')", 30)
            p = json.loads(c.value(PARTY))
            ok(f"{tag}: the result is calm: no confetti, the guide stands still", p["pieces"] == 0 and p["inBand"] == 0 and c.value("getComputedStyle(document.querySelector('#view .stage img.guide')).animationName") == "none", p)
            ok(f"{tag}: the band holds no words and does not touch the heading", p["clip"] in ("hidden", "clip") and not p["words"] and p["apart"], p)
            shot(c, OUT / f"party-{name}-{lang}-{w}.png", w, hgt)
            c.value("location.hash='#/review'"); settle()
            ok(f"{tag}: no confetti on the next screen", c.value("document.querySelectorAll('.confetti').length") == 0)
            c.value("location.hash='#/result'"); settle(); c.wait_for("!!document.querySelector('#view .opt')", 30)
            for scheme in ("light", "dark"):
                c.call("Emulation.setEmulatedMedia", features=[{"name": "prefers-color-scheme", "value": scheme}]); settle(); c.sleep(400)
                s = json.loads(c.value(STATE))
                ok(f"{tag} {scheme}: words on the result reach 4.5 to 1", not s["low"], s["low"])
                ok(f"{tag} {scheme}: coral and sky frames on the right boxes", s["notes"] and all(b["right"] for b in s["notes"] + s["alerts"]), s["notes"] + s["alerts"])
                ok(f"{tag} {scheme}: no sideways scroll", s["sw"] <= w, s["sw"])
                ok(f"{tag} {scheme}: taps 44 px or more", not s["small"], s["small"])
                full = max(hgt, c.value("document.documentElement.scrollHeight"))
                c.call("Emulation.setDeviceMetricsOverride", width=w, height=full, deviceScaleFactor=1, mobile=mobile); settle()
                shot(c, OUT / f"result-{name}-{lang}-{w}-{scheme}.png", w, full)
                c.call("Emulation.setDeviceMetricsOverride", width=w, height=hgt, deviceScaleFactor=1, mobile=mobile)
            whys = [x for card in s["cards"] for x in card["why"]]
            ok(f"{tag}: each reason is said once", len(whys) == len(set(whys)), whys)
            ok(f"{tag}: every way is named once", len({n for k in s["cards"] for n in k["names"]}) == sum(len(k["names"]) for k in s["cards"]) == 3, s["cards"])
            ok(f"{tag}: coral only for the FBAR and things to check", all(words["result.fbarTitle"] in b["t"] or words["result.look"] in b["t"] for b in s["alerts"]), s["alerts"])
            if name == "part-year":
                off = [k for k in s["cards"] if k["off"]]
                ok(f"{tag}: the ways that need the test share one card with a link", len(off) == 1 and len(off[0]["names"]) >= 2 and off[0]["link"] == "#/interview/periodChoice?edit=1", off)
                if off and off[0]["link"]:
                    c.value("document.querySelector('#view .opt.off a').click()"); settle()
                    ok(f"{tag}: the link opens the period question", "periodChoice" in c.value("location.hash") and c.value("!!document.querySelector('form.question')"))
            if name == "full-year":
                tail = words["explain.same"].replace("{label}", "").strip()
                ok(f"{tag}: a tie is said as the same amount", tail in s["text"], s["text"][-900:])
            if lang == "en":
                ok(f"{tag}: no way is called worse by $0", not re.search(r"\$0 (?:less|more|worse)", s["text"]), s["text"][-900:])
    recheck()
    bad = [e for e in c.events if e.get("method") == "Runtime.exceptionThrown" or (e.get("method") == "Log.entryAdded" and e["params"]["entry"]["level"] == "error")]
    ok("no console errors", not bad, str(bad)[:300])
    urls = {e["params"]["request"]["url"] for e in c.events if e.get("method") == "Network.requestWillBeSent"}
    ok("every request is same-origin", urls and not [u for u in urls if u.startswith("http") and not u.startswith(BASE)])
finally:
    stop_chrome(chrome, prof, own)
    server.terminate()

failed = 0
for name, good, detail in results:
    print(("PASS " if good else "FAIL ") + name + ("" if good else f"  [{detail}]"))
    failed += not good
print("ALL PASS" if not failed else f"{failed} FAILED")
sys.exit(1 if failed else 0)
