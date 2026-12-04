#!/usr/bin/env python3
"""Draws the FICTIONAL sample W-2 used to test the photo reader (slice T6).
Invented person and employer, SSN and EIN are 000 placeholders, round figures. Not a real form.
Usage: python3 scripts/make_sample_w2.py (needs Pillow)  (writes scripts/fixtures/w2-sample.png)"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

OUT = Path(__file__).resolve().parent / "fixtures" / "w2-sample.png"
W, H = 1600, 640
SANS = "/System/Library/Fonts/Helvetica.ttc"
MONO = "/System/Library/Fonts/Courier.ttc"
small, big, mid = ImageFont.truetype(SANS, 17), ImageFont.truetype(MONO, 34), ImageFont.truetype(SANS, 24)

img = Image.new("RGB", (W, H), "white")
d = ImageDraw.Draw(img)
d.text((40, 22), "W-2  Wage and Tax Statement   2026   (SAMPLE, FICTIONAL, NOT A REAL FORM)", font=mid, fill="black")

def cell(x0, y0, x1, y1, label, value=None, num=None):
    d.rectangle([x0, y0, x1, y1], outline="black", width=2)
    text = (num + " " if num else "") + label
    d.text((x0 + 10, y0 + 8), text, font=small, fill="black")
    if value:
        d.text((x0 + 14, y0 + 52), value, font=big, fill="black")

cell(40, 80, 560, 200, "Employee's social security number", "000-00-0000", "a")
cell(560, 80, 1000, 200, "Wages, tips, other compensation", "120000.00", "1")
cell(1000, 80, 1560, 200, "Federal income tax withheld", "5000.00", "2")
cell(40, 200, 560, 320, "Employer identification number (EIN)", "00-0000000", "b")
cell(560, 200, 1000, 320, "Social security wages", "120000.00", "3")
cell(1000, 200, 1560, 320, "Social security tax withheld", "7440.00", "4")
cell(40, 320, 560, 440, "Employer's name, address, and ZIP code", "Example Widgets Inc", "c")
cell(560, 320, 1000, 440, "Medicare wages and tips", "120000.00", "5")
cell(1000, 320, 1560, 440, "Medicare tax withheld", "1740.00", "6")
cell(40, 440, 560, 560, "Employee's first name and initial   Last name", "Pat Example", "e")
cell(560, 440, 1000, 560, "Social security tips", None, "7")
cell(1000, 440, 1560, 560, "Allocated tips", None, "8")
d.text((40, 600), "Fictional invented data for software testing only.", font=small, fill="black")
OUT.parent.mkdir(parents=True, exist_ok=True)
img.save(OUT)
print("wrote", OUT, img.size)
