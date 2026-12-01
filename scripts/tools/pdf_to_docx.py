#!/usr/bin/env python3
"""
PDF → DOCX cho công cụ "PDF sang Word" của KDigital (gọi từ src/server/tools/pdf-to-word.ts, không qua shell).

Hai cách chuyển:
  layout  – kd_pdf2docx.py (PyMuPDF + python-docx): dựng lại header/footer, đoạn văn, cỡ/kiểu chữ, cột, drop cap, bảng,
            ảnh nổi/chèn, nền trang; công thức/SmartArt/WordArt giữ dạng ảnh (PDF có lớp chữ: Word, Excel xuất ra…).
  text    – dòng chữ liên tục, dễ sửa nhất: lấy lớp chữ có sẵn; trang chỉ có ảnh (bản scan) được OCR bằng Tesseract.
  auto    – mặc định: dùng "text" khi phần lớn trang là bản scan, ngược lại dùng "layout".

Cách dùng: pdf_to_docx.py IN.pdf OUT.docx --mode auto|layout|text --pages "1-3,5" --lang vie+eng --max-pages 100 --ocr-max-pages 50
Kết quả: dòng JSON cuối cùng trên stdout ({"pages":…, "mode":…, "ocrPages":…, "scannedPages":…}).
Lỗi dành cho người dùng: in "USER_ERROR: <thông điệp>" ra stderr và thoát mã 3.
"""
import argparse
import json
import os
import re
import subprocess
import sys
import tempfile

USER_ERROR = 3


def fail(message: str):
    print(f"USER_ERROR: {message}", file=sys.stderr)
    sys.exit(USER_ERROR)


import warnings

warnings.filterwarnings("ignore")

try:
    import pymupdf  # PyMuPDF ≥ 1.24
except ImportError:  # bản cũ chỉ có tên "fitz"
    try:
        import fitz as pymupdf  # type: ignore
    except ImportError:
        print("MISSING_DEPENDENCY: pymupdf", file=sys.stderr)
        sys.exit(4)
try:
    import docx  # noqa: F401  python-docx
except ImportError:
    print("MISSING_DEPENDENCY: python-docx", file=sys.stderr)
    sys.exit(4)


def parse_pages(spec: str, count: int):
    """'1-3,5' → [0,1,2,4] (chỉ số 0). Rỗng → mọi trang."""
    if not spec.strip():
        return list(range(count))
    out = []
    for part in spec.replace(" ", "").split(","):
        if not part:
            continue
        m = re.fullmatch(r"(\d+)(?:-(\d+))?", part)
        if not m:
            fail(f"Khoảng trang “{part}” không hợp lệ. Ví dụ đúng: 1-3, 5, 8-10.")
        a = int(m.group(1))
        b = int(m.group(2) or a)
        if a < 1 or b < a:
            fail(f"Khoảng trang “{part}” không hợp lệ.")
        if a > count:
            fail(f"File chỉ có {count} trang.")
        out.extend(range(a - 1, min(b, count)))
    return sorted(set(out))


# ---------------------------------------------------------------- Sửa chữ tiếng Việt bị tách dòng

SPAN_KEYS = ("size", "flags", "font", "color", "alpha", "ascender", "descender", "bidi", "char_flags")


def fix_split_glyph_lines(blocks):
    """
    Khi font thiếu glyph tiếng Việt (ạ, ế, ệ…), trình tạo PDF vẽ riêng ký tự đó bằng font dự phòng. MuPDF tách các ký tự
    này thành "dòng" riêng cùng đường chân chữ và chèn dấu cách vào chỗ trống ở dòng chính → mất dấu hoặc sai thứ tự
    ("ti ng Vi t … ế ệ"). Ghép lại: các dòng cùng hướng, cùng đường chân chữ và nằm trong/ sát nhau theo chiều ngang được
    gộp; ký tự sắp lại theo toạ độ x; dấu cách giả chồng lên ký tự thật bị bỏ; nhóm lại thành span theo thuộc tính font.
    """
    for block in blocks:
        if block.get("type") != 0 or len(block.get("lines", [])) < 2:
            continue
        lines = block["lines"]
        groups = []
        for line in lines:
            spans = [s for s in line["spans"] if s.get("chars")]
            if not spans:
                groups.append([line])
                continue
            base = spans[0]["origin"][1]
            size = max(s["size"] for s in spans) or 10
            x0, x1 = line["bbox"][0], line["bbox"][2]
            target = None
            for g in groups:
                head = g[0]
                hs = [s for s in head["spans"] if s.get("chars")]
                if not hs or tuple(head["dir"]) != tuple(line["dir"]) or abs(hs[0]["origin"][1] - base) > 0.35 * size:
                    continue
                gx0 = min(l["bbox"][0] for l in g)
                gx1 = max(l["bbox"][2] for l in g)
                if x0 < gx1 + 0.5 * size and x1 > gx0 - 0.5 * size:
                    target = g
                    break
            if target is None:
                groups.append([line])
            else:
                target.append(line)
        if all(len(g) == 1 for g in groups):
            continue
        new_lines = []
        for g in groups:
            if len(g) == 1:
                new_lines.append(g[0])
                continue
            chars = []
            for line in g:
                for span in line["spans"]:
                    attrs = {k: span[k] for k in SPAN_KEYS if k in span}
                    for ch in span.get("chars", []):
                        chars.append((ch, attrs, span))
            real = [c for c in chars if c[0]["c"].strip()]
            keep = []
            for ch, attrs, span in chars:
                if not ch["c"].strip():
                    bx0, bx1 = ch["bbox"][0], ch["bbox"][2]
                    width = max(bx1 - bx0, 0.01)
                    if any(min(bx1, r[0]["bbox"][2]) - max(bx0, r[0]["bbox"][0]) > 0.4 * width for r in real):
                        continue  # dấu cách giả nằm đè lên ký tự từ font dự phòng
                keep.append((ch, attrs, span))
            keep.sort(key=lambda c: (c[0]["origin"][0], c[0]["bbox"][2]))
            spans = []
            for ch, attrs, src in keep:
                if spans and spans[-1][0] == attrs:
                    spans[-1][1].append(ch)
                else:
                    spans.append((attrs, [ch], src))
            out_spans = []
            for attrs, chs, src in spans:
                bbox = (min(c["bbox"][0] for c in chs), min(c["bbox"][1] for c in chs), max(c["bbox"][2] for c in chs), max(c["bbox"][3] for c in chs))
                out_spans.append({**src, **attrs, "chars": chs, "bbox": bbox, "origin": chs[0]["origin"]})
            bbox = (min(l["bbox"][0] for l in g), min(l["bbox"][1] for l in g), max(l["bbox"][2] for l in g), max(l["bbox"][3] for l in g))
            new_lines.append({**g[0], "spans": out_spans, "bbox": bbox})
        new_lines.sort(key=lambda l: (round(l["bbox"][1], 1), l["bbox"][0]))
        block["lines"] = new_lines
    return blocks


def page_has_text(page) -> bool:
    return len(re.sub(r"\s+", "", page.get_text("text"))) > 20


# ---------------------------------------------------------------- Chế độ dòng chữ (text)

def ocr_page(page, lang: str, tmp: str, index: int) -> str:
    pix = page.get_pixmap(dpi=300, colorspace=pymupdf.csGRAY)
    png = os.path.join(tmp, f"p{index:04d}.png")
    pix.save(png)
    base = os.path.join(tmp, f"t{index:04d}")
    env = dict(os.environ, OMP_THREAD_LIMIT="1")
    res = subprocess.run(["tesseract", png, base, "-l", lang, "--dpi", "300", "--psm", "3"], capture_output=True, text=True, env=env, timeout=240)
    if res.returncode != 0:
        if "Failed loading language" in res.stderr or "Error opening data file" in res.stderr:
            fail("Máy chủ chưa có dữ liệu nhận dạng tiếng Việt/tiếng Anh cho Tesseract.")
        raise RuntimeError(f"tesseract exited {res.returncode}: {res.stderr[-400:]}")
    with open(base + ".txt", encoding="utf-8") as f:
        return f.read()


def paragraphs_from_ocr(text: str):
    """Ghép các dòng OCR thành đoạn: dòng trống tách đoạn; dòng kết thúc bằng dấu câu/ngắn thì giữ ngắt."""
    paras = []
    for block in re.split(r"\n\s*\n", text):
        lines = [l.strip() for l in block.splitlines() if l.strip()]
        if not lines:
            continue
        buf = lines[0]
        for line in lines[1:]:
            if re.match(r"^([-–•*·]|\d+[.)]|[a-zA-Z][.)])\s", line):
                paras.append(("p", buf))
                buf = line
            else:
                buf += " " + line
        paras.append(("p", buf))
    return paras


BULLET = re.compile(r"^([\u2022\u25cf\u25aa\u25e6\u2023\u2043\u2013\u2014*\-]|[\ue000-\uf8ff]|\d{1,2}[.)]|[a-z][.)])\s*")


def paragraphs_from_layer(page):
    """
    Đoạn văn từ lớp chữ có sẵn (đã sửa chữ bị tách dòng). Dòng cùng đường chân chữ nhưng cách xa (cột bảng) nối bằng tab;
    dòng bắt đầu bằng ký hiệu danh sách thành đoạn riêng; khối chữ to hơn hẳn thân bài thành tiêu đề.
    """
    data = page.get_text("rawdict", flags=pymupdf.TEXT_PRESERVE_WHITESPACE | pymupdf.TEXT_MEDIABOX_CLIP)
    sizes = []
    items = []  # (kind, text, size, bold)
    for b in fix_split_glyph_lines(data.get("blocks", [])):
        if b.get("type") != 0:
            continue
        rows = []  # [baseline, size, [(x0, text)]]
        for line in b.get("lines", []):
            spans = [s for s in line["spans"] if "".join(c["c"] for c in s.get("chars", [])).strip()]
            if not spans:
                continue
            text = re.sub(r"\s+", " ", "".join(c["c"] for s in line["spans"] for c in s.get("chars", []))).strip()
            size = max(s["size"] for s in spans)
            bold = all(s["flags"] & 16 for s in spans)
            sizes.extend(round(s["size"], 1) for s in spans for c in s["chars"] if c["c"].strip())  # trung vị theo số ký tự
            base = spans[0]["origin"][1]
            row = next((r for r in rows if abs(r[0] - base) <= 0.35 * size), None)
            if row:
                row[2].append((line["bbox"][0], line["bbox"][2], text))
                row[3] = row[3] and bold
            else:
                rows.append([base, size, [(line["bbox"][0], line["bbox"][2], text)], bold])
        rows.sort(key=lambda r: r[0])
        buf = None
        for base, size, parts, bold in rows:
            parts.sort()
            text = parts[0][2]
            for (_, prev_x1, _), (x0, _, t) in zip(parts, parts[1:]):
                gap = x0 - prev_x1
                text += ("" if gap < 0.25 * size else " " if gap < 1.5 * size else "\t") + t
            starts_list = bool(BULLET.match(text))
            if starts_list:
                text = re.sub(r"^[\ue000-\uf8ff]\s*", "• ", text)
            if buf and not starts_list and "\t" not in text and "\t" not in buf[1] and abs(buf[2] - size) < 0.5:
                buf[1] += " " + text
                buf[3] = buf[3] and bold
            else:
                if buf:
                    items.append(tuple(buf))
                buf = ["p", text, size, bold, len(parts)]
        if buf:
            items.append(tuple(buf))
    if not items:
        return []
    body = sorted(sizes)[len(sizes) // 2] if sizes else 11
    out = []
    for kind, text, size, bold, _ in items:
        if len(text) < 160 and "\t" not in text and (size >= body * 1.35 or (bold and size >= body * 1.1)):
            out.append(("h1" if size >= body * 1.7 else "h2", text))
        else:
            out.append(("p", text))
    return out


def convert_text(doc, pages, out, lang, ocr_max):
    from docx import Document
    from docx.shared import Pt

    from docx.shared import Cm

    word = Document()
    first = doc[pages[0]].rect
    section = word.sections[0]
    section.page_width, section.page_height = Pt(first.width), Pt(first.height)  # cùng khổ giấy với PDF
    for side in ("left_margin", "right_margin", "top_margin", "bottom_margin"):
        setattr(section, side, Cm(2))
    style = word.styles["Normal"]
    style.font.name = "Arial"
    style.font.size = Pt(11)
    scanned = [i for i in pages if not page_has_text(doc[i])]
    if len(scanned) > ocr_max:
        fail(f"Có {len(scanned)} trang cần nhận dạng chữ (OCR), tối đa {ocr_max} trang mỗi lần. Hãy chọn khoảng trang nhỏ hơn.")
    with tempfile.TemporaryDirectory(prefix="kd-p2w-") as tmp:
        for k, i in enumerate(pages):
            page = doc[i]
            items = paragraphs_from_ocr(ocr_page(page, lang, tmp, i)) if i in scanned else paragraphs_from_layer(page)
            for kind, text in items:
                text = re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f]", "", text)
                if kind == "h1":
                    word.add_heading(text, level=1)
                elif kind == "h2":
                    word.add_heading(text, level=2)
                else:
                    word.add_paragraph(text)
            if k < len(pages) - 1:
                word.add_page_break()
    word.save(out)
    return {"mode": "text", "ocrPages": len(scanned), "scannedPages": len(scanned)}


# ---------------------------------------------------------------- Chế độ bố cục (layout)

def convert_layout(path, pages, out, scanned):
    from kd_pdf2docx import convert_layout as kd_convert

    info = kd_convert(path, pages, out)
    info["scannedPages"] = len(scanned)
    return info


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("input")
    ap.add_argument("output")
    ap.add_argument("--mode", choices=["auto", "layout", "text"], default="auto")
    ap.add_argument("--pages", default="")
    ap.add_argument("--lang", default="vie+eng")
    ap.add_argument("--max-pages", type=int, default=100)
    ap.add_argument("--ocr-max-pages", type=int, default=50)
    a = ap.parse_args()
    if a.lang not in ("vie", "eng", "vie+eng"):
        fail("Ngôn ngữ không được hỗ trợ.")
    try:
        doc = pymupdf.open(a.input)
    except Exception:
        fail("Không đọc được PDF. File có thể hỏng.")
    if doc.needs_pass:
        fail("PDF có mật khẩu. Hãy mở khoá bằng công cụ “Mở khóa PDF” trước.")
    if doc.page_count == 0:
        fail("PDF không có trang nào.")
    pages = parse_pages(a.pages, doc.page_count)
    if len(pages) > a.max_pages:
        fail(f"Mỗi lần chuyển tối đa {a.max_pages} trang (đang chọn {len(pages)}). Hãy nhập khoảng trang nhỏ hơn.")
    scanned = [i for i in pages if not page_has_text(doc[i])]
    mode = a.mode
    if mode == "auto":
        mode = "text" if len(scanned) * 10 >= len(pages) * 6 else "layout"
    if mode == "text":
        info = convert_text(doc, pages, a.output, a.lang, a.ocr_max_pages)
    else:
        doc.close()
        info = convert_layout(a.input, pages, a.output, scanned)
    info.update({"pages": len(pages), "total": pymupdf.open(a.input).page_count})
    print(json.dumps(info))


if __name__ == "__main__":
    main()
