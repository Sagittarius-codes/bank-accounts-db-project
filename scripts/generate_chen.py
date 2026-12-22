"""
Render a single Chen-notation EER diagram for the Bank Accounts and
Transactions Management System.

Chen notation used here:
  rectangle            entity
  ellipse              attribute (underlined = key, double = multivalued)
  diamond              relationship
  circle d / o / U     disjoint / overlapping specialization / union type
  1, M, N              cardinality on relationship edges
  double line          total participation

Output: diagrams/chen_model.png
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

OUT = Path(__file__).resolve().parent.parent / "diagrams" / "chen_model.png"

W, H = 3400, 2320
BG = (248, 250, 253)
INK = (27, 42, 61)
MUTED = (90, 107, 128)
ENTITY_FILL = (255, 255, 255)
ENTITY_BORDER = (15, 39, 68)
ATTR_FILL = (236, 248, 246)
ATTR_BORDER = (13, 148, 136)
KEY_INK = (15, 118, 110)
REL_FILL = (255, 244, 214)
REL_BORDER = (180, 83, 9)
SPEC_FILL = (244, 241, 255)
SPEC_BORDER = (109, 40, 217)
UNION_FILL = (255, 247, 237)
UNION_BORDER = (194, 65, 12)
LINE = (71, 85, 105)


def load_font(size, bold=False):
    candidates = [
        r"C:\Windows\Fonts\segoeuib.ttf" if bold else r"C:\Windows\Fonts\segoeui.ttf",
        r"C:\Windows\Fonts\arialbd.ttf" if bold else r"C:\Windows\Fonts\arial.ttf",
        r"C:\Windows\Fonts\calibrib.ttf" if bold else r"C:\Windows\Fonts\calibri.ttf",
    ]
    for c in candidates:
        if Path(c).exists():
            return ImageFont.truetype(c, size)
    return ImageFont.load_default()


F_TITLE = load_font(40, True)
F_SUB = load_font(22)
F_ENT = load_font(26, True)
F_ATTR = load_font(21)
F_REL = load_font(21, True)
F_CARD = load_font(21, True)
F_SPEC = load_font(30, True)
F_LEGEND = load_font(19)
F_LEGEND_H = load_font(19, True)

# ---------------------------------------------------------------------------
# Layout: positions are canvas coordinates of the shape centres.
# ---------------------------------------------------------------------------
ENTITIES = {
    "PERSON": dict(pos=(1150, 470), attrs=[
        ("PersonID", "key", (-360, -90)),
        ("DOB", "plain", (-360, 90)),
        ("FirstName", "plain", (-150, -180)),
        ("LastName", "plain", (100, -180)),
    ]),
    "CUSTOMER": dict(pos=(520, 1000), attrs=[
        ("CustomerID", "key", (-290, -80)),
        ("Email", "plain", (-290, 80)),
        ("PHONE\n{Number, Type}", "multi", (0, 210)),
    ]),
    "EMPLOYEE": dict(pos=(1810, 1000), attrs=[
        ("EmployeeID", "key", (-270, 120)),
        ("HireDate", "plain", (270, -140)),
        ("Salary", "plain", (270, 140)),
    ]),
    "BRANCH": dict(pos=(2750, 600), attrs=[
        ("BranchID", "key", (-280, -240)),
        ("BranchName", "plain", (260, -120)),
        ("ADDRESS", "composite", (330, 140), [("Street", (520, 70)), ("City", (520, 210))]),
    ]),
    "ACCOUNT": dict(pos=(2560, 1370), attrs=[
        ("AccountNo", "key", (-160, -170)),
        ("Balance", "plain", (120, -170)),
    ]),
    "SAVINGS_ACCOUNT": dict(pos=(2140, 1880), attrs=[("InterestRate", "plain", (0, 160))]),
    "CHECKING_ACCOUNT": dict(pos=(3010, 1880), attrs=[("OverdraftLimit", "plain", (0, 160))]),
    "TRANSACTION_INITIATOR": dict(pos=(1120, 1510), attrs=[("InitiatorID", "key", (-330, 30))]),
    "TRANSACTION_LOG": dict(pos=(1490, 2020), attrs=[
        ("TransID", "key", (-320, 0)),
        ("TransDate", "plain", (-130, 150)),
        ("Amount", "plain", (190, 150)),
        ("TransType", "plain", (310, 0)),
    ]),
    "LOAN": dict(pos=(2040, 330), attrs=[
        ("LoanNo", "key", (-260, -80)),
        ("Amount", "plain", (260, -80)),
        ("InterestRate", "plain", (-90, 140)),
    ]),
}

# name, diamond position, [(entity, cardinality, total_participation)], colour
RELATIONSHIPS = [
    ("MANAGES", (2200, 760), [("EMPLOYEE", "1", False), ("BRANCH", "1", False)], (13, 148, 136)),
    ("WORKS_AT", (2480, 1040), [("EMPLOYEE", "M", False), ("BRANCH", "1", False)], (13, 148, 136)),
    ("HOLDS", (3080, 1080), [("BRANCH", "1", False), ("ACCOUNT", "M", True)], (37, 99, 235)),
    ("OWNS", (1950, 1350), [("PERSON", "M", False), ("ACCOUNT", "N", True)], (109, 40, 217)),
    ("RECORDS", (1900, 1720), [("ACCOUNT", "1", False), ("TRANSACTION_LOG", "M", True)], (37, 99, 235)),
    ("INITIATES", (1300, 1760), [("TRANSACTION_INITIATOR", "1", False), ("TRANSACTION_LOG", "M", False)], (194, 65, 12)),
    ("BORROWS", (1450, 420), [("PERSON", "1", False), ("LOAN", "M", True)], (180, 83, 9)),
    ("ISSUES", (2480, 430), [("BRANCH", "1", False), ("LOAN", "M", True)], (180, 83, 9)),
]

REL_ATTRS = [
    ("OwnershipType", (1700, 1350)),
]

SPECIALIZATIONS = [
    dict(pos=(1150, 760), symbol="o", fill=SPEC_FILL, border=SPEC_BORDER,
         members=["PERSON", "CUSTOMER", "EMPLOYEE"]),
    dict(pos=(2560, 1610), symbol="d", fill=SPEC_FILL, border=SPEC_BORDER,
         members=["ACCOUNT", "SAVINGS_ACCOUNT", "CHECKING_ACCOUNT"]),
]

UNIONS = [
    dict(pos=(1120, 1270), members=["CUSTOMER", "EMPLOYEE"], target="TRANSACTION_INITIATOR"),
]


class Diagram:
    def __init__(self):
        self.img = Image.new("RGB", (W, H), BG)
        self.d = ImageDraw.Draw(self.img)
        self.shapes = {}  # name -> (cx, cy, w, h) for entities/relations/circles
        self.lines = []   # deferred connection lines
        self.attr_shapes = {}  # (entity, label) -> (cx, cy, w, h)

    def text_size(self, text, font):
        b = self.d.textbbox((0, 0), text, font=font)
        return b[2] - b[0], b[3] - b[1]

    def centered(self, lines, cx, cy, font, fill):
        line_h = font.size + 7
        total = len(lines) * line_h
        y = cy - total / 2
        for line in lines:
            tw, th = self.text_size(line, font)
            self.d.text((cx - tw / 2, y), line, font=font, fill=fill)
            y += line_h

    # -- connection lines (drawn first, hidden under filled shapes) ----------
    def connect(self, a, b, color=LINE, width=3, double=False):
        self.lines.append((a, b, color, width, double))

    def draw_lines(self):
        for (x1, y1), (x2, y2), color, width, double in self.lines:
            if not double:
                self.d.line([(x1, y1), (x2, y2)], fill=color, width=width)
                continue
            dx, dy = x2 - x1, y2 - y1
            length = max(1.0, (dx * dx + dy * dy) ** 0.5)
            ox, oy = -dy / length * 5, dx / length * 5
            self.d.line([(x1 + ox, y1 + oy), (x2 + ox, y2 + oy)], fill=color, width=width)
            self.d.line([(x1 - ox, y1 - oy), (x2 - ox, y2 - oy)], fill=color, width=width)

    # -- shapes --------------------------------------------------------------
    def entity(self, name):
        cx, cy = ENTITIES[name]["pos"]
        tw, th = self.text_size(name, F_ENT)
        w, h = max(210, tw + 70), 82
        self.d.rounded_rectangle([cx - w / 2 + 4, cy - h / 2 + 5, cx + w / 2 + 4, cy + h / 2 + 5], radius=6, fill=(224, 230, 239))
        self.d.rectangle([cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2], fill=ENTITY_FILL, outline=ENTITY_BORDER, width=4)
        self.centered([name], cx, cy, F_ENT, ENTITY_BORDER)
        self.shapes[name] = (cx, cy, w, h)

    def attribute(self, label, kind, cx, cy):
        lines = label.split("\n")
        tw = max(self.text_size(l, F_ATTR)[0] for l in lines)
        w = tw + 64
        h = len(lines) * (F_ATTR.size + 6) + 30
        if kind == "multi":
            self.d.ellipse([cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2], fill=ATTR_FILL, outline=ATTR_BORDER, width=2)
            self.d.ellipse([cx - w / 2 + 8, cy - h / 2 + 8, cx + w / 2 - 8, cy + h / 2 - 8], fill=ATTR_FILL, outline=ATTR_BORDER, width=2)
        elif kind == "composite":
            self.d.ellipse([cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2], fill=(240, 244, 255), outline=(79, 70, 229), width=2)
        else:
            self.d.ellipse([cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2], fill=ATTR_FILL, outline=ATTR_BORDER, width=2)
        self.centered(lines, cx, cy, F_ATTR, INK if kind != "key" else KEY_INK)
        if kind == "key":
            for i, line in enumerate(lines):
                lw = self.text_size(line, F_ATTR)[0]
                yy = cy - (len(lines) * (F_ATTR.size + 7)) / 2 + i * (F_ATTR.size + 7) + F_ATTR.size + 3
                self.d.line([(cx - lw / 2, yy), (cx + lw / 2, yy)], fill=KEY_INK, width=2)
        return (cx, cy, w, h)

    def relationship(self, name, cx, cy, color):
        lines = name.split("\n")
        tw = max(self.text_size(l, F_REL)[0] for l in lines)
        w, h = tw + 74, 96 if len(lines) == 1 else 118
        pts = [(cx, cy - h / 2), (cx + w / 2, cy), (cx, cy + h / 2), (cx - w / 2, cy)]
        self.d.polygon([(x + 4, y + 5) for x, y in pts], fill=(226, 231, 238))
        self.d.polygon(pts, fill=REL_FILL, outline=REL_BORDER, width=4)
        self.centered(lines, cx, cy, F_REL, (124, 45, 18))
        self.shapes[name] = (cx, cy, w, h)

    def spec_circle(self, cx, cy, symbol, fill, border):
        r = 42
        self.d.ellipse([cx - r + 4, cy - r + 5, cx + r + 4, cy + r + 5], fill=(226, 231, 238))
        self.d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=fill, outline=border, width=4)
        tw, th = self.text_size(symbol, F_SPEC)
        self.d.text((cx - tw / 2, cy - th / 2 - 4), symbol, font=F_SPEC, fill=border)
        self.shapes[f"spec_{symbol}_{cx}_{cy}"] = (cx, cy, r * 2, r * 2)

    def card_label(self, text, x, y, color):
        tw, th = self.text_size(text, F_CARD)
        pad = 5
        self.d.rounded_rectangle([x - tw / 2 - pad, y - th / 2 - pad - 2, x + tw / 2 + pad, y + th / 2 + pad], radius=5, fill=(255, 255, 255), outline=(203, 213, 225))
        self.d.text((x - tw / 2, y - th / 2 - 3), text, font=F_CARD, fill=color)

    # -- build ---------------------------------------------------------------
    def build(self):
        self.d.rectangle([0, 0, W, 108], fill=(10, 27, 48))
        self.d.rectangle([0, 102, W, 110], fill=(15, 118, 110))
        self.d.text((52, 24), "Chen-notation EER Diagram \u2014 Bank Accounts and Transactions Management System",
                    font=F_TITLE if F_TITLE.size <= 40 else load_font(34, True), fill=(255, 255, 255))
        self.d.text((54, 72), "Entities, attributes, relationships, specializations, union type and cardinalities",
                    font=F_SUB, fill=(197, 214, 234))

        # Attribute lines first
        for name, cfg in ENTITIES.items():
            ex, ey = cfg["pos"]
            for attr in cfg["attrs"]:
                label, kind, (ax, ay) = attr[0], attr[1], attr[2]
                self.connect((ex, ey), (ex + ax, ey + ay), color=(203, 213, 225), width=2)
                if kind == "composite":
                    for child, (cx, cy) in attr[3]:
                        self.connect((ex + ax, ey + ay), (ex + cx, ey + cy), color=(165, 180, 252), width=2)

        # Relationship lines
        for name, pos, ends, color in RELATIONSHIPS:
            for ent, card, total in ends:
                ex, ey = ENTITIES[ent]["pos"]
                self.connect((ex, ey), pos, color=color, width=3, double=total)

        # Specialization lines
        for spec in SPECIALIZATIONS:
            for member in spec["members"]:
                mx, my = ENTITIES[member]["pos"]
                self.connect((mx, my), spec["pos"], color=SPEC_BORDER, width=3)

        # Union lines
        for union in UNIONS:
            for member in union["members"]:
                mx, my = ENTITIES[member]["pos"]
                self.connect((mx, my), union["pos"], color=UNION_BORDER, width=3)
            tx, ty = ENTITIES[union["target"]]["pos"]
            self.connect(union["pos"], (tx, ty), color=UNION_BORDER, width=3)

        # Relationship attribute
        for label, (ax, ay) in REL_ATTRS:
            self.connect((1950, 1350), (ax, ay), color=(203, 213, 225), width=2)

        self.draw_lines()

        # Entities
        for name in ENTITIES:
            self.entity(name)

        # Attributes
        for name, cfg in ENTITIES.items():
            ex, ey = cfg["pos"]
            for attr in cfg["attrs"]:
                label, kind, (ax, ay) = attr[0], attr[1], attr[2]
                self.attribute(label, kind, ex + ax, ey + ay)
                if kind == "composite":
                    for child, (cx, cy) in attr[3]:
                        self.attribute(child, "plain", ex + cx, ey + cy)

        # Relationships + cardinality labels
        for name, pos, ends, color in RELATIONSHIPS:
            self.relationship(name, pos[0], pos[1], color)
            for ent, card, total in ends:
                ex, ey = ENTITIES[ent]["pos"]
                dx, dy = pos[0] - ex, pos[1] - ey
                length = max(1.0, (dx * dx + dy * dy) ** 0.5)
                # label 105 px from the entity, offset perpendicular to the line
                lx = ex + dx / length * 135 + (-dy / length) * 26
                ly = ey + dy / length * 135 + (dx / length) * 26
                self.card_label(card, lx, ly, color)

        # Relationship attribute
        for label, (ax, ay) in REL_ATTRS:
            self.attribute(label, "plain", ax, ay)

        # Circles
        for spec in SPECIALIZATIONS:
            self.spec_circle(*spec["pos"], spec["symbol"], spec["fill"], spec["border"])
        for union in UNIONS:
            self.spec_circle(*union["pos"], "U", UNION_FILL, UNION_BORDER)

        self.legend()
        return self.img

    def legend(self):
        y = H - 62
        self.d.rectangle([0, y - 18, W, H], fill=(238, 242, 247))
        self.d.line([(0, y - 18), (W, y - 18)], fill=(203, 213, 225), width=2)
        x = 52
        # entity
        self.d.rectangle([x, y, x + 46, y + 28], fill=ENTITY_FILL, outline=ENTITY_BORDER, width=2)
        self.d.text((x + 56, y + 3), "Entity", font=F_LEGEND, fill=MUTED)
        x += 150
        # attribute
        self.d.ellipse([x, y + 2, x + 52, y + 26], fill=ATTR_FILL, outline=ATTR_BORDER, width=2)
        self.d.text((x + 62, y + 3), "Attribute", font=F_LEGEND, fill=MUTED)
        x += 190
        # key
        self.d.ellipse([x, y + 2, x + 52, y + 26], fill=ATTR_FILL, outline=ATTR_BORDER, width=2)
        self.d.line([(x + 12, y + 16), (x + 40, y + 16)], fill=KEY_INK, width=2)
        self.d.text((x + 62, y + 3), "Key attribute", font=F_LEGEND, fill=MUTED)
        x += 210
        # multi
        self.d.ellipse([x, y + 2, x + 52, y + 26], fill=ATTR_FILL, outline=ATTR_BORDER, width=2)
        self.d.ellipse([x + 6, y + 6, x + 46, y + 22], fill=ATTR_FILL, outline=ATTR_BORDER, width=2)
        self.d.text((x + 62, y + 3), "Multivalued", font=F_LEGEND, fill=MUTED)
        x += 190
        # relationship
        self.d.polygon([(x + 26, y), (x + 52, y + 14), (x + 26, y + 28), (x, y + 14)], fill=REL_FILL, outline=REL_BORDER, width=2)
        self.d.text((x + 62, y + 3), "Relationship", font=F_LEGEND, fill=MUTED)
        x += 210
        # spec
        self.d.ellipse([x, y, x + 30, y + 30], fill=SPEC_FILL, outline=SPEC_BORDER, width=2)
        self.d.text((x + 9, y + 5), "d/o", font=load_font(13, True), fill=SPEC_BORDER)
        self.d.text((x + 40, y + 3), "Disjoint / overlapping", font=F_LEGEND, fill=MUTED)
        x += 260
        # union
        self.d.ellipse([x, y, x + 30, y + 30], fill=UNION_FILL, outline=UNION_BORDER, width=2)
        self.d.text((x + 12, y + 5), "U", font=load_font(15, True), fill=UNION_BORDER)
        self.d.text((x + 40, y + 3), "Union type", font=F_LEGEND, fill=MUTED)
        x += 160
        # cardinality
        self.d.text((x, y + 3), "1 / M / N  cardinality   \u2014  double line = total participation",
                    font=F_LEGEND, fill=MUTED)


if __name__ == "__main__":
    OUT.parent.mkdir(parents=True, exist_ok=True)
    img = Diagram().build()
    img.save(OUT, "PNG")
    print(f"Saved {OUT}  ({img.width}x{img.height})")
