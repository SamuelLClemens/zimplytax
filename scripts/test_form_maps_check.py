#!/usr/bin/env python3
"""Proof that scripts/check_form_maps.py fails on a broken map. Builds a scratch repo root whose map points
one field at a name that is not in the PDF (and one at a box that does not exist), and expects exit 1 with
MISSING lines; the untouched map must exit 0.
Usage: python3 scripts/test_form_maps_check.py   (needs pypdf)"""
import json, subprocess, sys, tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
CHECK = HERE / "check_form_maps.py"


def run(root):
    r = subprocess.run([sys.executable, str(CHECK), str(root)], capture_output=True, text=True)
    return r.returncode, r.stdout + r.stderr


def scratch(tmp, mutate):
    site = Path(tmp) / "site"
    (site / "data").mkdir(parents=True)
    (site / "forms").symlink_to(ROOT / "site" / "forms", target_is_directory=True)
    maps = json.loads((ROOT / "site/data/form-maps.json").read_text())
    mutate(maps)
    (site / "data" / "form-maps.json").write_text(json.dumps(maps))
    return Path(tmp)


def break_text(maps):
    first = next(iter(maps["f1040"]["text"]))
    maps["f1040"]["text"][first] = "f9_999[0]"


def break_string(maps):
    for m in maps.values():
        if isinstance(m, dict) and m.get("strings"):
            k = next(iter(m["strings"]))
            m["strings"][k] = "no_such_field[0]"
            return
    raise SystemExit("FAIL no map has strings to break")


def break_box(maps):
    for m in maps.values():
        if isinstance(m, dict) and m.get("boxes"):
            k = next(iter(m["boxes"]))
            m["boxes"][k] = "no_such_box[0]"
            return
    raise SystemExit("FAIL no map has boxes to break")


bad = 0
with tempfile.TemporaryDirectory() as t:
    code, out = run(scratch(t, lambda m: None))
    ok = code == 0
    print(("ok  " if ok else "FAIL"), "untouched map passes (exit %d)" % code)
    bad += not ok
for name, fn in (("text field not in the PDF", break_text), ("word field not in the PDF", break_string), ("check box not in the PDF", break_box)):
    with tempfile.TemporaryDirectory() as t:
        code, out = run(scratch(t, fn))
        ok = code == 1 and "MISSING" in out
        print(("ok  " if ok else "FAIL"), name, "fails the check (exit %d)" % code)
        bad += not ok
sys.exit(1 if bad else 0)
