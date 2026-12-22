"""
Generate high-resolution EER diagram PNGs for the Bank Accounts and
Transactions Management System report using Pillow.
Outputs:
  diagrams/eer_person_side.png
  diagrams/eer_account_side.png
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

OUT_DIR = Path(__file__).resolve().parent.parent / "diagrams"
OUT_DIR.mkdir(parents=True, exist_ok=True)

NAVY = (15, 39, 68)
NAVY_DARK = (10, 27, 48)
TEAL = (15, 118, 110)
TEAL_BG = (230, 244, 241)
BLUE_BG = (239, 246, 255)
AMBER = (180, 83, 9)
AMBER_BG = (255, 251, 235)
PURPLE = (91, 33, 182)
PURPLE_BG = (245, 243, 255)
BG = (248, 250, 253)
WHITE = (255, 255, 255)
BORDER = (148, 163, 184)
TEXT = (27, 42, 61)
MUTED = (71, 85, 105)
LINE = (51, 65, 85)


def load_font(size: int, bold: bool = False):
    candidates = [
        r"C:\Windows\Fonts\segoeuib.ttf" if bold else r"C:\Windows\Fonts\segoeui.ttf",
        r"C:\Windows\Fonts\arialbd.ttf" if bold else r"C:\Windows\Fonts\arial.ttf",
        r"C:\Windows\Fonts\calibrib.ttf" if bold else r"C:\Windows\Fonts\calibri.ttf",
    ]
    for path in candidates:
        if Path(path).exists():
            return ImageFont.truetype(path, size)
    return ImageFont.load_default()


F_TITLE = load_font(34, bold=True)
F_SUB = load_font(20, bold=False)
F_HDR = load_font(20, bold=True)
F_ROW = load_font(17, bold=False)
F_ROW_B = load_font(17, bold=True)
F_BADGE = load_font(15, bold=True)
F_LBL = load_font(16, bold=True)
F_CIR = load_font(26, bold=True)


def draw_entity(draw, x, y, w, title, fields, header_color=NAVY):
    """Draw an entity box with title bar and typed attribute rows. Returns box rect."""
    hdr_h = 44
    row_h = 30
    pad_b = 12
    h = hdr_h + len(fields) * row_h + pad_b

    # Subtle shadow
    draw.rounded_rectangle([x + 4, y + 5, x + w + 4, y + h + 5], radius=10, fill=(220, 227, 236))
    # Main card
    draw.rounded_rectangle([x, y, x + w, y + h], radius=10, fill=WHITE, outline=header_color, width=3)
    # Header
    draw.rounded_rectangle([x, y, x + w, y + hdr_h], radius=10, fill=header_color)
    draw.rectangle([x, y + hdr_h - 12, x + w, y + hdr_h], fill=header_color)

    tw = draw.textbbox((0, 0), title, font=F_HDR)[2]
    draw.text((x + (w - tw) / 2, y + 10), title, fill=WHITE, font=F_HDR)

    cy = y + hdr_h + 7
    for key_tag, name, typ in fields:
        if key_tag:
            tag_color = (
                (180, 83, 9) if "PK" in key_tag else
                (15, 118, 110) if "FK" in key_tag else
                (91, 33, 182)
            )
            draw.text((x + 12, cy), key_tag, fill=tag_color, font=F_BADGE)
            draw.text((x + 86, cy - 1), name, fill=TEXT, font=F_ROW_B if "PK" in key_tag else F_ROW)
        else:
            draw.text((x + 18, cy - 1), name, fill=TEXT, font=F_ROW)
        if typ:
            tw_r = draw.textbbox((0, 0), typ, font=F_BADGE)[2]
            draw.text((x + w - tw_r - 12, cy + 1), typ, fill=MUTED, font=F_BADGE)
        cy += row_h
    return (x, y, x + w, y + h)


def draw_circle_node(draw, cx, cy, r, symbol, caption, fill_color, stroke_color):
    draw.ellipse([cx - r + 3, cy - r + 4, cx + r + 3, cy + r + 4], fill=(220, 227, 236))
    draw.ellipse([cx - r, cy - r, cx + r, cy + r], fill=fill_color, outline=stroke_color, width=4)
    bb = draw.textbbox((0, 0), symbol, font=F_CIR)
    draw.text((cx - (bb[2] - bb[0]) / 2, cy - (bb[3] - bb[1]) / 2 - 4), symbol, fill=stroke_color, font=F_CIR)
    if caption:
        lines = caption.split("\n")
        ly = cy + r + 8
        for ln in lines:
            lb = draw.textbbox((0, 0), ln, font=F_BADGE)
            draw.text((cx - (lb[2] - lb[0]) / 2, ly), ln, fill=stroke_color, font=F_BADGE)
            ly += 19


def draw_polyline(draw, pts, label=None, label_pos=None, color=LINE, width=3, card_start=None, card_end=None, dashed=False):
    for i in range(len(pts) - 1):
        p1, p2 = pts[i], pts[i + 1]
        if dashed:
            import math
            dist = math.hypot(p2[0] - p1[0], p2[1] - p1[1])
            steps = max(1, int(dist / 16))
            for s in range(0, steps, 2):
                t0 = s / steps
                t1 = min(1.0, (s + 1) / steps)
                a = (p1[0] + (p2[0] - p1[0]) * t0, p1[1] + (p2[1] - p1[1]) * t0)
                b = (p1[0] + (p2[0] - p1[0]) * t1, p1[1] + (p2[1] - p1[1]) * t1)
                draw.line([a, b], fill=color, width=width)
        else:
            draw.line([p1, p2], fill=color, width=width)

    if label and label_pos:
        bb = draw.textbbox((0, 0), label, font=F_LBL)
        lw, lh = bb[2] - bb[0], bb[3] - bb[1]
        lx, ly = label_pos
        draw.rounded_rectangle([lx - 6, ly - 3, lx + lw + 6, ly + lh + 5], radius=6, fill=BG, outline=BORDER, width=1)
        draw.text((lx, ly), label, fill=NAVY, font=F_LBL)

    if card_start:
        text, pos = card_start
        draw.text(pos, text, fill=NAVY_DARK, font=F_LBL)
    if card_end:
        text, pos = card_end
        draw.text(pos, text, fill=NAVY_DARK, font=F_LBL)


def make_canvas(title, subtitle, width=2100, height=1300):
    img = Image.new("RGB", (width, height), BG)
    draw = ImageDraw.Draw(img)
    # Header strip
    draw.rectangle([0, 0, width, 110], fill=NAVY_DARK)
    draw.rectangle([0, 104, width, 112], fill=TEAL)
    draw.text((52, 22), title, fill=WHITE, font=F_TITLE)
    draw.text((54, 68), subtitle, fill=(197, 214, 234), font=F_SUB)
    # Legend bar bottom
    draw.rectangle([0, height - 56, width, height], fill=(238, 242, 247))
    draw.line([(0, height - 56), (width, height - 56)], fill=BORDER, width=2)
    draw.text(
        (52, height - 38),
        "Legend:   PK = Primary Key    FK = Foreign Key    UK = Unique Key    (o) = Overlapping Subtypes    (d) = Disjoint Subtypes    (U) = Union Type / Category (XOR)    1 : 1,  1 : M,  M : N = Cardinalities",
        fill=MUTED, font=F_BADGE,
    )
    return img, draw


def build_person_side():
    img, draw = make_canvas(
        "EER Diagram 1 — Person, Roles, Branch & Union Initiator",
        "Bank Accounts and Transactions Management System  |  Overlapping (o), Union Type (U), 1:1, 1:M, Multivalued & Composite Attributes",
        width=2100, height=1320,
    )

    # Top Center: PERSON
    person = draw_entity(draw, 830, 165, 440, "PERSON", [
        ("PK", "PersonID", "NUMBER(10)"),
        ("",   "FirstName", "NOT NULL"),
        ("",   "LastName", "NOT NULL"),
        ("",   "DOB", "DATE"),
    ], header_color=NAVY)

    # Overlapping Circle
    o_cx, o_cy = 1050, 415
    draw_polyline(draw, [(1050, person[3]), (o_cx, o_cy - 34)], label="supertype", label_pos=(1066, 340), color=PURPLE)
    draw_circle_node(draw, o_cx, o_cy, 34, "o", "Overlapping", PURPLE_BG, PURPLE)

    # Left: CUSTOMER
    cust = draw_entity(draw, 220, 495, 420, "CUSTOMER", [
        ("PK",    "CustomerID", "NUMBER(10)"),
        ("FK,UK", "PersonID",   "NOT NULL"),
        ("UK",    "Email",      "VARCHAR2(100)"),
    ], header_color=TEAL)

    # Right: EMPLOYEE
    emp = draw_entity(draw, 1420, 495, 460, "EMPLOYEE", [
        ("PK",    "EmployeeID", "NUMBER(10)"),
        ("FK,UK", "PersonID",   "NOT NULL"),
        ("",      "HireDate",   "NOT NULL"),
        ("",      "Salary",     "CHECK > 0"),
        ("FK",    "BranchID",   "ALTER TABLE"),
    ], header_color=TEAL)

    # Lines from (o) to CUSTOMER & EMPLOYEE
    draw_polyline(draw, [(o_cx - 34, o_cy), (430, o_cy), (430, cust[1])],
                  label="is-a (optional)", label_pos=(630, 392), color=PURPLE,
                  card_end=("0..1", (442, 462)))
    draw_polyline(draw, [(o_cx + 34, o_cy), (1650, o_cy), (1650, emp[1])],
                  label="is-a (optional)", label_pos=(1290, 392), color=PURPLE,
                  card_end=("0..1", (1662, 462)))

    # Bottom Left: CUSTOMER_PHONE (multivalued)
    phone = draw_entity(draw, 100, 815, 440, "CUSTOMER_PHONE  [Multivalued]", [
        ("PK,FK", "CustomerID",  "CASCADE"),
        ("PK",    "PhoneNumber", "VARCHAR2(25)"),
        ("",      "PhoneType",   "Mobile/Home/Work"),
    ], header_color=(15, 76, 129))
    draw_polyline(draw, [(320, cust[3]), (320, phone[1])],
                  label="has phones", label_pos=(336, 710),
                  card_start=("1", (298, cust[3] + 10)), card_end=("M", (298, phone[1] - 32)))

    # Center Bottom: UNION node + TRANSACTION_INITIATOR
    u_cx, u_cy = 1050, 725
    draw_circle_node(draw, u_cx, u_cy, 34, "U", "Union Type\n(Customer XOR Employee)", AMBER_BG, AMBER)
    draw_polyline(draw, [(cust[2], 605), (900, 605), (900, u_cy), (u_cx - 34, u_cy)],
                  label="category member", label_pos=(690, 580), color=AMBER)
    draw_polyline(draw, [(emp[0], 605), (1200, 605), (1200, u_cy), (u_cx + 34, u_cy)],
                  label="category member", label_pos=(1235, 580), color=AMBER)

    init = draw_entity(draw, 810, 885, 480, "TRANSACTION_INITIATOR", [
        ("PK",    "InitiatorID", "NUMBER(10)"),
        ("FK,UK", "CustomerID",  "XOR NULL/NOT"),
        ("FK,UK", "EmployeeID",  "XOR NULL/NOT"),
    ], header_color=AMBER)
    draw_polyline(draw, [(u_cx, u_cy + 82), (u_cx, init[1])],
                  label="XOR CHECK", label_pos=(1068, 830), color=AMBER)

    # Bottom Right: BRANCH (composite address)
    branch = draw_entity(draw, 1480, 860, 460, "BRANCH", [
        ("PK",    "BranchID",   "NUMBER(10)"),
        ("",      "BranchName", "NOT NULL"),
        ("",      "Street",     "Composite Addr"),
        ("",      "City",       "Composite Addr"),
        ("FK,UK", "ManagerID",  "SET NULL"),
    ], header_color=NAVY)

    # 1:M Branch employs Employee
    draw_polyline(draw, [(1600, branch[1]), (1600, emp[3])],
                  label="employs (1:M)", label_pos=(1430, 760),
                  card_start=("1", (1612, branch[1] - 32)), card_end=("M", (1612, emp[3] + 10)))
    # 1:1 Employee manages Branch
    draw_polyline(draw, [(1810, emp[3]), (1810, branch[1])],
                  label="manages (1:1)", label_pos=(1825, 760), color=TEAL,
                  card_start=("1", (1788, emp[3] + 10)), card_end=("1", (1788, branch[1] - 32)))

    # LOAN (bottom center-left between PERSON/BRANCH)
    loan = draw_entity(draw, 100, 1020, 440, "LOAN", [
        ("PK", "LoanNo",       "NUMBER(10)"),
        ("FK", "BranchID",     "NOT NULL"),
        ("FK", "PersonID",     "NOT NULL"),
        ("",   "Amount",       "CHECK > 0"),
        ("",   "InterestRate", "CHECK >= 0"),
    ], header_color=(51, 65, 85))

    # Branch -> Loan (1:M)
    draw_polyline(draw, [(branch[0], 1030), (1440, 1030), (1440, 1145), (loan[2], 1145)],
                  label="issues (1:M)", label_pos=(965, 1118), color=LINE, dashed=True,
                  card_start=("1", (1454, 1002)), card_end=("M", (loan[2] + 12, 1118)))
    # Person -> Loan (1:M)
    draw_polyline(draw, [(person[0], 240), (54, 240), (54, 1115), (loan[0], 1115)],
                  label="borrows (1:M)", label_pos=(72, 680), color=LINE, dashed=True,
                  card_start=("1", (798, 212)), card_end=("M", (68, 1088)))

    out_path = OUT_DIR / "eer_person_side.png"
    img.save(out_path, "PNG")
    print(f"Saved {out_path}")


def build_account_side():
    img, draw = make_canvas(
        "EER Diagram 2 — Accounts, Disjoint Subtypes, Ownership & Transactions",
        "Bank Accounts and Transactions Management System  |  Disjoint (d) via Triggers, M:N ACCOUNT_OWNER, 1:M Branch & Transaction Log",
        width=2100, height=1300,
    )

    # Top Left: BRANCH
    branch = draw_entity(draw, 80, 190, 400, "BRANCH", [
        ("PK",    "BranchID",   "NUMBER(10)"),
        ("",      "BranchName", "NOT NULL"),
        ("",      "Street",     "Composite Addr"),
        ("",      "City",       "Composite Addr"),
        ("FK,UK", "ManagerID",  "SET NULL"),
    ], header_color=NAVY)

    # Top Center: ACCOUNT
    acct = draw_entity(draw, 830, 190, 440, "ACCOUNT", [
        ("PK", "AccountNo", "NUMBER(10)"),
        ("FK", "BranchID",  "NOT NULL"),
        ("",   "Balance",   "DEFAULT 0, >= 0"),
    ], header_color=NAVY)

    draw_polyline(draw, [(branch[2], 265), (acct[0], 265)],
                  label="holds (1:M)", label_pos=(605, 237),
                  card_start=("1", (branch[2] + 12, 237)), card_end=("M", (acct[0] - 32, 237)))

    # Disjoint Circle
    d_cx, d_cy = 1050, 445
    draw_polyline(draw, [(1050, acct[3]), (d_cx, d_cy - 34)], label="supertype", label_pos=(1066, 360), color=TEAL)
    draw_circle_node(draw, d_cx, d_cy, 34, "d", "Disjoint\n(Trigger-enforced)", TEAL_BG, TEAL)

    # Subtype Left: SAVINGS_ACCOUNT
    sav = draw_entity(draw, 580, 565, 420, "SAVINGS_ACCOUNT", [
        ("PK,FK", "AccountNo",    "CASCADE"),
        ("",      "InterestRate", "CHECK >= 0"),
    ], header_color=TEAL)

    # Subtype Right: CHECKING_ACCOUNT
    chk = draw_entity(draw, 1110, 565, 440, "CHECKING_ACCOUNT", [
        ("PK,FK", "AccountNo",      "CASCADE"),
        ("",      "OverdraftLimit", "DEFAULT 0, >= 0"),
    ], header_color=TEAL)

    draw_polyline(draw, [(d_cx - 34, d_cy), (790, d_cy), (790, sav[1])],
                  label="trg_savings_disjoint", label_pos=(585, 412), color=TEAL,
                  card_end=("0..1", (802, 530)))
    draw_polyline(draw, [(d_cx + 34, d_cy), (1330, d_cy), (1330, chk[1])],
                  label="trg_checking_disjoint", label_pos=(1205, 412), color=TEAL,
                  card_end=("0..1", (1342, 530)))

    # Right Side: ACCOUNT_OWNER (M:N) & PERSON
    owner = draw_entity(draw, 1540, 190, 460, "ACCOUNT_OWNER  [M:N]", [
        ("PK,FK", "AccountNo",     "CASCADE"),
        ("PK,FK", "PersonID",      "CASCADE"),
        ("",      "OwnershipType", "Primary / Joint"),
    ], header_color=PURPLE)

    person = draw_entity(draw, 1560, 860, 440, "PERSON", [
        ("PK", "PersonID",  "NUMBER(10)"),
        ("",   "FirstName", "NOT NULL"),
        ("",   "LastName",  "NOT NULL"),
        ("",   "DOB",       "DATE"),
    ], header_color=NAVY)

    draw_polyline(draw, [(acct[2], 265), (owner[0], 265)],
                  label="owned by (1:M)", label_pos=(1335, 237), color=PURPLE,
                  card_start=("1", (acct[2] + 10, 237)), card_end=("M", (owner[0] - 28, 237)))
    draw_polyline(draw, [(1780, person[1]), (1780, owner[3])],
                  label="owns (1:M)", label_pos=(1796, 560), color=PURPLE,
                  card_start=("1", (1758, person[1] - 32)), card_end=("M", (1758, owner[3] + 12)))

    # Bottom Center: TRANSACTION_LOG
    tlog = draw_entity(draw, 730, 860, 490, "TRANSACTION_LOG", [
        ("PK", "TransID",     "NUMBER(10)"),
        ("FK", "AccountNo",   "NOT NULL, CASCADE"),
        ("",   "TransDate",   "DEFAULT SYSDATE"),
        ("",   "Amount",      "CHECK > 0"),
        ("",   "TransType",   "Dep / With / Trans"),
        ("FK", "InitiatorID", "ALTER TABLE"),
    ], header_color=(15, 76, 129))

    # ACCOUNT -> TRANSACTION_LOG (1:M) routed cleanly in corridor x=525
    draw_polyline(draw, [(acct[0], 318), (525, 318), (525, 925), (tlog[0], 925)],
                  label="records (1:M)", label_pos=(375, 625),
                  card_start=("1", (800, 290)), card_end=("M", (698, 898)))

    # Bottom Left: TRANSACTION_INITIATOR
    init = draw_entity(draw, 80, 890, 400, "TRANSACTION_INITIATOR", [
        ("PK",    "InitiatorID", "NUMBER(10)"),
        ("FK,UK", "CustomerID",  "XOR CHECK"),
        ("FK,UK", "EmployeeID",  "XOR CHECK"),
    ], header_color=AMBER)

    # INITIATOR -> TRANSACTION_LOG cleanly along bottom
    draw_polyline(draw, [(init[2], 1030), (tlog[0], 1030)],
                  label="initiates (1:M)", label_pos=(545, 998), color=AMBER,
                  card_start=("1", (init[2] + 12, 1002)), card_end=("M", (tlog[0] - 28, 1002)))

    out_path = OUT_DIR / "eer_account_side.png"
    img.save(out_path, "PNG")
    print(f"Saved {out_path}")


if __name__ == "__main__":
    build_person_side()
    build_account_side()
