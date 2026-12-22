"""Build report/Project_Report.docx."""
import sys
from pathlib import Path

from docx import Document
from docx.shared import Pt, Inches, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_TAB_ALIGNMENT
from docx.enum.section import WD_ORIENT
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

sys.path.insert(0, str(Path(__file__).resolve().parent))

from rpt_helpers import (NAVY, TEAL, MUTED, TEXT, add_field, page_break)
import rpt_front
import rpt_norm
import rpt_impl
import rpt_tail
import rpt_mongo

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "report" / "Project_Report.docx"


def style_document(doc):
    # Page setup
    sec = doc.sections[0]
    sec.page_width = Inches(8.5)
    sec.page_height = Inches(11)
    sec.left_margin = Inches(1.0)
    sec.right_margin = Inches(1.0)
    sec.top_margin = Inches(0.9)
    sec.bottom_margin = Inches(0.9)
    sec.header_distance = Inches(0.45)
    sec.footer_distance = Inches(0.45)
    # Different first page so the cover has no header/footer
    sec.different_first_page_header_footer = True

    # Normal
    normal = doc.styles["Normal"]
    normal.font.name = "Calibri"
    normal.font.size = Pt(10.5)
    normal.font.color.rgb = TEXT
    normal.paragraph_format.space_after = Pt(8)
    normal.paragraph_format.line_spacing = 1.18
    rPr = normal.element.get_or_add_rPr()
    rFonts = rPr.find(qn("w:rFonts"))
    if rFonts is None:
        rFonts = OxmlElement("w:rFonts")
        rPr.append(rFonts)
    for attr in ("w:ascii", "w:hAnsi", "w:cs"):
        rFonts.set(qn(attr), "Calibri")

    # Headings
    specs = {
        "Heading 1": (17, True, NAVY, 0, 12, True),
        "Heading 2": (12.5, True, NAVY, 14, 5, True),
        "Heading 3": (11, True, TEAL, 10, 4, True),
    }
    for name, (size, bold, color, before, after, border) in specs.items():
        st = doc.styles[name]
        st.font.name = "Calibri"
        st.font.size = Pt(size)
        st.font.bold = bold
        st.font.color.rgb = color
        st.paragraph_format.space_before = Pt(before)
        st.paragraph_format.space_after = Pt(after)
        st.paragraph_format.keep_with_next = True
        st.paragraph_format.line_spacing = 1.05
        rPr = st.element.get_or_add_rPr()
        rFonts = rPr.find(qn("w:rFonts"))
        if rFonts is None:
            rFonts = OxmlElement("w:rFonts")
            rPr.append(rFonts)
        for attr in ("w:ascii", "w:hAnsi", "w:cs"):
            rFonts.set(qn(attr), "Calibri")
        if border:
            pPr = st.element.get_or_add_pPr()
            pBdr = OxmlElement("w:pBdr")
            bottom = OxmlElement("w:bottom")
            bottom.set(qn("w:val"), "single")
            bottom.set(qn("w:sz"), "6")
            bottom.set(qn("w:space"), "4")
            bottom.set(qn("w:color"), "0F766E" if name != "Heading 1" else "0F2744")
            pBdr.append(bottom)
            pPr.append(pBdr)

    # Lists
    for name in ("List Bullet", "List Number", "List Bullet 2"):
        try:
            st = doc.styles[name]
            st.font.name = "Calibri"
            st.font.size = Pt(10.5)
            st.font.color.rgb = TEXT
        except KeyError:
            pass


def add_header_footer(doc):
    sec = doc.sections[0]

    # Header
    hdr = sec.header
    hp = hdr.paragraphs[0]
    hp.text = ""
    hp.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    r = hp.add_run("Database Systems Lab  \u2022  Mid Term Project  \u2022  Bank Accounts and Transactions Management System")
    r.font.size = Pt(8)
    r.font.color.rgb = MUTED
    r.font.name = "Calibri"
    pPr = hp._p.get_or_add_pPr()
    pBdr = OxmlElement("w:pBdr")
    bottom = OxmlElement("w:bottom")
    bottom.set(qn("w:val"), "single")
    bottom.set(qn("w:sz"), "4")
    bottom.set(qn("w:space"), "4")
    bottom.set(qn("w:color"), "C9D3DF")
    pBdr.append(bottom)
    pPr.append(pBdr)

    # Footer with "Page X of Y"
    ftr = sec.footer
    fp = ftr.paragraphs[0]
    fp.text = ""
    fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r1 = fp.add_run("Page ")
    r1.font.size = Pt(8.5)
    r1.font.color.rgb = MUTED
    add_field(fp, " PAGE ")
    r2 = fp.add_run(" of ")
    r2.font.size = Pt(8.5)
    r2.font.color.rgb = MUTED
    add_field(fp, " NUMPAGES ")
    for r in fp.runs:
        r.font.size = Pt(8.5)
        r.font.color.rgb = MUTED
        r.font.name = "Calibri"


def main():
    doc = Document()
    style_document(doc)
    add_header_footer(doc)

    rpt_front.build_cover(doc)
    rpt_front.build_toc(doc)
    rpt_front.build_section_1(doc)
    rpt_front.build_section_2(doc)
    rpt_front.build_section_3(doc)
    rpt_front.build_section_4(doc)
    rpt_norm.build_section_5(doc)
    rpt_impl.build_section_6(doc)
    rpt_impl.build_section_7(doc)
    rpt_tail.build_section_8(doc)
    rpt_tail.build_section_9(doc)
    rpt_tail.build_appendix_a(doc)
    rpt_tail.build_appendix_b(doc)
    rpt_mongo.build_appendix_c(doc)

    # Start every top-level section on a fresh page (the appendix sections already
    # begin on a new page because they are new Word sections).
    skip = {
        "Appendix A \u2014 EER Diagrams",
        "Appendix B \u2014 How to Run Everything",
    }
    for p in doc.paragraphs:
        if p.style is not None and p.style.name == "Heading 1" and p.text not in skip:
            p.paragraph_format.page_break_before = True

    OUT.parent.mkdir(parents=True, exist_ok=True)
    doc.save(str(OUT))
    print(f"Saved {OUT}")
    print(f"Paragraphs: {len(doc.paragraphs)}  Tables: {len(doc.tables)}")


if __name__ == "__main__":
    main()
