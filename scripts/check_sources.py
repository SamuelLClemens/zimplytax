#!/usr/bin/env python3
"""Source register guard (ZT-HONEST). Run from anywhere: python3 scripts/check_sources.py

The rule: every tax figure the engine uses, and every tax figure the words print, has 3 or more
publishers, or the app says ESTIMATED. The failure that shipped: figures were counted as having
3 sources when all three were pages of one publisher (irs.gov), and some had no record at all.

Fails when:
  - a figure in site/data/tax-2026.json has no row in docs/source-register.json (or a row is stale)
  - a row has fewer than 3 publishers and no label, no checked derivation and no calendar reason
  - two publishers of one row share a host, or a label does not start with ESTIMATED in both languages
  - a derived figure is not what its row says it is
  - an amount, a date or a period in the words belongs to no row (the "For example" lines are invented)
  - the Hebrew words print other amounts than the English words
It counts records. It does not open the links: the read dates are in docs/tax-rules-2026.md 10.2.
"""
import json, re, sys
from pathlib import Path
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parent.parent
LABEL = "ESTIMATED"
MONTH = "January|February|March|April|May|June|July|August|September|October|November|December"
TOKENS = [re.compile(p) for p in (
    r"\$\d+(?:,\d{3})*(?:\.\d+)?",
    rf"(?:{MONTH}) \d{{1,2}}(?:, \d{{4}})?",
    r"\b(?!1 )\d+(?:,\d{3})* (?:years?|months?|days?|percent)\b",
    r"\d[\d.]*%",
    r"\b\d\.\d{2,}\b(?!%)",
    r"\b\d{5}-\d{4}\b",
)]
AMOUNT = re.compile(r"\$(\d+(?:,\d{3})*(?:\.\d+)?)|(\d+(?:,\d{3})*(?:\.\d+)?) (?:דולר|dollars)|\b(\d\.\d{2,})\b|\b(\d{5}-\d{4})\b")


def figure_paths(node, path=""):
    """Every { value, source } or { value, ... } group outside sourceStatus, plus the bracket tables."""
    if not isinstance(node, dict):
        return
    if path and ("value" in node or "brackets" in node or "bands" == path.rsplit(".", 1)[-1]):
        yield path
        return
    for k, v in node.items():
        if not path and k in ("sourceStatus", "taxYear"):
            continue
        here = f"{path}.{k}" if path else k
        if isinstance(v, dict):
            yield from figure_paths(v, here)
        elif isinstance(v, list) and k not in ("sources",):
            yield here
        elif isinstance(v, (int, float)) and not isinstance(v, bool):
            yield here


def amounts(words):
    """Dollar amounts, rates and postal codes of one text. Hebrew may write "10 dollars" for "$10"."""
    return sorted("".join(m) for m in AMOUNT.findall(words))


def value_at(figures, path):
    cur = figures
    for k in path.split("."):
        cur = cur[k]
    return cur["value"] if isinstance(cur, dict) and "value" in cur else cur


def site_of(url):
    """irs.gov for www.irs.gov and for apps.irs.gov: one publisher counts once."""
    parts = (urlsplit(url).hostname or "").split(".")
    keep = 3 if len(parts) > 2 and len(parts[-1]) == 2 and parts[-2] in ("com", "co", "org", "gov", "net") else 2
    return ".".join(parts[-keep:])


def check(register, figures, en, he):
    errs, need = [], register["minimumPublishers"]
    if need < 3:
        errs.append("minimumPublishers is below 3")
    seen, ids, owner = {}, set(), {}
    for r in register["rows"]:
        rid = r["id"]
        if rid in ids:
            errs.append(f"{rid}: row id used twice")
        ids.add(rid)
        for p in r.get("figures", []):
            if p in seen:
                errs.append(f"{rid}: {p} is already in row {seen[p]}")
            seen[p] = rid
        for tok in r.get("tokens", []):
            owner.setdefault(tok, []).append(r)
        for k in r.get("strings", []):
            if k not in en:
                errs.append(f"{rid}: no such words: {k}")
        sources = r.get("sources", {})
        hosts = [site_of(u) for u in sources.values()]
        for u in sources.values():
            if not u.startswith("https://"):
                errs.append(f"{rid}: not an https link: {u}")
        if len(set(hosts)) != len(hosts):
            errs.append(f"{rid}: two publishers share one site: {sorted(hosts)}")
        if len(set(hosts)) < need:
            why = [k for k in ("label", "labelInText", "derived", "calendar") if r.get(k)]
            if not why:
                errs.append(f"{rid}: {len(set(hosts))} publishers, {need} needed, and no label")
            if not r.get("reason"):
                errs.append(f"{rid}: fewer than {need} publishers and no reason")
            elif len(r["reason"].strip()) < 30:
                errs.append(f"{rid}: the reason is too short to be a plain reason")
        if r.get("label"):
            for lang, words in (("en", en), ("he", he)):
                if not words.get(r["label"], "").startswith(LABEL):
                    errs.append(f"{rid}: {lang} {r['label']} does not start with {LABEL}")
        if r.get("labelInText"):
            for lang, words in (("en", en), ("he", he)):
                for k, v in words.items():
                    if any(t in v for t in r["tokens"]):
                        beside = words.get(k.rsplit(".", 1)[0] + ".explain", "")
                        if LABEL not in (v if not k.endswith(".example") else beside):
                            errs.append(f"{rid}: {lang} {k} prints {r['tokens'][0]} without {LABEL}")
        if r.get("derived"):
            want = value_at(figures, r["derived"]["from"]) * r["derived"]["times"]
            for p in r["figures"]:
                if value_at(figures, p) != want:
                    errs.append(f"{rid}: {p} is {value_at(figures, p)}, the row says {want}")
    have = set(figure_paths(figures))
    errs += [f"{p}: figure without a row in docs/source-register.json" for p in sorted(have - set(seen))]
    errs += [f"{p}: row {seen[p]} names a figure that does not exist" for p in sorted(set(seen) - have)]
    for k, v in en.items():
        if not k.endswith(".example"):
            left = v
            for rx in TOKENS:
                for m in rx.finditer(left):
                    rows = owner.get(m.group(0), [])
                    if not any("strings" not in r or k in r["strings"] for r in rows):
                        errs.append(f"en {k}: {m.group(0)!r} belongs to no row")
        if amounts(v) != amounts(he.get(k, "")):
            errs.append(f"he {k}: amounts differ from the English words")
    return errs


def load(path):
    return json.loads((ROOT / path).read_text(encoding="utf-8"))


def inputs():
    return (load("docs/source-register.json"), load("site/data/tax-2026.json"),
            load("site/data/i18n/en.json"), load("site/data/i18n/he.json"))


if __name__ == "__main__":
    args = inputs()
    problems = check(*args)
    for p in problems:
        print("     " + p)
    print(("FAIL" if problems else "ok  ") + f" sources: {len(args[0]['rows'])} rows, "
          f"{len(set(figure_paths(args[1])))} figures, {len(problems)} problems")
    sys.exit(1 if problems else 0)
