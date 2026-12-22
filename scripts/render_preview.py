"""Render selected PDF pages to PNG for visual review."""
import sys
from pathlib import Path
import pymupdf

ROOT = Path(__file__).resolve().parent.parent
PDF = ROOT / "report" / "Project_Report.pdf"
OUT = ROOT / "report" / "_preview"
OUT.mkdir(exist_ok=True)

pages = sys.argv[1:] or ["1", "2", "3", "4", "6", "8", "11", "14", "18", "22", "26", "31", "36", "37", "38", "39", "40"]
doc = pymupdf.open(PDF)
print("total pages:", doc.page_count)
for p in pages:
    i = int(p) - 1
    if i < 0 or i >= doc.page_count:
        continue
    pix = doc[i].get_pixmap(dpi=105)
    path = OUT / f"page_{int(p):02d}.png"
    pix.save(path)
    print(path.name, pix.width, pix.height)
