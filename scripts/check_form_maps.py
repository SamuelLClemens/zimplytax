#!/usr/bin/env python3
"""Check (needs pypdf; runs in CI; exits 1 when a mapped field is not in the PDF; CHECK lines are advisory): for every mapped text field, the printed row text
left of the field must contain the line label the map claims (for example "24c" or "3 f").
Usage: python3 scripts/check_form_maps.py [repo_root]   (default: this repo; the root holds site/data/form-maps.json)"""
import json, re, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parent))
import pypdf, dump_pdf_fields as d

ROOT = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else Path(__file__).resolve().parent.parent
maps = json.loads((ROOT / "site/data/form-maps.json").read_text())
bad = checked = missing = 0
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
                if texts is None:
                    missing += 1
                    print(f"MISSING {fid} line {key} -> {leaf}: no such field in the PDF")
                label = m.get("labels", {}).get(key, key)   # when the printed row text is not the line number
                spaced = re.sub(r"(\d)([a-z])$", r"\1 \2", label)
                ok = texts and any(re.search(r"(?:^|\s)(?:%s|%s)(?:\s|$)" % (re.escape(label), re.escape(spaced)), t) for t in texts)
                if not ok:
                    bad += 1
                    print(f"CHECK {fid} line {key} -> {leaf}: row text '{(texts or ['?'])[0][-60:]}'")
# Words and dates (map "strings"): the field must exist in the PDF.
for fid, m in maps.items():
    if not isinstance(m, dict) or not m.get("strings"):
        continue
    names = {str(a.get_object().get("/T")) for page in pypdf.PdfReader(ROOT / "site" / m["file"]).pages for a in page.get("/Annots", []) if a.get_object().get("/T") is not None}
    for key, leaf in m["strings"].items():
        checked += 1
        if leaf not in names:
            missing += 1
            print(f"MISSING {fid} text {key} -> {leaf}: no such field in the PDF")
# Check boxes (map "boxes"): the field must be a button in the PDF, and the printed word beside it must be the
# answer the key claims (Yes or No to the right of a 8812 box; the category letter "d" to the left of the Form 1116 box).
BOX_TEXT = {("f1040s8", "No"): ("right", "No"), ("f1040s8", "Yes"): ("right", "Yes"), ("f1116", "generalCategory"): ("left", "d")}
for fid, m in maps.items():
    if not isinstance(m, dict) or not m.get("boxes"):
        continue
    r = pypdf.PdfReader(ROOT / "site" / m["file"])
    found = {}
    for page in r.pages:
        ws = d.words(page)
        for a in page.get("/Annots", []):
            a = a.get_object()
            if a.get("/Subtype") != "/Widget" or a.get("/FT") != "/Btn":
                continue
            parts, node = [], a
            while node is not None:
                if node.get("/T") is not None:
                    parts.append(str(node["/T"]))
                node = node["/Parent"].get_object() if "/Parent" in node else None
            name = ".".join(reversed(parts))
            x0, y0, x1, y1 = [float(v) for v in a["/Rect"]]
            yc = (y0 + y1) / 2
            row = [w for w in ws if abs(w[2] - yc) < 5]
            left = [w[0] for w in sorted((w for w in row if w[1] < x0), key=lambda w: w[1])]
            right = [w[0] for w in sorted((w for w in row if w[1] > x1), key=lambda w: w[1])]
            found[name] = (left, right)
    for key, leaf in m["boxes"].items():
        checked += 1
        hits = [n for n in found if n == leaf or n.endswith("." + leaf)]
        if len(hits) != 1:
            missing += 1
            print(f"MISSING {fid} box {key} -> {leaf}: {len(hits)} check boxes match in the PDF")
            continue
        left, right = found[hits[0]]
        for (f2, suffix), (side, word) in BOX_TEXT.items():
            if f2 == fid and key.endswith(suffix):
                got = [x.rstrip(".") for x in (right[:1] if side == "right" else left[-1:])]
                if got != [word]:
                    missing += 1
                    print(f"WRONG {fid} box {key} -> {leaf}: expected '{word}' on the {side}, found {got}")
print(f"{checked} mapped fields checked, {bad} to look at (advisory: row text is not always the line number), {missing} missing")
sys.exit(1 if missing else 0)
