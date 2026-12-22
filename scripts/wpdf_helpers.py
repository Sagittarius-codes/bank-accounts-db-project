"""Shared styles and helpers for the Project Walkthrough PDF generator.

Used by build_walkthrough_pdf.py. Mirrors the rpt_*.py helper modules that
already live in scripts/ for the Word report.
"""
import os

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import ParagraphStyle
from reportlab.lib.units import mm
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.platypus import (
    BaseDocTemplate,
    CondPageBreak,
    Frame,
    Image,
    PageBreak,
    PageTemplate,
    Paragraph,
    Preformatted,
    Spacer,
    Table,
    TableStyle,
)
from reportlab.platypus.tableofcontents import TableOfContents

PAGE_W, PAGE_H = A4
MARGIN_L = MARGIN_R = 15 * mm
MARGIN_T = 14 * mm
MARGIN_B = 15 * mm
FRAME_W = PAGE_W - MARGIN_L - MARGIN_R
FRAME_H = PAGE_H - MARGIN_T - MARGIN_B

PRIMARY = colors.HexColor('#1F3864')
ACCENT = colors.HexColor('#2F6FB0')
INK = colors.HexColor('#22262E')
MUTED = colors.HexColor('#5A6270')
CODE_BG = colors.HexColor('#F5F6F8')
CODE_BORDER = colors.HexColor('#D9DCE1')
NOTE_BG = colors.HexColor('#FFF8E7')
NOTE_BORDER = colors.HexColor('#E2C46B')
ROW_ALT = colors.HexColor('#F7F9FC')

FONT = 'SegoeUI'
FONT_B = 'SegoeUI-Bold'
FONT_I = 'SegoeUI-Italic'
MONO = 'Consolas'
MONO_B = 'Consolas-Bold'

S = {}


def register_fonts():
    """Register Segoe UI / Consolas from the Windows font folder (fallbacks otherwise)."""
    global FONT, FONT_B, FONT_I, MONO, MONO_B
    win = r'C:\Windows\Fonts'
    wanted = [
        ('SegoeUI', 'segoeui.ttf'),
        ('SegoeUI-Bold', 'segoeuib.ttf'),
        ('SegoeUI-Italic', 'segoeuii.ttf'),
        ('Consolas', 'consola.ttf'),
        ('Consolas-Bold', 'consolab.ttf'),
    ]
    available = {}
    for name, filename in wanted:
        path = os.path.join(win, filename)
        if os.path.exists(path):
            pdfmetrics.registerFont(TTFont(name, path))
            available[name] = True
    if not available.get('SegoeUI'):
        FONT = 'Helvetica'
        FONT_B = 'Helvetica-Bold'
        FONT_I = 'Helvetica-Oblique'
    if not available.get('Consolas'):
        MONO = 'Courier'
        MONO_B = 'Courier-Bold'


def init_styles():
    S['Body'] = ParagraphStyle(
        'Body', fontName=FONT, fontSize=9.2, leading=12.9, textColor=INK, spaceAfter=4,
    )
    S['Bullet'] = ParagraphStyle(
        'Bullet', parent=S['Body'], leftIndent=12, bulletIndent=2, spaceAfter=2,
    )
    S['H1'] = ParagraphStyle(
        'H1', fontName=FONT_B, fontSize=17.5, leading=21, textColor=PRIMARY,
        spaceBefore=0, spaceAfter=8,
    )
    S['H1NoTOC'] = ParagraphStyle('H1NoTOC', parent=S['H1'])
    S['H2'] = ParagraphStyle(
        'H2', fontName=FONT_B, fontSize=11.8, leading=14.5, textColor=ACCENT,
        spaceBefore=9, spaceAfter=4,
    )
    S['H3'] = ParagraphStyle(
        'H3', fontName=FONT_B, fontSize=10, leading=12.5, textColor=PRIMARY,
        spaceBefore=6, spaceAfter=2,
    )
    S['Code'] = ParagraphStyle(
        'Code', fontName=MONO, fontSize=7.2, leading=9.3, textColor=colors.HexColor('#1F2328'),
    )
    S['Cell'] = ParagraphStyle('Cell', fontName=FONT, fontSize=8, leading=10.4, textColor=INK)
    S['CellHead'] = ParagraphStyle(
        'CellHead', fontName=FONT_B, fontSize=8, leading=10.4, textColor=colors.white,
    )
    S['TOC0'] = ParagraphStyle(
        'TOC0', fontName=FONT_B, fontSize=10.2, leading=17, textColor=PRIMARY,
    )
    S['TOC1'] = ParagraphStyle(
        'TOC1', fontName=FONT, fontSize=8.9, leading=13.5, leftIndent=14, textColor=INK,
    )
    S['NoteTitle'] = ParagraphStyle(
        'NoteTitle', fontName=FONT_B, fontSize=8.8, leading=11.5, textColor=colors.HexColor('#6B4E00'),
    )
    S['NoteBody'] = ParagraphStyle(
        'NoteBody', fontName=FONT, fontSize=8.6, leading=11.8, textColor=INK,
    )
    S['CoverTitle'] = ParagraphStyle(
        'CoverTitle', fontName=FONT_B, fontSize=34, leading=40, textColor=PRIMARY, alignment=1,
    )
    S['CoverSub'] = ParagraphStyle(
        'CoverSub', fontName=FONT, fontSize=15, leading=20, textColor=ACCENT, alignment=1,
    )
    S['CoverSmall'] = ParagraphStyle(
        'CoverSmall', fontName=FONT, fontSize=9.5, leading=14, textColor=MUTED, alignment=1,
    )
    S['QA'] = ParagraphStyle(
        'QA', fontName=FONT_B, fontSize=9.2, leading=12.5, textColor=PRIMARY, spaceBefore=5, spaceAfter=1,
    )


def esc(text):
    return str(text).replace('&', '&amp;').replace('<', '&lt;').replace('>', '&gt;')


def P(text, style='Body', raw=False):
    return Paragraph(text if raw else esc(text), S[style])


def B(text):
    return Paragraph(esc(text), S['Bullet'], bulletText='\u2022')


def BQ(text):
    return Paragraph(esc(text), S['Bullet'], bulletText='\u2013')


def H2(text):
    return Paragraph(esc(text), S['H2'])


def H3(text):
    return Paragraph(esc(text), S['H3'])


def SECTION(title):
    """An H1 heading that starts a new page only when little space is left.

    The H1 entries feed the table of contents (see WalkDoc.afterFlowable).
    """
    return [CondPageBreak(90 * mm), Paragraph(esc(title), S['H1'])]


def _wrap(line, width):
    if len(line) <= width:
        return [line]
    out = []
    rest = line
    first = True
    while len(rest) > width:
        cut = width if first else width - 2
        out.append(rest[:cut])
        rest = '  ' + rest[cut:]
        first = False
    out.append(rest)
    return out


def CODE(text, width=106):
    lines = []
    for line in text.strip('\n').replace('\t', '    ').split('\n'):
        lines.extend(_wrap(line, width))
    pre = Preformatted('\n'.join(lines), S['Code'])
    table = Table([[pre]], colWidths=[FRAME_W])
    table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, -1), CODE_BG),
        ('BOX', (0, 0), (-1, -1), 0.5, CODE_BORDER),
        ('LEFTPADDING', (0, 0), (-1, -1), 6),
        ('RIGHTPADDING', (0, 0), (-1, -1), 6),
        ('TOPPADDING', (0, 0), (-1, -1), 5),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 5),
    ]))
    return [table, Spacer(1, 5)]


def TBL(header, rows, widths=None):
    """Header row + body rows. A cell can be a string, or ('code', text) for monospace."""
    data = []
    if header:
        data.append([Paragraph(esc(h), S['CellHead']) for h in header])
    for row in rows:
        cells = []
        for cell in row:
            if isinstance(cell, tuple) and cell[0] == 'code':
                cells.append(Paragraph(
                    f'<font name="{MONO}" size="7.6">{esc(cell[1])}</font>', S['Cell']))
            else:
                cells.append(Paragraph(esc(cell), S['Cell']))
        data.append(cells)
    if widths is None:
        widths = [FRAME_W / max(1, len(header or rows[0]))] * max(1, len(header or rows[0]))
    table = Table(data, colWidths=widths, repeatRows=1 if header else 0)
    style = [
        ('GRID', (0, 0), (-1, -1), 0.4, CODE_BORDER),
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ('LEFTPADDING', (0, 0), (-1, -1), 4),
        ('RIGHTPADDING', (0, 0), (-1, -1), 4),
        ('TOPPADDING', (0, 0), (-1, -1), 3),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 3),
    ]
    if header:
        style += [('BACKGROUND', (0, 0), (-1, 0), PRIMARY)]
        style += [('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, ROW_ALT])]
    else:
        style += [('ROWBACKGROUNDS', (0, 0), (-1, -1), [colors.white, ROW_ALT])]
    table.setStyle(TableStyle(style))
    return [table, Spacer(1, 5)]


def NOTE(title, text):
    inner = [Paragraph(esc(title), S['NoteTitle']), Paragraph(esc(text), S['NoteBody'])]
    table = Table([[inner]], colWidths=[FRAME_W])
    table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, -1), NOTE_BG),
        ('BOX', (0, 0), (-1, -1), 0.6, NOTE_BORDER),
        ('LEFTPADDING', (0, 0), (-1, -1), 7),
        ('RIGHTPADDING', (0, 0), (-1, -1), 7),
        ('TOPPADDING', (0, 0), (-1, -1), 6),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 6),
    ]))
    return [Spacer(1, 2), table, Spacer(1, 6)]


def IMG(path, max_width=None, caption=None):
    if max_width is None:
        max_width = FRAME_W
    img = Image(path)
    ratio = img.imageHeight / img.imageWidth
    width = min(max_width, FRAME_W)
    img.drawWidth = width
    img.drawHeight = width * ratio
    out = [img]
    if caption:
        out.append(Paragraph(esc(caption), S['CoverSmall']))
    out.append(Spacer(1, 6))
    return out


def QA(question, answer):
    return [Paragraph(esc(question), S['QA']), Paragraph(esc(answer), S['Body'])]


class WalkDoc(BaseDocTemplate):
    """A4 document with a footer page number and TOC notifications from H1/H2."""

    def __init__(self, filename, title, **kwargs):
        BaseDocTemplate.__init__(
            self, filename, pagesize=A4,
            leftMargin=MARGIN_L, rightMargin=MARGIN_R,
            topMargin=MARGIN_T, bottomMargin=MARGIN_B,
            title=title, author='PakBank project', **kwargs,
        )
        frame = Frame(MARGIN_L, MARGIN_B, FRAME_W, FRAME_H, id='main',
                      leftPadding=0, rightPadding=0, topPadding=0, bottomPadding=0)
        self.doc_title = title
        self.addPageTemplates([PageTemplate(id='main', frames=[frame], onPage=self._footer)])

    def _footer(self, canvas, doc):
        if doc.page == 1:
            return
        canvas.saveState()
        canvas.setFont(FONT, 7.5)
        canvas.setFillColor(MUTED)
        canvas.drawString(MARGIN_L, 9 * mm, self.doc_title)
        canvas.drawRightString(PAGE_W - MARGIN_R, 9 * mm, f'Page {doc.page}')
        canvas.setStrokeColor(CODE_BORDER)
        canvas.setLineWidth(0.4)
        canvas.line(MARGIN_L, 12 * mm, PAGE_W - MARGIN_R, 12 * mm)
        canvas.restoreState()

    def afterFlowable(self, flowable):
        if isinstance(flowable, Paragraph):
            name = flowable.style.name
            if name == 'H1':
                self.notify('TOCEntry', (0, flowable.getPlainText(), self.page))
            elif name == 'H2':
                self.notify('TOCEntry', (1, flowable.getPlainText(), self.page))


def make_toc():
    toc = TableOfContents()
    toc.levelStyles = [S['TOC0'], S['TOC1']]
    toc.dotsMinLevel = 0
    return toc
