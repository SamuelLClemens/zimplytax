"""Guards for the words of the page (slice ZT-A2).

check_strings: no user-facing text sits in JavaScript. Words live in site/data/i18n/<lang>.json.
  A string literal in site/js that looks like prose (a capitalised word, or two or more words) is a failure,
  unless it is on the narrow allowlist below, each entry with its reason.
check_i18n_parity: en.json and he.json have exactly the same keys, the same {placeholders} per key, no empty
  value, no em dash, no English date in another language; every key used by t("...") in the code exists.
Run through scripts/check.py (and alone: python3 scripts/check_i18n.py).
"""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
JS = ROOT / "site" / "js"
I18N = ROOT / "site" / "data" / "i18n"
LANGS = ["en", "he"]

# Files that hold no page words by design. Reason on each line.
SKIP_FILES = {
    "site/js/lib/vault.js": "Error messages for developers only: the save screen shows save.err.<code> and never err.message",
    "site/js/lib/crypto.js": "same: developer Error messages, shown through the code only",
    "site/js/lib/idb.js": "same: developer Error messages, shown through the code only",
    "site/js/forms/f2555-text.js": "words written into the official IRS PDF form: English in every language, never shown as page text",
}
# A literal is allowed when it is exactly one of these. Reason on each line.
ALLOW_LITERALS = {
    "recognizing text": "a status code from the picture reader, compared and never shown",
    ": first band must start at 0 with base 0": "bracket-table self-check message for developers (checkBrackets), never shown",
    " is ": "part of the same checkBrackets developer message",
    " in the map of ": "part of a developer Error text for a broken form map, never shown",
}
# A literal that is the argument of one of these calls is a developer message that never reaches the screen.
DEV_CALLS = ("new Error(", "new TypeError(", "new RangeError(", "new SyntaxError(", "new VaultError(", "console.", "throw ")

# Prose: a capitalised plain word or sentence ("Yes", "Next", "Please type..."), or words with a stop word between them.
PROSE = re.compile(r"^[A-Z][a-z]{2,}[a-z ,.'!?:()$0-9-]*$|^(?=.* ).*\b(?i:the|of|in|to|is|and|you|your|not|for|or|this|that|with)\b")


def literals(src):
    """Yield (line, text, before) for every string literal; template literals give their fixed parts. Comments and regex literals are skipped."""
    i, n, line = 0, len(src), 1
    last_sig = ""   # last significant character, to tell a regex from a division
    while i < n:
        c = src[i]
        if c == "\n":
            line += 1; i += 1; continue
        if c in " \t\r":
            i += 1; continue
        if src.startswith("//", i):
            while i < n and src[i] != "\n": i += 1
            continue
        if src.startswith("/*", i):
            j = src.index("*/", i + 2); line += src.count("\n", i, j); i = j + 2; continue
        if c in "\"'":
            j = i + 1; buf = []
            while j < n and src[j] != c:
                if src[j] == "\\": buf.append(src[j:j + 2]); j += 2; continue
                buf.append(src[j]); j += 1
            yield line, "".join(buf), src[src.rfind("\n", 0, i) + 1:i]
            i = j + 1; last_sig = c; continue
        if c == "`":
            j = i + 1; buf = []; depth = 0; start_line = line
            while j < n:
                if src[j] == "\\": buf.append(src[j:j + 2]); j += 2; continue
                if depth == 0 and src[j] == "`": break
                if src.startswith("${", j) and depth == 0:
                    yield start_line, "".join(buf), src[src.rfind("\n", 0, i) + 1:i]; buf = []; depth = 1; j += 2; continue
                if depth:
                    if src[j] == "{": depth += 1
                    elif src[j] == "}":
                        depth -= 1
                        if depth == 0: j += 1; continue
                    # nested strings inside ${} are scanned below by the main loop only when depth == 0; keep simple
                else:
                    buf.append(src[j])
                if src[j] == "\n": line += 1
                j += 1
            yield start_line, "".join(buf), src[src.rfind("\n", 0, i) + 1:i]
            i = j + 1; last_sig = "`"; continue
        if c == "/" and (last_sig == "" or last_sig in "(,=:[!&|?{};" ):
            j = i + 1; in_class = False
            while j < n and src[j] != "\n":
                if src[j] == "\\": j += 2; continue
                if src[j] == "[": in_class = True
                elif src[j] == "]": in_class = False
                elif src[j] == "/" and not in_class: break
                j += 1
            i = j + 1; last_sig = ")"; continue
        last_sig = c
        i += 1


def check_strings():
    errs = []
    for f in sorted(JS.rglob("*.js")):
        r = str(f.relative_to(ROOT))
        if "/vendor/" in r or r in SKIP_FILES:
            continue
        for line, text, before in literals(f.read_text()):
            if not PROSE.search(text) or text in ALLOW_LITERALS:
                continue
            if any(d in before for d in DEV_CALLS) or "Error(" in before:
                continue
            if re.match(r"^\s*(import|export)\b.*from\s*$", before[-40:]) or text.endswith((".js", ".json", ".svg", ".css", ".png")):
                continue
            errs.append(f"{r}:{line}: text in code: {text[:70]!r}")
    return errs


def _load(lang):
    return json.loads((I18N / f"{lang}.json").read_text(encoding="utf-8"))


def _holes(v):
    return set(re.findall(r"\{(\w+)\}", v))


def check_i18n_parity():
    errs = []
    data = {}
    for lang in LANGS:
        p = I18N / f"{lang}.json"
        if not p.is_file():
            errs.append(f"site/data/i18n/{lang}.json: missing"); continue
        data[lang] = _load(lang)
    if "en" not in data:
        return errs
    en = data["en"]
    for lang, d in data.items():
        for k, v in d.items():
            if not isinstance(v, str) or (not v.strip() and data["en"].get(k, "x") != ""):
                errs.append(f"{lang}.json: {k}: empty or not text")
            if chr(0x2014) in str(v):
                errs.append(f"{lang}.json: {k}: em dash")
        if lang == "en":
            continue
        for k, v in d.items():   # a date such as "June 15, 2027" inside Hebrew text reads backwards (ZT-FIT)
            if re.search(r"\b(?:January|February|March|April|May|June|July|August|September|October|November|December) \d", str(v)):
                errs.append(f"{lang}.json: {k}: an English date; write the day, the month name and the year in this language")
        for k in sorted(set(en) - set(d)):
            errs.append(f"{lang}.json: missing key {k}")
        for k in sorted(set(d) - set(en)):
            errs.append(f"{lang}.json: extra key {k}")
        for k in sorted(set(en) & set(d)):
            if _holes(en[k]) != _holes(d[k]):
                errs.append(f"{lang}.json: {k}: placeholders {sorted(_holes(d[k]))} differ from en {sorted(_holes(en[k]))}")
    # keys the code asks for must exist
    used, prefixes = set(), set()
    for f in sorted(JS.rglob("*.js")):
        if "/vendor/" in str(f):
            continue
        text = f.read_text()
        if f.name != "i18n.js":
            used |= {k for k in re.findall(r"""\bt\(\s*["']([\w.]+)["']""", text) if not k.endswith(".")}
        if f.name != "i18n.js":
            prefixes |= set(re.findall(r"""\bt\(\s*["']([\w.]+\.)["']\s*\+""", text))
    for k in sorted(used - set(en)):
        errs.append(f"code asks for {k}, not in en.json")
    for p in sorted(prefixes):
        if not any(k.startswith(p) for k in en):
            errs.append(f"code builds keys from {p}, no such key in en.json")
    return errs


if __name__ == "__main__":
    bad = 0
    for name, fn in (("strings", check_strings), ("i18n-parity", check_i18n_parity)):
        e = fn(); print(("FAIL " if e else "ok   ") + name)
        for x in e[:400]: print("     " + x)
        bad += bool(e)
    sys.exit(1 if bad else 0)
