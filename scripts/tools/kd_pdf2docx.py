"""
Engine "giữ bố cục" của KDigital: PDF → DOCX bằng PyMuPDF + python-docx (không dùng pdf2docx).

Mục tiêu: mở trong Word trông giống bản PDF và vẫn sửa được.
  • Header/footer: dòng lặp lại ở lề trên/dưới mọi trang → header/footer thật của Word (số trang thành trường PAGE),
    đường kẻ dưới header/trên footer → viền đoạn.
  • Lề, khổ giấy, ngắt trang theo từng trang PDF.
  • Đoạn văn dựng lại từ dòng: căn trái/giữa/phải/đều, thụt lề, khoảng cách dòng & đoạn, font/cỡ/đậm/nghiêng/màu,
    tab (kể cả tab dấu chấm của mục lục), danh sách.
  • Vùng nhiều cột → section nhiều cột (có vạch ngăn), chữ hoa lớn đầu đoạn → Drop Cap của Word.
  • Ảnh: ảnh có chữ bao quanh → ảnh nổi đúng vị trí (bao chữ kiểu Square); ảnh đứng riêng → ảnh trong dòng.
  • Bảng có đường kẻ → bảng Word (gộp ô, viền đơn/đôi/chấm, tô nền ô, căn giữa theo chiều dọc).
  • Đồ hoạ vector phức tạp (WordArt, SmartArt, sơ đồ) và công thức toán → chụp nguyên vùng thành ảnh nét cao,
    vì Word không có cách dựng lại tương đương từ PDF.
"""
from __future__ import annotations

import io
import math
import re
import statistics
from collections import Counter, defaultdict
from dataclasses import dataclass, field

import pymupdf
from docx import Document
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import nsdecls, qn
from docx.shared import Emu, Pt

EMU_PER_PT = 12700
_BAD_XML = re.compile("[\x00-\x08\x0b\x0c\x0e-\x1f\ud800-\udfff\ufffe\uffff]")


def xml_safe(text: str) -> str:
    return _BAD_XML.sub("", text)

# ============================================================== Tiện ích chung


def rect_union(rects):
    rects = list(rects)
    return pymupdf.Rect(min(r[0] for r in rects), min(r[1] for r in rects), max(r[2] for r in rects), max(r[3] for r in rects))


def overlap_1d(a0, a1, b0, b1):
    return max(0.0, min(a1, b1) - max(a0, b0))


def area(r):
    return max(0.0, r[2] - r[0]) * max(0.0, r[3] - r[1])


def inter_area(a, b):
    return overlap_1d(a[0], a[2], b[0], b[2]) * overlap_1d(a[1], a[3], b[1], b[3])


def color_hex(c) -> str:
    if c is None:
        return "000000"
    if isinstance(c, int):
        return f"{c:06X}"
    r, g, b = (list(c) + [0, 0, 0])[:3]
    return f"{round(r * 255):02X}{round(g * 255):02X}{round(b * 255):02X}"


def luminance(c) -> float:
    if c is None:
        return 0.0
    r, g, b = (list(c) + [0, 0, 0])[:3]
    return 0.299 * r + 0.587 * g + 0.114 * b


# Ký tự vùng riêng (PUA) của font Symbol hay gặp → Unicode thật (Wingdings giữ nguyên: Word hiển thị đúng)
SYMBOL_MAP = {"\uf0b7": "•", "\uf0a7": "▪", "\uf0d8": "➢", "\uf02d": "-", "\uf0e0": "→", "\uf0ae": "→", "\uf0b0": "°", "\uf0b4": "×", "\uf0b1": "±", "\uf0a3": "≤", "\uf0b3": "≥", "\uf0b9": "≠", "\uf0bb": "≈", "\uf0a5": "∞", "\uf0d6": "√"}

SAFE_FONTS = {"Times New Roman", "Arial", "Arial Narrow", "Calibri", "Calibri Light", "Cambria", "Cambria Math", "Courier New", "Georgia", "Verdana", "Tahoma",
              "Trebuchet MS", "Garamond", "Segoe UI", "Aptos", "Symbol", "Wingdings", "Book Antiqua", "Palatino Linotype", "Comic Sans MS", "Consolas",
              "Century Gothic", "Impact", "Lucida Console", "Arial Black", "Franklin Gothic Medium", "Candara", "Constantia", "Corbel"}

FONT_ALIASES = {
    "TimesNewRoman": "Times New Roman", "Times": "Times New Roman", "Arial": "Arial", "ArialNarrow": "Arial Narrow", "Helvetica": "Arial",
    "CourierNew": "Courier New", "Courier": "Courier New", "Calibri": "Calibri", "CalibriLight": "Calibri Light", "Cambria": "Cambria",
    "CambriaMath": "Cambria Math", "Tahoma": "Tahoma", "Verdana": "Verdana", "Georgia": "Georgia", "Garamond": "Garamond",
    "SegoeUI": "Segoe UI", "Wingdings": "Wingdings", "Symbol": "Symbol", "Aptos": "Aptos", "Roboto": "Roboto", "Montserrat": "Montserrat",
    "BookAntiqua": "Book Antiqua", "PalatinoLinotype": "Palatino Linotype", "TrebuchetMS": "Trebuchet MS", "ComicSansMS": "Comic Sans MS",
}


def font_info(name: str, flags: int):
    """Tên PostScript ("BCDEEE+TimesNewRomanPS-BoldMT") → (họ font Word, đậm, nghiêng)."""
    raw = name.split("+", 1)[-1]
    low = raw.lower()
    bold = bool(flags & 16) or any(k in low for k in ("bold", "black", "heavy", "semibold", "demi"))
    italic = bool(flags & 2) or "italic" in low or "oblique" in low
    base = re.split(r"[-,]", raw)[0]
    base = re.sub(r"(PSMT|PS|MT)$", "", base)
    base = re.sub(r"(Bold|Italic|Regular|Oblique|Semibold|Light|Medium|Black)+$", "", base) or base
    if base in FONT_ALIASES:
        return FONT_ALIASES[base], bold, italic
    spaced = re.sub(r"(?<=[a-z])(?=[A-Z])", " ", base).strip()
    if spaced in SAFE_FONTS:
        return spaced, bold, italic
    # font không có sẵn trên máy dùng Word (TeX, web font, font nhúng riêng) → font chuẩn gần nhất để giữ độ rộng dòng
    key = low.replace(" ", "")
    if any(k in key for k in ("mono", "courier", "typewriter", "consol", "code", "lmtt", "cmtt", "fixed")):
        return "Courier New", bold, italic
    if any(k in key for k in ("sans", "helvet", "arial", "heros", "gothic", "grotesk", "inter", "roboto", "montserrat", "opensans", "lato", "segoe", "verdana", "dejavusans", "notosans", "source")):
        return "Arial", bold, italic
    return "Times New Roman", bold, italic


# ============================================================== Cấu trúc dữ liệu


GAP_SCALE = 0.9  # thu nhẹ khoảng trắng giữa các khối: bù sai khác chiều cao font thay thế, tránh tràn trang

BASE14 = {"Times New Roman": ("tiro", "tibo", "tiit", "tibi"), "Arial": ("helv", "hebo", "heit", "hebi"), "Courier New": ("cour", "cobo", "coit", "cobi")}


def fit_spacing(chars, font, bold, italic, size):
    """Giãn/nén ký tự (twips/ký tự) để chữ ở font thay thế chiếm đúng bề rộng như bản PDF — tránh dòng dài ra làm tràn trang."""
    names = BASE14.get(font)
    if not names or size <= 0:
        return 0
    glyphs = [c for c in chars if not c.c.isspace() and 0 < c.x1 - c.x0 < 3 * size]
    if len(glyphs) < 3:
        return 0
    fn = names[(2 if italic else 0) + (1 if bold else 0)]
    try:
        pred = sum(pymupdf.get_text_length(c.c, fontname=fn, fontsize=size) for c in glyphs)
    except Exception:
        return 0
    orig = sum(c.x1 - c.x0 for c in glyphs)
    # chỉ nén khi font thay thế rộng hơn rõ rệt (giãn thêm thì dễ làm vỡ chữ căn đều)
    if pred <= 0 or (pred - orig) / pred < 0.04:
        return 0
    per = max(-0.25 * size, (orig - pred) / len(glyphs))
    tw = int(round(per * 20))
    return tw if abs(tw) >= 1 else 0


@dataclass
class Char:
    c: str
    x0: float
    y0: float
    x1: float
    y1: float
    font: str
    bold: bool
    italic: bool
    size: float
    color: str
    base: float


@dataclass
class Line:
    chars: list
    x0: float
    y0: float
    x1: float
    y1: float
    base: float
    size: float

    @property
    def text(self):
        return "".join(c.c for c in self.chars)

    @property
    def rect(self):
        return (self.x0, self.y0, self.x1, self.y1)


@dataclass
class Figure:
    rect: tuple
    png: bytes
    floating: bool = False
    kind: str = "image"
    behind: bool = False  # nền phía sau chữ (khung màu, nền trang)


@dataclass
class Para:
    lines: list
    align: str = "left"
    left: float = 0.0  # thụt lề trái (pt, so với lề cột)
    right: float = 0.0
    first: float = 0.0  # thụt dòng đầu (âm = treo)
    before: float = 0.0
    pitch: float = 0.0
    tabs: list = field(default_factory=list)  # (vị trí pt so với lề, kiểu, leader)
    segments: list = field(default_factory=list)  # danh sách dòng, mỗi dòng là danh sách (kind, payload)
    dropcap: Char | None = None
    dropcap_lines: int = 0
    border_bottom: str | None = None
    border_top: str | None = None
    page_break: bool = False
    page_field: bool = False
    top: float = 0.0
    bottom: float = 0.0


# ============================================================== Trích xuất trang


def fix_split_glyph_lines(blocks):
    """Gộp ký tự tiếng Việt vẽ bằng font dự phòng bị MuPDF tách thành dòng riêng (xem pdf_to_docx.py)."""
    from pdf_to_docx import fix_split_glyph_lines as fix  # dùng chung một cài đặt

    return fix(blocks)


def page_lines(page) -> list[Line]:
    raw = page.get_text("rawdict", flags=pymupdf.TEXT_PRESERVE_WHITESPACE | pymupdf.TEXT_MEDIABOX_CLIP)
    lines = []
    for b in fix_split_glyph_lines(raw.get("blocks", [])):
        if b.get("type") != 0:
            continue
        for l in b["lines"]:
            if abs(l["dir"][1]) > 0.1:  # chữ xoay dọc: bỏ qua (hiếm trong văn bản)
                continue
            chars = []
            for s in l["spans"]:
                fam, bold, italic = font_info(s["font"], s["flags"])
                col = color_hex(s["color"])
                for ch in s.get("chars", []):
                    x0, y0, x1, y1 = ch["bbox"]
                    c, f = ch["c"], fam
                    if fam == "Symbol" and c in SYMBOL_MAP:
                        c, f = SYMBOL_MAP[c], "Arial"
                    if c == "\ufffd":  # glyph không có mã Unicode → không thể thành chữ chỉnh sửa được
                        continue
                    chars.append(Char(c, x0, y0, x1, y1, f, bold, italic, s["size"], col, ch["origin"][1]))
            if not chars or not "".join(c.c for c in chars).strip():
                continue
            # bỏ khoảng trắng đầu/cuối dòng
            while chars and not chars[0].c.strip():
                chars.pop(0)
            while chars and not chars[-1].c.strip():
                chars.pop()
            size = Counter(round(c.size * 2) / 2 for c in chars if c.c.strip()).most_common(1)[0][0]
            lines.append(Line(chars, min(c.x0 for c in chars), min(c.y0 for c in chars), max(c.x1 for c in chars), max(c.y1 for c in chars), statistics.median(c.base for c in chars), size))
    return lines


def drawing_segments(page):
    """Tách mọi hình vẽ thành phần tử: (rect, fill, stroke, width, dashed, n_items)."""
    out = []
    for d in page.get_drawings():
        fill, stroke = d.get("fill"), d.get("color")
        dashed = bool(d.get("dashes")) and d.get("dashes") not in ("[] 0", "[ ] 0")
        items = d.get("items", [])
        simple = all(it[0] in ("re", "l") for it in items)
        if simple and len(items) <= 40:
            for it in items:
                if it[0] == "re":
                    r = it[1]
                else:
                    p1, p2 = it[1], it[2]
                    w = (d.get("width") or 1) / 2
                    r = pymupdf.Rect(min(p1.x, p2.x) - w, min(p1.y, p2.y) - w, max(p1.x, p2.x) + w, max(p1.y, p2.y) + w)
                out.append({"rect": tuple(r), "fill": fill, "stroke": stroke, "width": d.get("width") or 0, "dashed": dashed, "complex": False})
        else:
            out.append({"rect": tuple(d["rect"]), "fill": fill, "stroke": stroke, "width": d.get("width") or 0, "dashed": dashed, "complex": True})
    return out


def is_rule(seg, max_thick=3.2):
    """Đoạn thẳng tối màu (đường kẻ/viền)."""
    x0, y0, x1, y1 = seg["rect"]
    w, h = x1 - x0, y1 - y0
    col = seg["fill"] if seg["fill"] is not None else seg["stroke"]
    return not seg["complex"] and col is not None and luminance(col) < 0.55 and min(w, h) <= max_thick and max(w, h) > 0.2


_TEXTLESS = {}


def textless_page(doc, pno):
    """Bản sao trang đã xoá toàn bộ chữ (giữ hình, ảnh) – để chụp nền của khung có chữ mà chữ vẫn sửa được."""
    if pno not in _TEXTLESS:
        tmp = pymupdf.open()
        tmp.insert_pdf(doc, from_page=pno, to_page=pno)
        pg = tmp[0]
        pg.add_redact_annot(pg.rect)
        pg.apply_redactions(images=pymupdf.PDF_REDACT_IMAGE_NONE, graphics=pymupdf.PDF_REDACT_LINE_ART_NONE, text=pymupdf.PDF_REDACT_TEXT_REMOVE)
        _TEXTLESS[pno] = (tmp, pg)
    return _TEXTLESS[pno][1]


def solid_png(hexcol: str) -> bytes:
    pix = pymupdf.Pixmap(pymupdf.csRGB, pymupdf.IRect(0, 0, 8, 8), False)
    pix.set_rect(pix.irect, tuple(int(hexcol[i:i + 2], 16) for i in (0, 2, 4)))
    return pix.tobytes("png")


def render_png(page, rect, dpi=200) -> bytes:
    clip = pymupdf.Rect(rect) & page.rect
    pix = page.get_pixmap(clip=clip, dpi=dpi, alpha=False)
    return pix.tobytes("png")


def image_png(doc, page, info) -> bytes:
    """Ảnh raster: lấy dữ liệu gốc (kể cả mặt nạ trong suốt); không lấy được thì chụp vùng."""
    try:
        xref = info.get("xref", 0)
        if xref > 0 and abs(info.get("transform", (1, 0, 0, 1))[1]) < 1e-3:
            pix = pymupdf.Pixmap(doc, xref)
            smask = doc.xref_get_key(xref, "SMask")
            if smask[0] == "xref":
                mask = pymupdf.Pixmap(doc, int(smask[1].split()[0]))
                if mask.width == pix.width and mask.height == pix.height:
                    pix = pymupdf.Pixmap(pymupdf.Pixmap(pymupdf.csRGB, pix) if pix.colorspace and pix.colorspace.n != 3 else pix, mask)
            if pix.colorspace and pix.colorspace.n not in (1, 3):
                pix = pymupdf.Pixmap(pymupdf.csRGB, pix)
            if pix.width * pix.height > 16:
                return pix.tobytes("png")
    except Exception:
        pass
    return render_png(page, info["bbox"])


# ============================================================== Bảng


def cluster_indices(rects, pad):
    """Gom các hình chữ nhật chạm nhau (sau khi nới `pad`) – quét theo trục x, lặp tới khi ổn định."""
    boxes = [pymupdf.Rect(r) for r in rects]
    groups = [[i] for i in range(len(boxes))]
    bounds = [b + (-pad, -pad, pad, pad) for b in boxes]
    changed = True
    while changed and len(groups) > 1:
        changed = False
        order = sorted(range(len(groups)), key=lambda k: bounds[k].x0)
        parent = list(range(len(groups)))

        def find(i):
            while parent[i] != i:
                parent[i] = parent[parent[i]]
                i = parent[i]
            return i

        for a, i in enumerate(order):
            for j in order[a + 1:]:
                if bounds[j].x0 > bounds[i].x1:
                    break
                if bounds[i].intersects(bounds[j]) and find(i) != find(j):
                    parent[find(i)] = find(j)
                    changed = True
        merged = defaultdict(list)
        for k in range(len(groups)):
            merged[find(k)].append(k)
        groups = [[i for k in ks for i in groups[k]] for ks in merged.values()]
        bounds = [rect_union(boxes[i] for i in g) + (-pad, -pad, pad, pad) for g in groups]
    return groups


def table_regions(rules):
    """Vùng bảng = cụm đường kẻ nối nhau có ≥ 2 đường ngang và ≥ 2 đường dọc (không cần mô hình ML)."""
    rects = [pymupdf.Rect(r["rect"]) for r in rules]
    parent = list(range(len(rects)))

    def find(i):
        while parent[i] != i:
            parent[i] = parent[parent[i]]
            i = parent[i]
        return i

    grown = [r + (-2.5, -2.5, 2.5, 2.5) for r in rects]
    order = sorted(range(len(rects)), key=lambda i: rects[i].x0)
    for a_i, i in enumerate(order):
        for j in order[a_i + 1:]:
            if grown[j].x0 > grown[i].x1:
                break
            if grown[i].intersects(grown[j]):
                parent[find(i)] = find(j)
    groups = defaultdict(list)
    for i in range(len(rects)):
        groups[find(i)].append(rects[i])
    out = []
    for g in groups.values():
        box = rect_union(g)
        h = [r for r in g if r.width > r.height and r.width > 0.3 * box.width]
        v = [r for r in g if r.height >= r.width and r.height > 0.3 * box.height]
        hy = cluster_positions([(r.y0 + r.y1) / 2 for r in h], 5)
        vx = cluster_positions([(r.x0 + r.x1) / 2 for r in v], 5)
        long_h = [r for r in g if r.width > r.height]
        long_v = [r for r in g if r.height >= r.width]
        if (len(hy) >= 2 or sum(r.width for r in long_h) > 2 * box.width) and (len(vx) >= 2 or sum(r.height for r in long_v) > 2 * box.height) and box.width > 30 and box.height > 12:
            out.append(tuple(box))
    return out


def cluster_positions(values, tol):
    """Gom toạ độ gần nhau: trả danh sách (giá trị trung bình, số phần tử, [giá trị])."""
    groups = []
    for v in sorted(values):
        if groups and v - groups[-1][-1] <= tol:
            groups[-1].append(v)
        else:
            groups.append([v])
    return groups


@dataclass
class TableCell:
    r: int
    c: int
    rs: int = 1
    cs: int = 1
    fill: str | None = None
    lines: list = field(default_factory=list)
    paras: list = field(default_factory=list)
    valign: str = "top"
    borders: dict = field(default_factory=dict)


@dataclass
class TableBlock:
    rect: tuple
    xs: list
    ys: list
    cells: list
    top: float = 0.0
    bottom: float = 0.0
    page_break: bool = False
    before: float = 0.0


def build_table(region, rules, fills, lines):
    """Dựng lưới bảng từ đường kẻ trong vùng; gộp ô khi thiếu đường ngăn; nền ô từ hình tô màu."""
    x0, y0, x1, y1 = region
    hs = [s for s in rules if (s["rect"][2] - s["rect"][0]) > (s["rect"][3] - s["rect"][1])]
    vs = [s for s in rules if (s["rect"][3] - s["rect"][1]) >= (s["rect"][2] - s["rect"][0])]

    def boundaries(segs, axis, tol=5.0):
        mids = [((s["rect"][1] + s["rect"][3]) / 2 if axis == "y" else (s["rect"][0] + s["rect"][2]) / 2, s) for s in segs]
        groups = []
        for v, s in sorted(mids, key=lambda t: t[0]):
            if groups and v - groups[-1]["vals"][-1] <= tol:
                groups[-1]["vals"].append(v)
                groups[-1]["segs"].append(s)
            else:
                groups.append({"vals": [v], "segs": [s]})
        out = []
        for g in groups:
            sub = cluster_positions(g["vals"], 1.2)
            thick = max(min(s["rect"][2] - s["rect"][0], s["rect"][3] - s["rect"][1]) for s in g["segs"])
            short = sum(1 for s in g["segs"] if max(s["rect"][2] - s["rect"][0], s["rect"][3] - s["rect"][1]) < 3)
            style = "double" if len(sub) >= 2 else "dotted" if short >= 4 and short >= len(g["segs"]) * 0.6 else "single"
            out.append({"pos": statistics.mean(g["vals"]), "segs": g["segs"], "style": style, "width": thick})
        return out

    ylines = [b for b in boundaries(hs, "y") if sum(s["rect"][2] - s["rect"][0] for s in b["segs"]) >= (x1 - x0) * 0.08]
    xlines = [b for b in boundaries(vs, "x") if sum(s["rect"][3] - s["rect"][1] for s in b["segs"]) >= (y1 - y0) * 0.08]
    if len(ylines) < 2 or len(xlines) < 2:
        return None
    ys = [b["pos"] for b in ylines]
    xs = [b["pos"] for b in xlines]
    R, C = len(ys) - 1, len(xs) - 1

    def covered(bnd, a0, a1, axis):
        tot = 0.0
        for s in bnd["segs"]:
            r = s["rect"]
            tot += overlap_1d(r[0], r[2], a0, a1) if axis == "h" else overlap_1d(r[1], r[3], a0, a1)
        return tot >= (a1 - a0) * 0.5

    owner = [[None] * C for _ in range(R)]
    cells = []
    for r in range(R):
        for c in range(C):
            if owner[r][c] is not None:
                continue
            cs = 1
            while c + cs < C and not covered(xlines[c + cs], ys[r], ys[r + 1], "v"):
                cs += 1
            rs = 1
            while r + rs < R and not covered(ylines[r + rs], xs[c], xs[c + cs], "h"):
                rs += 1
            cell = TableCell(r, c, rs, cs)
            for rr in range(r, r + rs):
                for cc in range(c, c + cs):
                    owner[rr][cc] = cell
            box = (xs[c], ys[r], xs[c + cs], ys[r + rs])
            best = None
            for f in fills:
                a = inter_area(f["rect"], box)
                if a >= area(box) * 0.45 and (best is None or a > best[0]):
                    best = (a, f)
            if best:
                cell.fill = color_hex(best[1]["fill"])
            cell.borders = {
                "top": ylines[r]["style"], "bottom": ylines[r + rs]["style"], "left": xlines[c]["style"], "right": xlines[c + cs]["style"],
                "top_w": ylines[r]["width"], "bottom_w": ylines[r + rs]["width"], "left_w": xlines[c]["width"], "right_w": xlines[c + cs]["width"],
            }
            cells.append(cell)
    for ln in lines:
        cx, cy = (ln.x0 + ln.x1) / 2, (ln.y0 + ln.y1) / 2
        r = next((i for i in range(R) if ys[i] <= cy <= ys[i + 1]), None)
        c = next((i for i in range(C) if xs[i] <= cx <= xs[i + 1]), None)
        if r is not None and c is not None:
            owner[r][c].lines.append(ln)
    for cell in cells:
        if cell.lines:
            top = min(l.y0 for l in cell.lines) - ys[cell.r]
            bot = ys[cell.r + cell.rs] - max(l.y1 for l in cell.lines)
            if top > 4 and abs(top - bot) < max(4, 0.25 * (top + bot)):
                cell.valign = "center"
            elif bot < 3 < top:
                cell.valign = "bottom"
    return TableBlock(region, xs, ys, cells, top=ys[0], bottom=ys[-1])


# ============================================================== Dựng đoạn văn


def merge_baseline_lines(lines, size_hint=12.0):
    """Gộp các mảnh dòng cùng đường chân chữ (MuPDF tách khi khoảng cách lớn: chữ căn đều, tab)."""
    lines = sorted(lines, key=lambda l: (round(l.base), l.x0))
    rows = []
    for ln in lines:
        row = next((r for r in rows if abs(r[0].base - ln.base) <= max(1.5, 0.25 * ln.size)
                    and all(overlap_1d(ln.x0, ln.x1, q.x0, q.x1) <= 1 for q in r)), None)
        if row is not None:
            row.append(ln)
            row.sort(key=lambda l: l.x0)
        else:
            rows.append([ln])
    # dòng chữ nhỏ nằm lọt trong dải dọc của một dòng lớn hơn (tên glyph 2 tầng, chú thích nhỏ cạnh hàng bảng):
    # gộp vào dòng lớn – nếu để thành đoạn riêng, Word xếp chồng lên nhau và trang bị dài ra
    rows.sort(key=lambda r: -max(l.size for l in r))
    merged = []
    for r in rows:
        y0, y1 = min(l.y0 for l in r), max(l.y1 for l in r)
        sz = max(l.size for l in r)
        host = None
        for m in merged:
            my0, my1 = min(l.y0 for l in m), max(l.y1 for l in m)
            msz = max(l.size for l in m)
            if (sz <= 0.85 * msz and overlap_1d(y0, y1, my0, my1) >= 0.3 * (y1 - y0)
                    and not any(overlap_1d(a.x0, a.x1, b.x0, b.x1) > 0.5 for a in r for b in m if b.size > 0.85 * msz)):
                host = m
                break
        if host is not None:
            host.extend(r)
            host.sort(key=lambda l: (l.x0, l.y0))
        else:
            merged.append(r)
    return merged


def segments_for(row, tab_starts, size):
    """Mảnh dòng → danh sách ("text", [Char]) / ("tab", None), xác định tab hay dấu cách."""
    segs = []
    for i, piece in enumerate(row):
        if i:
            gap = piece.x0 - row[i - 1].x1
            aligned = any(abs(piece.x0 - t) <= 1.5 for t in tab_starts)
            if gap >= 2.5 * size or (aligned and gap > 0.6 * size):
                segs.append(("tab", piece.x0))
            else:
                prev = row[i - 1].chars[-1]
                segs.append(("text", [Char(" ", row[i - 1].x1, prev.y0, piece.x0, prev.y1, prev.font, prev.bold, prev.italic, prev.size, prev.color, prev.base)]))
        segs.append(("text", list(piece.chars)))
    return segs


def is_leader_row(row):
    return bool(LEADER_RE.match(row.text)) and row.R - row.x1 < 6


def has_tab(row, tab_starts):
    return any(s[0] == "tab" for s in segments_for(row.pieces, tab_starts, row.size))


LEADER_RE = re.compile(r"^(.*?\S)\s*([.…·_]{4,})\s*(\S{1,8})$")
BULLET_RE = re.compile(r"^([•●▪◦‣⁃–—\-*]|[--]|\d{1,2}[.)]|[a-zA-Z][.)]|[ivxIVX]{1,4}[.)])$")


@dataclass
class Row:
    pieces: list
    x0: float
    x1: float
    y0: float
    y1: float
    base: float
    size: float
    L: float  # lề trái hiệu dụng (sau khi trừ ảnh nổi/drop cap)
    R: float

    @property
    def text(self):
        return " ".join(p.text for p in self.pieces)

    def first_word_width(self):
        chars = self.pieces[0].chars
        end = next((i for i, c in enumerate(chars) if not c.c.strip()), len(chars))
        return chars[end - 1].x1 - chars[0].x0 if end else 0


def build_paragraphs(lines, L, R, obstacles, tab_starts=None, center_tol=4.0):
    """
    Dòng trong một vùng chảy chữ (cột/ô/header) → đoạn văn.
    obstacles: hình chữ nhật (ảnh nổi, drop cap) khiến dòng hẹp lại – dùng để không ngắt đoạn sai.
    """
    rows_raw = merge_baseline_lines(lines)
    rows = []
    for pieces in rows_raw:
        x0, x1 = pieces[0].x0, max(p.x1 for p in pieces)
        y0, y1 = min(p.y0 for p in pieces), max(p.y1 for p in pieces)
        Le, Re = L, R
        for ob in obstacles:
            if overlap_1d(ob[1], ob[3], y0, y1) > 0.3 * (y1 - y0):
                if ob[2] <= x0 + 2 and ob[2] > Le:
                    Le = ob[2]
                elif ob[0] >= x1 - 2 and ob[0] < Re:
                    Re = ob[0]
        size = max(p.size for p in pieces)
        main = [p.base for p in pieces if p.size >= 0.85 * size]
        rows.append(Row(pieces, x0, x1, y0, y1, statistics.mean(main), size, Le, Re))
    rows.sort(key=lambda r: r.y0)
    if tab_starts is None:
        starts = Counter(round(p.x0) for r in rows for p in r.pieces[1:])
        tab_starts = [x for x, n in starts.items() if n >= 2]
    paras: list[list[Row]] = []
    for row in rows:
        if not paras:
            paras.append([row])
            continue
        prev = paras[-1][-1]
        pitch = row.base - prev.base
        new = False
        size_change = abs(row.size - prev.size) > 0.6 or is_leader_row(prev) or is_leader_row(row)
        if pitch > max(prev.size, row.size) * 1.55 or pitch <= 0 or size_change:
            new = True
        elif BULLET_RE.match(row.pieces[0].text.split(" ")[0] if row.pieces[0].text else "") or has_tab(row, tab_starts) or has_tab(prev, tab_starts):
            new = True
        else:
            avail = prev.R - prev.x1
            # dòng trước còn chỗ cho từ đầu tiên của dòng này → dòng trước kết thúc đoạn
            if avail > row.first_word_width() + 0.4 * row.size:
                prev_center = (prev.x0 + prev.x1) / 2
                mid = (prev.L + prev.R) / 2
                centered = abs(prev_center - mid) < center_tol and prev.x0 - prev.L > 2 * row.size and abs((row.x0 + row.x1) / 2 - mid) < center_tol
                new = not centered
            elif len(paras[-1]) >= 2:
                # thụt đầu dòng mới ở dòng sau so với dòng giữa đoạn → đoạn mới
                body_x = paras[-1][-1].x0 - paras[-1][-1].L
                if (row.x0 - row.L) - body_x > 0.8 * row.size:
                    new = True
        if new:
            paras.append([row])
        else:
            paras[-1].append(row)

    out = []
    for prows in paras:
        p = Para(lines=prows)
        p.top, p.bottom = prows[0].y0, prows[-1].y1
        bases = [r.base for r in prows]
        size = max(r.size for r in prows)
        p.pitch = statistics.median([b - a for a, b in zip(bases, bases[1:])]) if len(prows) > 1 else (prows[0].y1 - prows[0].y0)
        # khung đoạn như Word dựng (n dòng × giãn dòng cố định), canh giữa dòng đầu — để khoảng cách trước tính nhất quán, không cộng dồn sai
        lh0 = prows[0].y1 - prows[0].y0
        p.top = prows[0].y0 - (p.pitch - lh0) / 2
        p.bottom = p.top + len(prows) * p.pitch
        # căn lề
        mids = [((r.x0 + r.x1) / 2, (r.L + r.R) / 2) for r in prows]
        lefts = [r.x0 - r.L for r in prows]
        rights = [r.R - r.x1 for r in prows]
        tabbed = any(has_tab(r, tab_starts) for r in prows)
        if not tabbed and all(abs(a - b) < center_tol for a, b in mids) and min(lefts) > size and min(rights) > size:
            p.align = "center"
        elif all(rt < 2.5 for rt in rights) and max(lefts) - min(lefts) > 2 and len(prows) <= 2 and min(lefts) > 3 * size:
            p.align = "right"
        elif len(prows) >= 2 and all(rt < max(3, 0.3 * size) for rt in rights[:-1]):
            spaces = sum(1 for r in prows[:-1] for pc in r.pieces for c in pc.chars if c.c == " ")
            p.align = "justify" if spaces or any(len(r.pieces) > 1 for r in prows[:-1]) else "left"
        elif len(prows) == 1 and rights[0] < 2.5 and lefts[0] > 0.45 * (R - L):
            p.align = "right"
        else:
            p.align = "left"
        if p.align == "left" or p.align == "justify":
            body = [r.x0 - r.L for r in prows[1:]] or [prows[0].x0 - prows[0].L]
            p.left = max(0.0, min(body))
            p.first = (prows[0].x0 - prows[0].L) - p.left
        elif p.align == "right":
            p.right = max(0.0, min(rights))
        # các dòng
        for r in prows:
            segs = segments_for(r.pieces, tab_starts, r.size)
            p.segments.append(segs)
        # tab: vị trí đầu mảnh sau tab (tính từ lề trái vùng)
        tabs = sorted({round(s[1] - L, 1) for line in p.segments for s in line if s[0] == "tab"})
        p.tabs = [(t, "left", None) for t in tabs]
        # dòng mục lục "Tiêu đề ........ 3" → tab phải có dấu chấm dẫn
        if len(prows) == 1:
            text = "".join(c.c for s in p.segments[0] if s[0] == "text" for c in s[1])
            m = LEADER_RE.match(text)
            if m and prows[0].R - prows[0].x1 < 6:
                p.tabs = [t for t in p.tabs if t[0] < prows[0].x1 - L - 40] + [(round(R - L, 1), "right", "dot")]
                p.segments = [leader_segments(p.segments[0], m)]
        out.append(p)
    return out


def leader_segments(segs, m):
    """Thay chuỗi dấu chấm dẫn bằng tab phải."""
    head, tail = m.group(1), m.group(3)
    flat = []
    for s in segs:
        if s[0] == "tab":
            flat.append(s)
        else:
            flat.extend(("char", c) for c in s[1])
    text = "".join(x[1].c if x[0] == "char" else "\t" for x in flat)
    # vị trí kết thúc phần tiêu đề và bắt đầu phần số trang trong chuỗi phẳng
    head_end = len(text.rstrip()) - len(tail)
    head_end = text.rfind(head[-1], 0, head_end) + 1 if head else 0
    tail_start = len(text.rstrip()) - len(tail)
    out, cur = [], []
    for i, x in enumerate(flat):
        if i == head_end:
            if cur:
                out.append(("text", cur))
            cur = []
            out.append(("tab", None))
        if head_end <= i < tail_start:
            continue
        if x[0] == "tab":
            if cur:
                out.append(("text", cur))
                cur = []
            out.append(x)
        else:
            cur.append(x[1])
    if cur:
        out.append(("text", cur))
    return out


# ============================================================== Phân tích trang


@dataclass
class ColumnRegion:
    top: float
    bottom: float
    columns: list  # [(L, R, [Para])]
    sep: bool = False
    page_break: bool = False
    before: float = 0.0


@dataclass
class FigureBlock:
    fig: Figure
    top: float
    bottom: float
    align: str = "left"
    left: float = 0.0
    page_break: bool = False
    before: float = 0.0
    figs: list = field(default_factory=list)  # nhiều hình cùng hàng ngang (đặt bằng tab)


def norm_hf(text):
    return re.sub(r"\d+", "#", re.sub(r"\s+", " ", text)).strip()


def detect_header_footer(pages_lines, heights):
    """Dòng ở 15% trên / 12% dưới lặp lại (bỏ khác biệt chữ số) trên ≥ một nửa số trang."""
    n = len(pages_lines)
    if n < 2:
        return set()
    seen = defaultdict(dict)
    for pi, lines in enumerate(pages_lines):
        h = heights[pi]
        for ln in lines:
            zone = "h" if ln.y1 < h * 0.15 else "f" if ln.y0 > h * 0.88 else None
            if zone:
                seen[(zone, norm_hf(ln.text), round(ln.y0 / 4))][pi] = tuple(int(x) for x in re.findall(r"\d+", ln.text)[:6])
    need = max(2, math.ceil(n * 0.5))
    keys = set()
    for k, v in seen.items():
        if len(v) < need:
            continue
        nums = list(v.values())
        if any(nums) and len(set(nums)) > 1:
            # chữ số thay đổi giữa các trang: chỉ là header/footer khi đó là số trang (tăng đều theo trang);
            # "Chương 1", "Chương 3"… là nội dung riêng của trang, không được gộp thành một header chung
            if len({len(t) for t in nums}) > 1 or not all(t for t in nums):
                continue
            diffs = [i for i in range(len(nums[0])) if len({t[i] for t in nums}) > 1]
            if len(diffs) != 1 or len({v[pi][diffs[0]] - pi for pi in v}) != 1:
                continue
        keys.add(k)
    # trang nào cũng chỉ còn header/footer (không có thân) → nhận diện sai, bỏ
    empty = 0
    for pi, lines in enumerate(pages_lines):
        h = heights[pi]
        body = [ln for ln in lines if not any(((("h" if ln.y1 < h * 0.15 else "f" if ln.y0 > h * 0.88 else None), norm_hf(ln.text), round(ln.y0 / 4)) == k) for k in keys)]
        if lines and not body:
            empty += 1
    if empty > n / 2:
        return set()
    return keys


def analyze_page(doc, page, lines, hf_keys, body_L, body_R):
    h = page.rect.height
    header, footer, body = [], [], []
    for ln in lines:
        zone = "h" if ln.y1 < h * 0.15 else "f" if ln.y0 > h * 0.88 else None
        if zone and (zone, norm_hf(ln.text), round(ln.y0 / 4)) in hf_keys:
            (header if zone == "h" else footer).append(ln)
        else:
            body.append(ln)
    # một dòng nhìn thấy chỉ thuộc header/footer khi mọi mảnh cùng đường chân chữ đều lặp lại
    for group in (header, footer):
        for ln in list(group):
            if any(abs(b.base - ln.base) < 2 and (b.y1 < h * 0.15 or b.y0 > h * 0.88) for b in body):
                group.remove(ln)
                body.append(ln)
    segs = drawing_segments(page)
    # Word xuất viền chấm/gạch của bảng thành hàng trăm ảnh nhỏ 1px lát cạnh nhau → coi là đoạn kẻ
    image_infos = []
    for info in page.get_image_info(xrefs=True):
        r = info["bbox"]
        w, hh = r[2] - r[0], r[3] - r[1]
        if min(w, hh) <= 1.6 and max(w, hh) <= 12:
            segs.append({"rect": tuple(r), "fill": (0, 0, 0), "stroke": None, "width": min(w, hh), "dashed": True, "complex": False})
        else:
            image_infos.append(info)
    hdr_bottom = max((l.y1 for l in header), default=0)
    ftr_top = min((l.y0 for l in footer), default=h)
    # nền trang: một hình tô màu phủ ≥ 80% trang
    page_area = page.rect.width * page.rect.height
    background = None
    for sg in list(segs):
        if not sg["complex"] and sg["fill"] is not None and area(sg["rect"]) >= 0.8 * page_area:
            if luminance(sg["fill"]) < 0.985:
                background = color_hex(sg["fill"])
            segs.remove(sg)
    rules = [s for s in segs if is_rule(s)]
    # đường kẻ header/footer (dài ≥ 60% bề rộng, nằm sát dưới header / trên footer)
    hf_rules = {"h": [], "f": []}
    for s in rules:
        r = s["rect"]
        if (r[2] - r[0]) >= (body_R - body_L) * 0.6 and (r[3] - r[1]) < (r[2] - r[0]):
            if header and hdr_bottom - 2 <= r[1] <= hdr_bottom + 18:
                hf_rules["h"].append(s)
            elif footer and ftr_top - 18 <= r[3] <= ftr_top + 2:
                hf_rules["f"].append(s)
    used = {id(s) for v in hf_rules.values() for s in v}

    # ---- bảng
    tables = []
    tables = []
    table_rects = []
    found = table_regions([x for x in rules if id(x) not in used])
    for t in found:
        reg = pymupdf.Rect(t) + (-4, -4, 4, 4)
        if reg.height < 12 or reg.width < 40:
            continue
        in_rules = [s for s in rules if id(s) not in used and pymupdf.Rect(s["rect"]).intersects(reg)]
        fills = [s for s in segs if not s["complex"] and s["fill"] is not None and 0.35 < luminance(s["fill"]) < 0.985 and pymupdf.Rect(s["rect"]).intersects(reg)]
        in_lines = [l for l in body if inter_area(l.rect, tuple(reg)) > 0.6 * area(l.rect)]
        tb = build_table(tuple(reg), in_rules, fills, in_lines)
        if tb and len(tb.cells) >= 2:
            tables.append(tb)
            table_rects.append(tuple(reg))
            used.update(id(s) for s in in_rules)
            used.update(id(s) for s in fills)
            body = [l for l in body if l not in in_lines]

    # ---- vạch ngăn cột: đường dọc dài trong vùng thân
    vrules = [s for s in rules if id(s) not in used and (s["rect"][3] - s["rect"][1]) > 60 and (s["rect"][2] - s["rect"][0]) < 3]

    # ---- hình: ảnh raster + đồ hoạ phức tạp + công thức
    items = []  # (rect, kind)
    for info in image_infos:
        r = pymupdf.Rect(info["bbox"]) & page.rect
        if r.width > 2 and r.height > 2 and not any(inter_area(tuple(r), t) > 0.8 * area(tuple(r)) for t in table_rects):
            items.append({"rect": tuple(r), "kind": "image", "info": info})
    for s in segs:
        if id(s) in used or s in vrules:
            continue
        r = s["rect"]
        if any(inter_area(r, t) > 0.5 * area(r) for t in table_rects):
            continue
        col = s["fill"] if s["fill"] is not None else s["stroke"]
        if col is None:
            continue
        thin_rule = is_rule(s) and max(r[2] - r[0], r[3] - r[1]) > 20
        white_bg = s["fill"] is not None and luminance(s["fill"]) > 0.985 and s["stroke"] is None
        if white_bg or (r[2] - r[0]) * (r[3] - r[1]) < 1:
            continue
        if thin_rule:
            items.append({"rect": r, "kind": "rule"})
            continue
        items.append({"rect": r, "kind": "vector", "complex": s["complex"]})
    math_lines = [l for l in body if sum(1 for c in l.chars if "Math" in c.font) >= max(1, 0.5 * len(l.chars))]
    for l in math_lines:
        items.append({"rect": l.rect, "kind": "math"})
    # gom cụm (nới 6pt) – cụm có vector/công thức hoặc nhiều ảnh chồng nhau → chụp ảnh cả vùng
    pool = [it for it in items if it["kind"] != "rule"]
    clusters = [{"rect": pymupdf.Rect(rect_union(pool[i]["rect"] for i in g)), "items": [pool[i] for i in g]} for g in cluster_indices([it["rect"] for it in pool], 6)]
    # hình trang trí rất nhỏ (gạch chân, dấu, ô vuông…) với số lượng lớn: bỏ để tránh hàng nghìn ảnh vụn
    tiny = [c for c in clusters if c["rect"].width < 10 and c["rect"].height < 10 and not any(i["kind"] in ("image", "math") for i in c["items"])]
    if len(tiny) > 20:
        clusters = [c for c in clusters if c not in tiny]
    figures = []
    for cl in clusters:
        rect = cl["rect"]
        kinds = Counter(i["kind"] for i in cl["items"])
        if rect.width < 4 or rect.height < 4:
            continue
        inside = [l for l in body if inter_area(l.rect, tuple(rect)) > 0.6 * area(l.rect)]
        simple_box = kinds.get("image", 0) == 0 and kinds.get("math", 0) == 0 and all(not i.get("complex") for i in cl["items"])
        if kinds.get("vector", 0) == 0 and kinds.get("math", 0) == 0 and kinds.get("image", 0) == 1 and not inside:
            info = cl["items"][0]["info"]
            fig = Figure(tuple(rect), image_png(doc, page, info), kind="image")
        elif inside and simple_box:
            # khung/ô màu có chữ: nền thành ảnh phía sau, chữ giữ nguyên để sửa được
            fig = Figure(tuple(rect), render_png(textless_page(doc, page.number), rect, dpi=150), kind="box", floating=True, behind=True)
        else:
            # chữ nằm trong vùng (chữ trên SmartArt, trong công thức…) thuộc về ảnh chụp
            inside = [l for l in body if inter_area(l.rect, tuple(rect)) > 0.6 * area(l.rect)]
            if inside:
                rect |= rect_union(l.rect for l in inside)
            body = [l for l in body if l not in inside]
            fig = Figure(tuple(rect + (-1, -1, 1, 1)), render_png(page, rect + (-1, -1, 1, 1), dpi=220), kind="snapshot")
        figures.append(fig)
    if background:
        figures.append(Figure(tuple(page.rect), solid_png(background), kind="background", floating=True, behind=True))
    return header, footer, hf_rules, body, tables, figures, vrules


def find_columns(lines, figures, L, R, vrules):
    """Vùng hai cột: dòng nằm gọn hai bên một khe dọc, không dòng nào vắt qua."""
    if len(lines) < 6:
        return []
    candidates = {round((L + R) / 2)}
    for v in vrules:
        candidates.add(round((v["rect"][0] + v["rect"][2]) / 2))
    best = []
    for split in candidates:
        srt = sorted(lines, key=lambda l: l.y0)
        regions, cur = [], []
        for ln in srt:
            if ln.x1 < split - 2 or ln.x0 > split + 2:
                cur.append(ln)
            else:
                if cur:
                    regions.append(cur)
                cur = []
        if cur:
            regions.append(cur)
        for reg in regions:
            left = [l for l in reg if l.x1 < split]
            right = [l for l in reg if l.x0 > split]
            if len(left) >= 3 and len(right) >= 3 and overlap_1d(min(l.y0 for l in left), max(l.y1 for l in left), min(l.y0 for l in right), max(l.y1 for l in right)) > 20:
                best.append((split, reg, left, right))
    # bỏ vùng trùng (giữ vùng nhiều dòng nhất)
    best.sort(key=lambda t: -len(t[1]))
    out = []
    for b in best:
        if not any(set(map(id, b[1])) & set(map(id, o[1])) for o in out):
            out.append(b)
    return out


# ============================================================== Ghi DOCX


def set_cell_margins_zero(tbl, left=0, right=0):
    tblPr = tbl._tbl.tblPr
    mar = parse_xml(f'<w:tblCellMar {nsdecls("w")}><w:top w:w="0" w:type="dxa"/><w:left w:w="{int(left * 20)}" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="{int(right * 20)}" w:type="dxa"/></w:tblCellMar>')
    tblPr.append(mar)


BORDER_STYLE = {"single": "single", "double": "double", "dotted": "dotted", "none": "nil"}


class Writer:
    def __init__(self, page_w, page_h, margins, header_dist, footer_dist):
        self.doc = Document()
        # python-docx quét toàn tài liệu để lấy id ảnh mới (O(n²)) – dùng bộ đếm
        from docx.parts.story import StoryPart

        counter = {"n": 5000}

        def next_id(_self):
            counter["n"] += 1
            return counter["n"]

        StoryPart.next_id = property(next_id)
        self.page_w, self.page_h = page_w, page_h
        self.margins = margins  # (top, right, bottom, left)
        self.header_dist, self.footer_dist = header_dist, footer_dist
        sec = self.doc.sections[0]
        sec.page_width, sec.page_height = Pt(page_w), Pt(page_h)
        sec.top_margin, sec.right_margin, sec.bottom_margin, sec.left_margin = (Pt(m) for m in margins)
        sec.header_distance, sec.footer_distance = Pt(header_dist), Pt(footer_dist)
        normal = self.doc.styles["Normal"]
        normal.paragraph_format.space_after = Pt(0)
        normal.paragraph_format.space_before = Pt(0)
        normal.paragraph_format.line_spacing = 1.0
        normal.font.size = Pt(12)
        # bỏ khoảng cách mặc định của đoạn trống đầu tiên trong tài liệu mới
        body = self.doc.element.body
        for p in list(body.iterchildren(qn("w:p"))):
            body.remove(p)
        self.body = body
        self.figure_id = 1
        self.last_para = None

    # ---------- đoạn văn
    def para_xml(self, p: Para, parent, area_L):
        para = parent.add_paragraph()
        pf = para.paragraph_format
        pf.alignment = {"left": WD_ALIGN_PARAGRAPH.LEFT, "center": WD_ALIGN_PARAGRAPH.CENTER, "right": WD_ALIGN_PARAGRAPH.RIGHT, "justify": WD_ALIGN_PARAGRAPH.JUSTIFY}[p.align]
        pf.space_before = Pt(max(0.0, round(p.before, 1)))
        pf.space_after = Pt(0)
        if p.pitch > 0:
            pf.line_spacing = Pt(round(p.pitch, 1))
            pPr = para._p.get_or_add_pPr()
            sp = pPr.find(qn("w:spacing"))
            if sp is not None:
                sp.set(qn("w:lineRule"), "exact" if p.dropcap is None else "atLeast")
        if p.left:
            pf.left_indent = Pt(round(p.left, 1))
        right = p.right
        if p.align == "left" and len(p.lines) == 1 and p.dropcap is None:
            # dòng đơn canh trái: cho phép lấn lề phải một chút để font thay thế rộng hơn không bị xuống dòng (không đổi vị trí chữ)
            right = min(right, -24.0)
        if right:
            pf.right_indent = Pt(round(right, 1))
        if p.first:
            pf.first_line_indent = Pt(round(p.first, 1))
        if p.page_break:
            pf.page_break_before = True
        pPr = para._p.get_or_add_pPr()
        if p.tabs:
            tabs = OxmlElement("w:tabs")
            for pos, kind, leader in p.tabs:
                t = OxmlElement("w:tab")
                t.set(qn("w:val"), kind)
                if leader:
                    t.set(qn("w:leader"), leader)
                t.set(qn("w:pos"), str(int(max(0, pos) * 20)))
                tabs.append(t)
            pPr.append(tabs)
        borders = []
        if p.border_bottom:
            borders.append(("bottom", p.border_bottom))
        if p.border_top:
            borders.append(("top", p.border_top))
        if borders:
            pbdr = OxmlElement("w:pBdr")
            for side, style in borders:
                e = OxmlElement(f"w:{side}")
                e.set(qn("w:val"), style)
                e.set(qn("w:sz"), "12" if style != "single" else "6")
                e.set(qn("w:space"), "1")
                e.set(qn("w:color"), "000000")
                pbdr.append(e)
            pPr.append(pbdr)
        for li, line in enumerate(p.segments):
            if li:
                pass  # dòng tự xuống theo khổ; không chèn ngắt dòng cứng
            for kind, payload in line:
                if kind == "tab":
                    para.add_run().add_tab()
                    continue
                self.add_runs(para, payload, p.page_field)
            if li < len(p.segments) - 1:
                # nối dòng bằng dấu cách (từ cuối dòng và đầu dòng sau không dính nhau)
                last = line[-1][1] if line and line[-1][0] == "text" else None
                if last and last[-1].c not in "-­":
                    self.add_runs(para, [Char(" ", 0, 0, 0, 0, last[-1].font, last[-1].bold, last[-1].italic, last[-1].size, last[-1].color, 0)], False)
        self.last_para = para
        return para

    def add_runs(self, para, chars, page_field):
        groups = []
        for c in chars:
            key = (c.font, c.bold, c.italic, round(c.size * 2), c.color)
            if groups and groups[-1][0] == key:
                groups[-1][1].append(c)
            else:
                groups.append((key, [c]))
        for (font, bold, italic, hp, col), objs in groups:
            cs = [c.c for c in objs]
            self.cur_spacing = fit_spacing(objs, font, bold, italic, hp / 2)
            text = xml_safe("".join(cs))
            if not text:
                continue
            parts = [text]
            if page_field:
                parts = re.split(r"(\d+)", text)
            for i, part in enumerate(parts):
                if not part:
                    continue
                if page_field and i % 2 == 1:
                    self.page_field(para, font, bold, italic, hp, col)
                    continue
                run = para.add_run(part)
                self.style_run(run, font, bold, italic, hp, col)
        self.cur_spacing = 0

    def style_run(self, run, font, bold, italic, hp, col):
        run.font.size = Pt(hp / 2)
        run.font.bold = bold or None
        run.font.italic = italic or None
        rPr = run._r.get_or_add_rPr()
        fonts = OxmlElement("w:rFonts")
        font = xml_safe(font)[:60] or "Times New Roman"
        for k in ("w:ascii", "w:hAnsi", "w:cs", "w:eastAsia"):
            fonts.set(qn(k), font)
        rPr.insert(0, fonts)
        if col and col != "000000":
            c = OxmlElement("w:color")
            c.set(qn("w:val"), col)
            rPr.append(c)
        tw = getattr(self, "cur_spacing", 0)
        if tw:
            sp = OxmlElement("w:spacing")
            sp.set(qn("w:val"), str(tw))
            rPr.append(sp)

    def page_field(self, para, font, bold, italic, hp, col):
        for kind, text in (("begin", None), ("instr", " PAGE "), ("separate", None), ("text", "1"), ("end", None)):
            run = para.add_run()
            self.style_run(run, font, bold, italic, hp, col)
            if kind in ("begin", "separate", "end"):
                f = OxmlElement("w:fldChar")
                f.set(qn("w:fldCharType"), kind)
                run._r.append(f)
            elif kind == "instr":
                t = OxmlElement("w:instrText")
                t.set(qn("xml:space"), "preserve")
                t.text = text
                run._r.append(t)
            else:
                run.text = text

    def dropcap_para(self, parent, p: Para):
        dc = p.dropcap
        para = parent.add_paragraph()
        pPr = para._p.get_or_add_pPr()
        frame = OxmlElement("w:framePr")
        frame.set(qn("w:dropCap"), "drop")
        frame.set(qn("w:lines"), str(max(2, p.dropcap_lines)))
        frame.set(qn("w:wrap"), "around")
        frame.set(qn("w:vAnchor"), "text")
        frame.set(qn("w:hAnchor"), "text")
        pPr.append(frame)
        sp = OxmlElement("w:spacing")
        sp.set(qn("w:before"), str(int(max(0, p.before) * 20)))
        sp.set(qn("w:line"), str(int(dc.size * 0.83 * 20)))
        sp.set(qn("w:lineRule"), "exact")
        pPr.append(sp)
        if p.page_break:
            para.paragraph_format.page_break_before = True
        run = para.add_run(xml_safe(dc.c) or " ")
        self.style_run(run, dc.font, dc.bold, dc.italic, round(dc.size * 2), dc.color)
        pos = OxmlElement("w:position")
        pos.set(qn("w:val"), str(-int(dc.size * 0.25)))
        run._r.get_or_add_rPr().append(pos)
        p.before = 0
        p.page_break = False

    # ---------- ảnh
    def picture_inline(self, para, fig: Figure):
        w, h = fig.rect[2] - fig.rect[0], fig.rect[3] - fig.rect[1]
        run = para.add_run()
        run.add_picture(io.BytesIO(fig.png), width=Emu(int(w * EMU_PER_PT)), height=Emu(int(h * EMU_PER_PT)))
        return run

    def picture_floating(self, para, fig: Figure, behind=None, wrap=None):
        behind = fig.behind if behind is None else behind
        wrap = wrap or ("none" if behind else "square")
        run = self.picture_inline(para, fig)
        inline = run._r.find(".//" + qn("wp:inline"))
        extent = inline.find(qn("wp:extent"))
        graphic = inline.find(qn("a:graphic"))
        docpr = inline.find(qn("wp:docPr"))
        x = int(fig.rect[0] * EMU_PER_PT)
        y = int(fig.rect[1] * EMU_PER_PT)
        self.figure_id += 1
        anchor = parse_xml(
            f'<wp:anchor {nsdecls("wp", "a", "pic", "r")} distT="0" distB="0" distL="57150" distR="57150" simplePos="0" relativeHeight="{251658240 + self.figure_id}" '
            f'behindDoc="{1 if behind else 0}" locked="0" layoutInCell="1" allowOverlap="1">'
            f'<wp:simplePos x="0" y="0"/><wp:positionH relativeFrom="page"><wp:posOffset>{x}</wp:posOffset></wp:positionH>'
            f'<wp:positionV relativeFrom="page"><wp:posOffset>{y}</wp:posOffset></wp:positionV>'
            f'<wp:extent cx="{extent.get("cx")}" cy="{extent.get("cy")}"/><wp:effectExtent l="0" t="0" r="0" b="0"/>'
            f'{"<wp:wrapNone/>" if wrap == "none" else "<wp:wrapSquare wrapText=\"bothSides\"/>"}<wp:docPr id="{1000 + self.figure_id}" name="{docpr.get("name")}"/><wp:cNvGraphicFramePr/></wp:anchor>'
        )
        anchor.append(graphic)
        inline.getparent().replace(inline, anchor)

    # ---------- bảng
    def table(self, tb: TableBlock, area_L, scale_paras):
        rows, cols = len(tb.ys) - 1, len(tb.xs) - 1
        if tb.page_break or tb.before > 1:
            spacer = self.doc.add_paragraph()
            spacer.paragraph_format.space_before = Pt(max(0, tb.before - 1))
            spacer.paragraph_format.line_spacing = Pt(1)
            spacer.paragraph_format.page_break_before = tb.page_break
            r = OxmlElement("w:rPr")
            sz = OxmlElement("w:sz")
            sz.set(qn("w:val"), "2")
            r.append(sz)
            spacer._p.get_or_add_pPr().append(r)
        t = self.doc.add_table(rows=rows, cols=cols)
        t.alignment = WD_TABLE_ALIGNMENT.LEFT
        t.autofit = False
        tblPr = t._tbl.tblPr
        ind = OxmlElement("w:tblInd")
        ind.set(qn("w:w"), str(int((tb.xs[0] - area_L) * 20)))
        ind.set(qn("w:type"), "dxa")
        tblPr.append(ind)
        set_cell_margins_zero(t, 3, 3)
        widths = [tb.xs[i + 1] - tb.xs[i] for i in range(cols)]
        grid = t._tbl.tblGrid
        for gc, w in zip(grid.findall(qn("w:gridCol")), widths):
            gc.set(qn("w:w"), str(int(w * 20)))
        for r in range(rows):
            tr = t.rows[r]._tr
            trPr = tr.get_or_add_trPr()
            hgt = OxmlElement("w:trHeight")
            hgt.set(qn("w:val"), str(int((tb.ys[r + 1] - tb.ys[r]) * 20)))
            hgt.set(qn("w:hRule"), "atLeast")
            trPr.append(hgt)
        for cell in tb.cells:
            c0 = t.cell(cell.r, cell.c)
            if cell.cs > 1 or cell.rs > 1:
                c0 = c0.merge(t.cell(cell.r + cell.rs - 1, cell.c + cell.cs - 1))
            for rr in range(cell.r, cell.r + cell.rs):
                for cc in range(cell.c, cell.c + cell.cs):
                    tc = t.cell(rr, cc)._tc
                    self.cell_props(tc, cell, widths, cc)
            # nội dung
            for p_el in list(c0._tc.iterchildren(qn("w:p"))):
                c0._tc.remove(p_el)
            L, R = tb.xs[cell.c] + 3, tb.xs[cell.c + cell.cs] - 3
            paras = build_paragraphs(cell.lines, L, R, []) if cell.lines else []
            prev = tb.ys[cell.r] + (0 if cell.valign != "top" else 1)
            for i, p in enumerate(paras):
                p.before = 0 if cell.valign != "top" else max(0, p.top - prev) if i == 0 else max(0, p.top - prev)
                prev = p.bottom
                self.para_xml(p, c0, L)
            if not paras:
                c0.add_paragraph()
        self.last_para = None
        return t

    def cell_props(self, tc, cell, widths, cc):
        tcPr = tc.get_or_add_tcPr()
        b = OxmlElement("w:tcBorders")
        for side in ("top", "left", "bottom", "right"):
            e = OxmlElement(f"w:{side}")
            style = cell.borders.get(side, "single")
            e.set(qn("w:val"), BORDER_STYLE.get(style, "single"))
            width = cell.borders.get(f"{side}_w", 0.5)
            e.set(qn("w:sz"), str(max(2, min(24, int(round((width if style != "double" else 0.5) * 8))))))
            e.set(qn("w:space"), "0")
            e.set(qn("w:color"), "000000")
            b.append(e)
        tcPr.append(b)
        if cell.fill:
            shd = OxmlElement("w:shd")
            shd.set(qn("w:val"), "clear")
            shd.set(qn("w:color"), "auto")
            shd.set(qn("w:fill"), cell.fill)
            tcPr.append(shd)
        if cell.valign != "top":
            v = OxmlElement("w:vAlign")
            v.set(qn("w:val"), cell.valign)
            tcPr.append(v)

    # ---------- section
    def section_break(self, para, cols=1, space=0, sep=False, widths=None):
        """Kết thúc section tại đoạn `para` (section liền mạch – không sang trang)."""
        if para._p.pPr is not None and para._p.pPr.find(qn("w:sectPr")) is not None:
            para = self.tiny_para()  # đoạn đã kết thúc một section: thêm đoạn rất thấp để giữ cả hai
        sectPr = OxmlElement("w:sectPr")
        t = OxmlElement("w:type")
        t.set(qn("w:val"), "continuous")
        sectPr.append(t)
        pg = OxmlElement("w:pgSz")
        pg.set(qn("w:w"), str(int(self.page_w * 20)))
        pg.set(qn("w:h"), str(int(self.page_h * 20)))
        sectPr.append(pg)
        mar = OxmlElement("w:pgMar")
        top, right, bottom, left = self.margins
        for k, v in (("top", top), ("right", right), ("bottom", bottom), ("left", left), ("header", self.header_dist), ("footer", self.footer_dist), ("gutter", 0)):
            mar.set(qn(f"w:{k}"), str(int(v * 20)))
        sectPr.append(mar)
        c = OxmlElement("w:cols")
        c.set(qn("w:num"), str(cols))
        c.set(qn("w:space"), str(int(space * 20)))
        if sep:
            c.set(qn("w:sep"), "1")
        if widths and cols == len(widths):
            # cột không đều: ghi bề rộng từng cột để chữ giữ đúng vị trí như bản gốc
            c.set(qn("w:equalWidth"), "0")
            for i, w in enumerate(widths):
                col = OxmlElement("w:col")
                col.set(qn("w:w"), str(int(w * 20)))
                if i < len(widths) - 1:
                    col.set(qn("w:space"), str(int(space * 20)))
                c.append(col)
        sectPr.append(c)
        para._p.get_or_add_pPr().append(sectPr)

    def tiny_para(self, page_break=False, before=0.0):
        p = self.doc.add_paragraph()
        p.paragraph_format.line_spacing = Pt(1)
        p.paragraph_format.space_before = Pt(max(0, before))
        if page_break:
            p.paragraph_format.page_break_before = True
        return p


# ============================================================== Điều phối


def convert_layout(path: str, pages: list[int], out: str):
    doc = pymupdf.open(path)
    all_lines = [page_lines(doc[i]) for i in pages]
    heights = [doc[i].rect.height for i in pages]
    hf_keys = detect_header_footer(all_lines, heights)
    first = doc[pages[0]]
    pw, ph = first.rect.width, first.rect.height

    # lề thân: dựa vào dòng thân của mọi trang
    xs0, xs1 = [], []
    for lines in all_lines:
        for ln in lines:
            if ph * 0.15 < ln.y0 < ph * 0.88:
                xs0.append(ln.x0)
                xs1.append(ln.x1)
    body_L = min(xs0) if xs0 else 72.0
    body_R = max(xs1) if xs1 else pw - 72.0
    body_L = Counter(round(x) for x in xs0).most_common(1)[0][0] if xs0 else body_L
    body_L = min(body_L, min(xs0) if xs0 else body_L)

    analyses = []
    for idx, i in enumerate(pages):
        analyses.append(analyze_page(doc, doc[i], all_lines[idx], hf_keys, body_L, body_R))

    # vị trí header/footer & lề trên/dưới
    hdr_tops = [min(l.y0 for l in a[0]) for a in analyses if a[0]]
    hdr_bottoms = [max(l.y1 for l in a[0]) for a in analyses if a[0]]
    ftr_tops = [min(l.y0 for l in a[1]) for a in analyses if a[1]]
    ftr_bottoms = [max(l.y1 for l in a[1]) for a in analyses if a[1]]
    body_tops = []
    body_bottoms = []
    for a in analyses:
        ys = [l.y0 for l in a[3]] + [t.top for t in a[4]] + [f.rect[1] for f in a[5]]
        ye = [l.y1 for l in a[3]] + [t.bottom for t in a[4]] + [f.rect[3] for f in a[5]]
        if ys:
            body_tops.append(min(ys))
            body_bottoms.append(max(ye))
    top_margin = min(body_tops) - 2 if body_tops else 72
    if hdr_bottoms:
        top_margin = max(top_margin, max(hdr_bottoms) + 6)
        top_margin = min(top_margin, min(body_tops) - 1) if body_tops else top_margin
    bottom_margin = ph - (max(body_bottoms) + 2) if body_bottoms else 72
    if ftr_tops:
        bottom_margin = min(max(bottom_margin, ph - min(ftr_tops) + 4), ph - max(body_bottoms) - 1) if body_bottoms else ph - min(ftr_tops) + 4
    # chừa thêm tối đa 36pt ở lề dưới: mỗi trang PDF đã có ngắt trang riêng nên khoảng dư này không làm lệch bố cục,
    # nhưng tránh dòng cuối bị đẩy sang trang mới khi font thay thế cao hơn bản gốc một chút
    floor = ph - min(ftr_tops) + 2 if ftr_tops else 18
    bottom_margin = max(18, floor, bottom_margin - 36) if bottom_margin - 36 > floor else max(18, min(bottom_margin, floor))
    header_dist = min(hdr_tops) - 1 if hdr_tops else 36
    footer_dist = ph - max(ftr_bottoms) - 1 if ftr_bottoms else 36
    # chừa 4pt bên phải: font thay thế trong Word có thể rộng hơn một chút → tránh xuống dòng ngoài ý muốn
    left_margin, right_margin = body_L, max(18, pw - body_R - 4)
    W = Writer(pw, ph, (top_margin, right_margin, bottom_margin, left_margin), max(6, header_dist), max(6, footer_dist))

    # ---- header / footer (lấy từ trang đầu có); trang 1 không có thì dùng "trang đầu khác"
    first_differs = len(analyses) > 1 and ((not analyses[0][0] and any(a[0] for a in analyses[1:])) or (not analyses[0][1] and any(a[1] for a in analyses[1:])))
    if first_differs:
        W.doc.sections[0].different_first_page_header_footer = True
        for part in (W.doc.sections[0].first_page_header, W.doc.sections[0].first_page_footer):
            part.is_linked_to_previous = False
    sec = W.doc.sections[0]
    targets = []
    for zone, ai in (("h", 0), ("f", 1)):
        rest = analyses[1:] if first_differs else analyses
        src = next((a for a in rest if a[ai]), None) or (analyses[0] if analyses[0][ai] else None)
        if src:
            targets.append((zone, ai, src, sec.header if zone == "h" else sec.footer))
        if first_differs and analyses[0][ai]:
            targets.append((zone, ai, analyses[0], sec.first_page_header if zone == "h" else sec.first_page_footer))
    for zone, ai, src, part in targets:
        part.is_linked_to_previous = False
        for p_el in list(part._element.iterchildren(qn("w:p"))):
            part._element.remove(p_el)
        # header/footer: giữ nguyên từng dòng như bản gốc (không để Word tự ngắt lại), chừa lề phải âm để không tràn
        paras = []
        for p in build_paragraphs(src[ai], body_L, body_R, []):
            for k, (row, seg) in enumerate(zip(p.lines, p.segments)):
                q = Para(lines=[row], align="left" if p.align == "justify" else p.align, left=p.left if k else p.left + p.first, right=-6.0,
                         pitch=p.pitch, tabs=p.tabs, segments=[seg])
                q.top, q.bottom = row.y0, row.y1
                paras.append(q)
        prev = header_dist if zone == "h" else None
        rules = src[2][zone]
        for k, p in enumerate(paras):
            if zone == "h":
                p.before = max(0, p.top - prev) if k else 0
                prev = p.bottom
            else:
                p.before = max(0, p.top - paras[k - 1].bottom) if k else 0
            p.page_field = zone == "f" or bool(re.search(r"(trang|page)\s*\d", p.lines[0].text, re.I))
            if not p.page_field:
                p.page_field = False
            if zone == "h" and k == len(paras) - 1 and rules:
                p.border_bottom = "thickThinSmallGap" if len(rules) >= 2 else "single"
            if zone == "f" and k == 0 and rules:
                p.border_top = "single" if len(rules) == 1 else "thinThickSmallGap"
            W.para_xml(p, part, body_L)

    # ---- thân từng trang
    for idx, (header, footer, hf_rules, body, tables, figures, vrules) in enumerate(analyses):
        page_top = top_margin
        if header and (idx > 0 or not first_differs):
            # Word đẩy thân xuống dưới phần header nếu header cao hơn lề trên → tính khoảng cách từ đáy header
            hb = max(l.y1 for l in header)
            for r in hf_rules["h"]:
                hb = max(hb, r["rect"][3])
            page_top = max(page_top, hb + 2)
        blocks = []
        # hình: nổi nếu có chữ bên cạnh trong cùng dải dọc, ngược lại đứng riêng một đoạn
        floating = []
        for f in figures:
            if f.behind:
                floating.append(f)
                continue
            beside = [l for l in body if overlap_1d(l.y0, l.y1, f.rect[1], f.rect[3]) > 0.5 * (l.y1 - l.y0) and (l.x1 < f.rect[0] - 1 or l.x0 > f.rect[2] + 1)]
            if beside:
                f.floating = True
                floating.append(f)
            else:
                row = next((b for b in blocks if isinstance(b, FigureBlock) and overlap_1d(b.top, b.bottom, f.rect[1], f.rect[3]) > 0.5 * min(b.bottom - b.top, f.rect[3] - f.rect[1])
                            and all(overlap_1d(g.rect[0], g.rect[2], f.rect[0], f.rect[2]) < 1 for g in b.figs)), None)
                if row:
                    row.figs.append(f)
                    row.top, row.bottom = min(row.top, f.rect[1]), max(row.bottom, f.rect[3])
                else:
                    blocks.append(FigureBlock(f, f.rect[1], f.rect[3], figs=[f]))
        obstacles = [f.rect for f in floating if not f.behind]
        # drop cap: một ký tự rất lớn ở đầu đoạn
        dropcaps = []
        sizes = [l.size for l in body if len(l.text.strip()) > 3]
        body_size = statistics.median(sizes) if sizes else 12
        for l in list(body):
            if len(l.text.strip()) == 1 and l.size >= 2.2 * body_size and l.chars[0].c.isalpha():
                dropcaps.append(l)
                body.remove(l)
                obstacles.append((l.x0, l.y0, l.x1 + 2, l.y1))
        for t in tables:
            blocks.append(t)
        # vùng nhiều cột
        regions = find_columns(body, floating, body_L, body_R, vrules)
        in_region = set()
        for split, reg, left, right in regions:
            top = min(l.y0 for l in reg)
            bottom = max(l.y1 for l in reg)
            dcs = [d for d in dropcaps if top - 30 <= d.y0 <= bottom]
            for d in dcs:
                top = min(top, d.y0)
            cols = []
            for side in (left, right):
                free = lambda ls: [l for l in ls if not any(overlap_1d(l.y0, l.y1, o[1], o[3]) > 1 for o in obstacles)] or ls
                L = body_L if side is left else min(l.x0 for l in free(right))
                R = max(l.x1 for l in free(left)) if side is left else body_R
                paras = build_paragraphs(side, L, R, obstacles)
                attach_dropcaps(paras, [d for d in dcs if L - 2 <= d.x0 <= R], L)
                cols.append((L, R, paras))
            sep = any(split - 6 <= (v["rect"][0] + v["rect"][2]) / 2 <= split + 6 for v in vrules)
            blocks.append(ColumnRegion(top, bottom, cols, sep=sep))
            in_region.update(map(id, reg))
        rest = [l for l in body if id(l) not in in_region]
        paras = build_paragraphs(rest, body_L, body_R, obstacles)
        attach_dropcaps(paras, [d for d in dropcaps if not any(isinstance(b, ColumnRegion) and b.top <= d.y0 <= b.bottom for b in blocks)], body_L)
        for p in paras:
            blocks.append(p)
        blocks.sort(key=lambda b: b.top)
        # khoảng cách trước + ngắt trang
        prev_bottom = page_top
        for k, b in enumerate(blocks):
            b.before = max(0.0, b.top - prev_bottom) * GAP_SCALE
            if k == 0 and idx > 0:
                b.page_break = True
            prev_bottom = max(prev_bottom, b.bottom)
        if not blocks and idx > 0:
            blocks.append(FigureBlock(None, page_top, page_top, figs=[]))
            blocks[0].page_break = True
        # ghi
        anchor_para = None
        for b in blocks:
            if isinstance(b, Para):
                if b.dropcap:
                    W.dropcap_para(W.doc, b)
                para = W.para_xml(b, W.doc, body_L)
                anchor_para = anchor_para or para
            elif isinstance(b, TableBlock):
                W.table(b, body_L, None)
            elif isinstance(b, FigureBlock):
                para = W.doc.add_paragraph()
                pf = para.paragraph_format
                pf.space_before = Pt(round(b.before, 1))
                pf.page_break_before = b.page_break
                figs = sorted(b.figs, key=lambda g: g.rect[0])
                if len(figs) == 1:
                    mid = (figs[0].rect[0] + figs[0].rect[2]) / 2
                    if abs(mid - (body_L + body_R) / 2) < 12:
                        pf.alignment = WD_ALIGN_PARAGRAPH.CENTER
                    else:
                        pf.left_indent = Pt(max(0, round(figs[0].rect[0] - body_L, 1)))
                    W.picture_inline(para, figs[0])
                elif figs:
                    # nhiều hình cùng hàng: đoạn giữ chỗ cao đúng bằng hàng, các hình neo theo toạ độ trang (không bao chữ)
                    pf.line_spacing = Pt(round(b.bottom - b.top, 1))
                    para._p.get_or_add_pPr().find(qn("w:spacing")).set(qn("w:lineRule"), "exact")
                    for g in figs:
                        W.picture_floating(para, g, behind=False, wrap="none")
                W.last_para = para
                anchor_para = anchor_para or para
            elif isinstance(b, ColumnRegion):
                before_para = W.last_para or W.tiny_para(b.page_break, b.before)
                if W.last_para is None:
                    b.page_break = False
                    b.before = 0
                W.section_break(before_para, cols=1)
                (L1, R1, p1), (L2, R2, p2) = b.columns
                gap = L2 - R1
                first_para = None
                for ci, (L, R, ps) in enumerate(b.columns):
                    prev = b.top
                    for k, p in enumerate(ps):
                        p.before = max(0.0, p.top - prev) * GAP_SCALE + (b.before if ci == 0 and k == 0 else 0)
                        if ci == 0 and k == 0:
                            p.page_break = b.page_break
                        prev = p.bottom
                        if p.dropcap:
                            W.dropcap_para(W.doc, p)
                        para = W.para_xml(p, W.doc, L)
                        first_para = first_para or para
                    if ci == 0:
                        br = OxmlElement("w:br")
                        br.set(qn("w:type"), "column")
                        r = OxmlElement("w:r")
                        r.append(br)
                        W.last_para._p.append(r)
                text_w = W.page_w - W.margins[1] - W.margins[3]
                w1 = max(36.0, R1 - W.margins[3])
                W.section_break(W.last_para, cols=2, space=gap, sep=b.sep, widths=[w1, max(36.0, text_w - w1 - gap)])
                anchor_para = anchor_para or first_para
        target = anchor_para or W.last_para or W.tiny_para(idx > 0)
        for f in floating:
            W.picture_floating(target, f)
    # header/footer gắn ở sectPr cuối thân; section đầu tiên phải tham chiếu để các section sau kế thừa
    body_sect = W.doc.element.body.find(qn("w:sectPr"))
    first_sect = next(iter(W.doc.element.body.iter(qn("w:sectPr"))), None)
    if body_sect is not None and first_sect is not None and first_sect is not body_sect:
        import copy

        for ref in body_sect.findall(qn("w:headerReference")) + body_sect.findall(qn("w:footerReference")):
            first_sect.insert(0, copy.deepcopy(ref))
        tp = body_sect.find(qn("w:titlePg"))
        if tp is not None:
            # "trang đầu khác" chỉ cho section mở đầu tài liệu; section sau mà giữ sẽ hiện header trang đầu ở giữa văn bản
            body_sect.remove(tp)
            first_sect.append(copy.deepcopy(tp))
    normalize_order(W.doc.element)
    for sec in W.doc.sections:
        for part in (sec.header, sec.footer):
            if not part.is_linked_to_previous:
                normalize_order(part._element)
    W.doc.save(out)
    return {"mode": "layout", "ocrPages": 0, "scannedPages": 0}


# Thứ tự phần tử con theo lược đồ OOXML – Word báo "nội dung không đọc được" nếu sai thứ tự.
_ORDER = {
    "pPr": "pStyle keepNext keepLines pageBreakBefore framePr widowControl numPr suppressLineNumbers pBdr shd tabs suppressAutoHyphens kinsoku wordWrap overflowPunct topLinePunct autoSpaceDE autoSpaceDN bidi adjustRightInd snapToGrid spacing ind contextualSpacing mirrorIndents suppressOverlap jc textDirection textAlignment textboxTightWrap outlineLvl divId cnfStyle rPr sectPr pPrChange",
    "rPr": "rStyle rFonts b bCs i iCs caps smallCaps strike dstrike outline shadow emboss imprint noProof snapToGrid vanish webHidden color spacing w kern position sz szCs highlight u effect bdr shd fitText vertAlign rtl cs em lang eastAsianLayout specVanish oMath",
    "tblPr": "tblStyle tblpPr tblOverlap bidiVisual tblStyleRowBandSize tblStyleColBandSize tblW jc tblCellSpacing tblInd tblBorders shd tblLayout tblCellMar tblLook",
    "tcPr": "cnfStyle tcW gridSpan hMerge vMerge tcBorders shd noWrap tcMar textDirection tcFitText vAlign hideMark",
    "trPr": "cnfStyle divId gridBefore gridAfter wBefore wAfter cantSplit trHeight tblHeader tblCellSpacing jc hidden",
    "sectPr": "headerReference footerReference footnotePr endnotePr type pgSz pgMar paperSrc pgBorders lnNumType pgNumType cols formProt vAlign noEndnote titlePg textDirection bidi rtlGutter docGrid printerSettings",
}
_RANK = {tag: {qn(f"w:{n}"): i for i, n in enumerate(names.split())} for tag, names in _ORDER.items()}


def normalize_order(root):
    for tag, rank in _RANK.items():
        for el in root.iter(qn(f"w:{tag}")):
            kids = list(el)
            if len(kids) < 2:
                continue
            ordered = sorted(kids, key=lambda k: rank.get(k.tag, 999))
            if ordered != kids:
                for k in kids:
                    el.remove(k)
                for k in ordered:
                    el.append(k)


def attach_dropcaps(paras, dropcaps, L):
    for d in dropcaps:
        target = None
        for p in paras:
            if overlap_1d(p.top, p.bottom, d.y0, d.y1) > 0 and p.lines[0].x0 >= d.x1 - 2:
                target = p
                break
        if not target:
            continue
        ch = d.chars[0]
        target.dropcap = ch
        target.dropcap_lines = sum(1 for r in target.lines if overlap_1d(r.y0, r.y1, d.y0, d.y1) > 0.5 * (r.y1 - r.y0))
        target.top = min(target.top, d.y0)
        # dòng bị drop cap đẩy vào không phải thụt lề thật
        free = [r for r in target.lines if overlap_1d(r.y0, r.y1, d.y0, d.y1) <= 0.5 * (r.y1 - r.y0)]
        target.left = max(0.0, min((r.x0 - r.L for r in free), default=0.0))
        target.first = 0.0
