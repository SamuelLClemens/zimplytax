#!/usr/bin/env python3
"""Developer aid for T7: list every form field of an IRS PDF with its page, box and the printed
text on the same row, so a field map can be written (and checked) against the real file.
Usage: python3 -I scripts/dump_pdf_fields.py site/forms/2026/f1040.pdf [page]   (needs pypdf)"""
import sys
import pypdf

def words(page):
    out = []
    def visit(text, cm, tm, font_dict, font_size):
        t = text.strip()
        if t:
            out.append((t, tm[4] * cm[0] + cm[4] if cm else tm[4], tm[5] * (cm[3] if cm else 1) + (cm[5] if cm else 0)))
    page.extract_text(visitor_text=visit)
    return out

def main():
    path = sys.argv[1]
    only = int(sys.argv[2]) if len(sys.argv) > 2 else None
    r = pypdf.PdfReader(path)
    for pi, page in enumerate(r.pages):
        if only is not None and pi != only:
            continue
        ws = words(page)
        for a in page.get("/Annots", []):
            a = a.get_object()
            if a.get("/Subtype") != "/Widget":
                continue
            parts, node = [], a
            while node is not None:
                if node.get("/T") is not None:
                    parts.append(str(node["/T"]))
                node = node["/Parent"].get_object() if "/Parent" in node else None
            name = ".".join(reversed(parts))
            x0, y0, x1, y1 = [float(v) for v in a["/Rect"]]
            yc = (y0 + y1) / 2
            row = sorted((w for w in ws if abs(w[2] - yc) < 5 and w[1] < x0), key=lambda w: w[1])
            label = " ".join(w[0] for w in row)[:70]
            on = ""
            if a.get("/FT") == "/Btn":
                ap = a.get("/AP", {}).get("/N", {})
                on = "on=" + ",".join(k for k in ap.keys() if k != "/Off")
            print(f"p{pi+1} {name} {a.get('/FT')} [{x0:.0f},{y0:.0f},{x1:.0f},{y1:.0f}] {on} | {label}")

if __name__ == "__main__":
    main()
