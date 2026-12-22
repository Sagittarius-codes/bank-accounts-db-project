"""Builds report/Project_Walkthrough.pdf.

Run from anywhere:
    python scripts/build_walkthrough_pdf.py

The document is assembled from three section modules (wpdf_part1-3.py) using
ReportLab, so the PDF is a real vector PDF with a table of contents and page
numbers (not a renamed Markdown file).
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from reportlab.platypus import PageBreak, Paragraph, Spacer  # noqa: E402

import wpdf_part1  # noqa: E402
import wpdf_part2  # noqa: E402
import wpdf_part3  # noqa: E402
from wpdf_helpers import (  # noqa: E402
    S, MUTED, WalkDoc, init_styles, make_toc, register_fonts,
)

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'report', 'Project_Walkthrough.pdf')
TITLE = 'Bank Accounts & Transactions Management System - Project Walkthrough'


def cover():
    return [
        Spacer(1, 45 * 8),
        Paragraph('PakBank', S['CoverTitle']),
        Spacer(1, 8),
        Paragraph('Bank Accounts & Transactions Management System', S['CoverSub']),
        Spacer(1, 20),
        Paragraph('Project Walkthrough', S['CoverSub']),
        Paragraph('How it works  ·  Setup on Windows  ·  Live MongoDB demo  ·  50 viva questions',
                  S['CoverSmall']),
        Spacer(1, 60),
        Paragraph('Two editions, one application', S['CoverSmall']),
        Spacer(1, 6),
        Paragraph('Oracle Database (SQL)  +  MongoDB 8.0  ·  React 18 + Vite  ·  Express 4', S['CoverSmall']),
        Spacer(1, 30),
        Paragraph('COMSATS University Islamabad', S['CoverSmall']),
        Spacer(1, 4),
        Paragraph('December 2026', S['CoverSmall']),
    ]


def main():
    register_fonts()
    init_styles()

    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    doc = WalkDoc(OUT, TITLE)
    toc = make_toc()

    story = cover()
    story += [PageBreak(), Paragraph('Contents', S['H1NoTOC']), Spacer(1, 6), toc]
    story += wpdf_part1.story()
    story += wpdf_part2.story()
    story += wpdf_part3.story()

    doc.multiBuild(story)

    # Verify that a real, readable PDF with the expected structure was produced.
    from pypdf import PdfReader
    reader = PdfReader(OUT)
    pages = len(reader.pages)
    text = reader.pages[1].extract_text() or ''
    size_mb = os.path.getsize(OUT) / (1024 * 1024)
    print(f'PDF written: {OUT}')
    print(f'Pages: {pages}  ·  Size: {size_mb:.2f} MB')
    print(f'TOC page starts with: {text.strip().splitlines()[:3]}')
    if pages < 15:
        raise SystemExit('PDF has fewer pages than expected - check for missing sections.')


if __name__ == '__main__':
    main()
