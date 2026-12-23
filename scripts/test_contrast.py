#!/usr/bin/env python3
"""Contrast guard: computes WCAG ratios from css/tokens.css for light and dark.
Text pairs need 4.5:1, control borders and focus ring need 3:1 (WCAG 1.4.3, 1.4.11).
Also checks that form control rules use --control-border, not the decorative --line."""
import re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent / "site" / "css"


def lum(h):
    h = h.lstrip("#")
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    c = [x / 12.92 if x <= 0.03928 else ((x + 0.055) / 1.055) ** 2.4 for x in c]
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]


def ratio(a, b):
    hi, lo = sorted((lum(a), lum(b)), reverse=True)
    return (hi + 0.05) / (lo + 0.05)


def tokens(block):
    return dict(re.findall(r"--([a-z0-9-]+):\s*(#[0-9A-Fa-f]{6})\s*;", block))


css = (ROOT / "tokens.css").read_text()
dark_at = css.index("prefers-color-scheme: dark")
# Paper is white: dark colours that reached print made the warnings pale and hard to read.
screen_only = "@media screen and (prefers-color-scheme: dark)" in css
light = tokens(css[:dark_at])
dark = {**light, **tokens(css[dark_at:])}

TEXT = [("ink", "bg"), ("ink", "bg-2"), ("ink-soft", "bg"), ("ink-soft", "bg-2"),
        ("primary", "bg"), ("primary", "bg-2"), ("primary-ink", "primary"),
        ("error", "bg"), ("error", "bg-2"), ("sun-ink", "sun"),
        ("danger", "bg"), ("danger", "bg-2"), ("good", "bg"), ("good", "bg-2"), ("warn", "bg"), ("warn", "bg-2"),
        ("on-mint", "mint"), ("on-sky", "sky"), ("on-sun", "sun")]
NONTEXT = [("control-border", "bg"), ("control-border", "bg-2"),
           ("focus", "bg"), ("focus", "bg-2"), ("error", "bg"), ("error", "bg-2")]

bad = [] if screen_only else ["dark colours must apply to the screen only, or printed warnings are unreadable"]
for name, pal in (("light", light), ("dark", dark)):
    for pairs, need in ((TEXT, 4.5), (NONTEXT, 3.0)):
        for fg, bg in pairs:
            if fg not in pal or bg not in pal:
                bad.append(f"{name}: token missing for {fg} on {bg}")
                continue
            r = ratio(pal[fg], pal[bg])
            print(f"{name:5} {fg:15} on {bg:5} {r:5.2f} (need {need})")
            if r < need:
                bad.append(f"{name}: {fg} on {bg} is {r:.2f}, needs {need}")

app = (ROOT / "app.css").read_text()
for sel in (".choice {", ".text-in,", ".cal-day {", ".trip input[type=\"date\"] {"):
    i = app.index(sel)
    rule = app[i:app.index("}", i)]
    if "var(--line)" in rule:
        bad.append(f"control rule {sel!r} still borders with --line")
if ".file-in" not in app or "opacity: 0" not in app[app.index(".file-in"):app.index(".file-in") + 200]:
    bad.append("hidden file input rule .file-in missing")

if bad:
    print("FAIL")
    print("\n".join(bad))
    sys.exit(1)
print("ok: contrast guard")
