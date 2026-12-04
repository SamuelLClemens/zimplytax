#!/usr/bin/env python3
"""Developer check (needs pypdf, not run in CI): for every mapped text field, the printed row text
left of the field must contain the line label the map claims (for example "24c" or "3 f").
Usage: python3 -I scripts/check_form_maps.py   from the repo root"""
import json, re, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import pypdf, dump_pdf_fields as d

ROOT = Path(__file__).resolve().parent.parent
maps = json.loads((ROOT / "site/data/form-maps.json").read_text())
bad = checked = 0
for fid, m in maps.items():
    if not isinstance(m, dict) or "file" not in m:
        continue
    r = pypdf.PdfReader(ROOT / "site" / m["file"])
    rows = {}
    for page in r.pages:
        ws = d.words(page)
        for a in page.get("/Annots", []):
            a = a.get_object()
            if a.get("/Subtype") != "/Widget" or a.get("/T") is None:
                continue
            x0, y0, x1, y1 = [float(v) for v in a["/Rect"]]
            yc = (y0 + y1) / 2
            toks = [w[0] for w in sorted((w for w in ws if abs(w[2] - yc) < 5 and w[1] < x0), key=lambda w: w[1])]
            rows.setdefault(str(a["/T"]), []).append(" ".join(toks))
    for key, names in {**m.get("text", {}), **m.get("decimal", {})}.items():
        for name in ([names] if isinstance(names, str) else names):
            for leaf in ([name] if isinstance(name, str) else name):
                texts = rows.get(leaf)
                checked += 1
                spaced = re.sub(r"(\d)([a-z])$", r"\1 \2", key)
                ok = texts and any(re.search(r"(?:^|\s)(?:%s|%s)(?:\s|$)" % (re.escape(key), re.escape(spaced)), t) for t in texts)
                if not ok:
                    bad += 1
                    print(f"CHECK {fid} line {key} -> {leaf}: row text '{(texts or ['?'])[0][-60:]}'")
print(f"{checked} mapped fields checked, {bad} to look at")
