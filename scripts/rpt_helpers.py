"""Reusable python-docx helpers for building the project report."""
from docx.shared import Pt, Inches, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_BREAK
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

NAVY = RGBColor(0x0F, 0x27, 0x44)
NAVY_HEX = "0F2744"
TEAL = RGBColor(0x0F, 0x76, 0x6E)
MUTED = RGBColor(0x5A, 0x6B, 0x80)
TEXT = RGBColor(0x1B, 0x2A, 0x3D)
CODE_BG = "F5F7FA"
ROW_ALT = "F4F7FB"
BORDER = "D6DEE8"


def shade_cell(cell, hex_color):
    tcPr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:color"), "auto")
    shd.set(qn("w:fill"), hex_color)
    tcPr.append(shd)


def set_table_borders(table, color=BORDER, size=6):
    tbl = table._tbl
    tblPr = tbl.tblPr
    borders = OxmlElement("w:tblBorders")
    for edge in ("top", "left", "bottom", "right", "insideH", "insideV"):
        el = OxmlElement(f"w:{edge}")
        el.set(qn("w:val"), "single")
        el.set(qn("w:sz"), str(size))
        el.set(qn("w:space"), "0")
        el.set(qn("w:color"), color)
        borders.append(el)
    tblPr.append(borders)


def set_cell_margins(table, top=60, bottom=60, left=90, right=90):
    tblPr = table._tbl.tblPr
    mar = OxmlElement("w:tblCellMar")
    for tag, val in (("top", top), ("left", left), ("bottom", bottom), ("right", right)):
        el = OxmlElement(f"w:{tag}")
        el.set(qn("w:w"), str(val))
        el.set(qn("w:type"), "dxa")
        mar.append(el)
    tblPr.append(mar)


def keep_row_together(row):
    trPr = row._tr.get_or_add_trPr()
    el = OxmlElement("w:cantSplit")
    trPr.append(el)


def repeat_header(row):
    trPr = row._tr.get_or_add_trPr()
    el = OxmlElement("w:tblHeader")
    trPr.append(el)


def cell_text(cell, text, bold=False, size=8.5, color=TEXT, align=None, font="Calibri"):
    """Write text into a cell, honouring **bold**, *italic* and `code` markers."""
    cell.text = ""
    p = cell.paragraphs[0]
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(0)
    p.paragraph_format.line_spacing = 1.05
    if align is not None:
        p.alignment = align
    add_runs(p, str(text), bold=bold, size=size, color=color)
    return p


def data_table(doc, headers, rows, widths=None, size=8.5, header_size=8.5,
               first_col_bold=False, align_right_cols=(), caption=None):
    """Create a styled table. widths in inches; sums should be <= 6.5."""
    table = doc.add_table(rows=1, cols=len(headers))
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = False
    set_table_borders(table)
    set_cell_margins(table)

    hdr = table.rows[0]
    repeat_header(hdr)
    for i, h in enumerate(headers):
        c = hdr.cells[i]
        shade_cell(c, NAVY_HEX)
        cell_text(c, h, bold=True, size=header_size, color=RGBColor(0xFF, 0xFF, 0xFF))

    for ridx, row in enumerate(rows):
        cells = table.add_row().cells
        keep_row_together(table.rows[-1])
        for i, val in enumerate(row):
            c = cells[i]
            if ridx % 2 == 1:
                shade_cell(c, ROW_ALT)
            al = WD_ALIGN_PARAGRAPH.RIGHT if i in align_right_cols else None
            cell_text(c, val, bold=(first_col_bold and i == 0), size=size, align=al)

    if widths:
        for r in table.rows:
            for i, w in enumerate(widths):
                r.cells[i].width = Inches(w)

    # Keep the header with the first data row (no orphan header at a page bottom),
    # small tables on a single page, and the last row with the caption that follows.
    keep_all = len(table.rows) <= 9
    last = len(table.rows) - 1
    for r_idx, r in enumerate(table.rows):
        if keep_all or r_idx == 0 or r_idx == last:
            for c in r.cells:
                for p in c.paragraphs:
                    p.paragraph_format.keep_with_next = True

    if caption:
        cap(doc, caption)
    return table


def code_block(doc, text, size=8.2):
    table = doc.add_table(rows=1, cols=1)
    table.alignment = WD_TABLE_ALIGNMENT.CENTER
    table.autofit = False
    set_table_borders(table, color="C9D3DF", size=4)
    set_cell_margins(table, top=90, bottom=90, left=120, right=120)
    cell = table.rows[0].cells[0]
    cell.width = Inches(6.5)
    shade_cell(cell, CODE_BG)
    cell.text = ""
    lines = text.strip("\n").split("\n")
    for i, line in enumerate(lines):
        p = cell.paragraphs[0] if i == 0 else cell.add_paragraph()
        pf = p.paragraph_format
        pf.space_before = Pt(0)
        pf.space_after = Pt(0)
        pf.line_spacing = 1.0
        r = p.add_run(line if line.strip() else "\u00a0")
        r.font.name = "Consolas"
        r.font.size = Pt(size)
        r.font.color.rgb = TEXT
        rPr = r._element.get_or_add_rPr()
        rFonts = rPr.find(qn("w:rFonts"))
        if rFonts is None:
            rFonts = OxmlElement("w:rFonts")
            rPr.append(rFonts)
        rFonts.set(qn("w:ascii"), "Consolas")
        rFonts.set(qn("w:hAnsi"), "Consolas")
    doc.add_paragraph().paragraph_format.space_after = Pt(2)
    return table


def cap(doc, text):
    p = doc.add_paragraph()
    p.paragraph_format.space_before = Pt(2)
    p.paragraph_format.space_after = Pt(10)
    r = p.add_run(text)
    r.italic = True
    r.font.size = Pt(8.5)
    r.font.color.rgb = MUTED
    r.font.name = "Calibri"
    return p


def para(doc, text="", bold=False, italic=False, size=10.5, color=TEXT,
         space_after=8, space_before=0, align=None, style=None):
    p = doc.add_paragraph(style=style) if style else doc.add_paragraph()
    pf = p.paragraph_format
    pf.space_after = Pt(space_after)
    pf.space_before = Pt(space_before)
    pf.line_spacing = 1.18
    if align is not None:
        p.alignment = align
    if text:
        add_runs(p, text, bold=bold, italic=italic, size=size, color=color)
    return p


def add_runs(p, text, bold=False, italic=False, size=10.5, color=TEXT):
    """Supports **bold**, *italic* and `code` inline markers."""
    import re
    tokens = re.split(r"(\*\*[^*]+\*\*|\*[^*\s][^*]*\*|`[^`]+`)", text)
    for tok in tokens:
        if not tok:
            continue
        if tok.startswith("**") and tok.endswith("**") and len(tok) > 4:
            r = p.add_run(tok[2:-2])
            r.bold = True
            r.italic = italic
            r.font.size = Pt(size)
            r.font.color.rgb = color
        elif tok.startswith("`") and tok.endswith("`") and len(tok) > 2:
            r = p.add_run(tok[1:-1])
            r.font.name = "Consolas"
            r.font.size = Pt(size - 1.2)
            r.font.color.rgb = color
        elif tok.startswith("*") and tok.endswith("*") and len(tok) > 2:
            r = p.add_run(tok[1:-1])
            r.italic = True
            r.bold = bold
            r.font.size = Pt(size)
            r.font.color.rgb = color
        else:
            r = p.add_run(tok)
            r.bold = bold
            r.italic = italic
            r.font.size = Pt(size)
            r.font.color.rgb = color
    return p


def bullet(doc, text, level=0, size=10.5):
    style = "List Bullet" if level == 0 else "List Bullet 2"
    p = doc.add_paragraph(style=style)
    p.paragraph_format.space_after = Pt(4)
    p.paragraph_format.line_spacing = 1.15
    add_runs(p, text, size=size)
    return p


def numbered(doc, text, n=1, size=10.5):
    """Manually numbered paragraph (avoids Word list numbering continuing across sections)."""
    p = doc.add_paragraph()
    pf = p.paragraph_format
    pf.left_indent = Inches(0.32)
    pf.first_line_indent = Inches(-0.26)
    pf.space_after = Pt(4)
    pf.line_spacing = 1.15
    r = p.add_run(f"{n}.\t")
    r.font.size = Pt(size)
    r.font.color.rgb = TEXT
    add_runs(p, text, size=size)
    return p


def page_break(doc):
    doc.add_paragraph().add_run().add_break(WD_BREAK.PAGE)


def add_field(paragraph, instr):
    r = paragraph.add_run()
    fld_begin = OxmlElement("w:fldChar")
    fld_begin.set(qn("w:fldCharType"), "begin")
    instr_el = OxmlElement("w:instrText")
    instr_el.set(qn("xml:space"), "preserve")
    instr_el.text = instr
    fld_sep = OxmlElement("w:fldChar")
    fld_sep.set(qn("w:fldCharType"), "separate")
    txt = OxmlElement("w:t")
    txt.text = "1"
    fld_end = OxmlElement("w:fldChar")
    fld_end.set(qn("w:fldCharType"), "end")
    r._r.append(fld_begin)
    r._r.append(instr_el)
    r._r.append(fld_sep)
    r._r.append(txt)
    r._r.append(fld_end)
    return r


def add_toc(doc):
    p = doc.add_paragraph()
    r = p.add_run()
    fld_begin = OxmlElement("w:fldChar")
    fld_begin.set(qn("w:fldCharType"), "begin")
    instr = OxmlElement("w:instrText")
    instr.set(qn("xml:space"), "preserve")
    instr.text = 'TOC \\o "1-2" \\h \\z \\u'
    fld_sep = OxmlElement("w:fldChar")
    fld_sep.set(qn("w:fldCharType"), "separate")
    t = OxmlElement("w:t")
    t.text = "Right-click here and choose 'Update Field' to build the table of contents."
    fld_end = OxmlElement("w:fldChar")
    fld_end.set(qn("w:fldCharType"), "end")
    r._r.append(fld_begin)
    r._r.append(instr)
    r._r.append(fld_sep)
    r._r.append(t)
    r._r.append(fld_end)
    return p
