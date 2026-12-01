"use client";

import * as React from "react";

import { baseName, pdfBlob } from "../lib/files";
import { embedFont, hexColor, loadPdf, MM, savePdf, type FontFamily } from "../lib/pdf";
import { anchorBox, formatNumber, toPageSpace, visualSize, type NumFormat } from "../lib/place";
import { ColorInput, NumberInput, Opt, PositionPicker, Range, Results, RunBar, SelectInput, TextInput, ToolLayout, useRunner, type Pos } from "../ui/kit";
import { PagePreview } from "./page-preview";
import { SinglePdfPicker, useSinglePdf } from "./single-pdf";

const styles = ["{n}", "Trang {n}", "Trang {n} / {total}", "{n} / {total}", "- {n} -", "Page {n} of {total}"];

export default function PageNumbersTool() {
  const { state, run, reset } = useRunner();
  const pdf = useSinglePdf(reset);
  const [style, setStyle] = React.useState("Trang {n} / {total}");
  const [pos, setPos] = React.useState<Pos>("bc");
  const [size, setSize] = React.useState(10);
  const [font, setFont] = React.useState<FontFamily>("sans");
  const [color, setColor] = React.useState("#333333");
  const [opacity, setOpacity] = React.useState(100);
  const [margin, setMargin] = React.useState(10);
  const [firstPage, setFirstPage] = React.useState(1);
  const [lastPage, setLastPage] = React.useState(0);
  const [startNum, setStartNum] = React.useState(1);
  const [fmt, setFmt] = React.useState<NumFormat>("1");
  const [digits, setDigits] = React.useState(0);
  const [mirror, setMirror] = React.useState(false);

  const apply = () =>
    run(async () => {
      if (!pdf.file) return [];
      const doc = await loadPdf(pdf.file);
      const f = await embedFont(doc, font);
      const c = await hexColor(color);
      const { degrees } = await import("pdf-lib");
      const pages = doc.getPages();
      const from = Math.max(1, firstPage);
      const to = lastPage > 0 ? Math.min(lastPage, pages.length) : pages.length;
      const totalNumbered = to - from + 1;
      const lastNum = startNum + totalNumbered - 1;
      for (let i = from - 1; i < to; i++) {
        const n = startNum + (i - (from - 1));
        const text = style
          .replaceAll("{n}", formatNumber(n, fmt, digits))
          .replaceAll("{total}", formatNumber(lastNum, fmt, digits));
        const page = pages[i];
        const { w: vw, h: vh } = visualSize(page);
        const tw = f.widthOfTextAtSize(text, size);
        const th = f.heightAtSize(size, { descender: false });
        let p = pos;
        // Trang chẵn đổi trái ↔ phải (in hai mặt).
        if (mirror && (i + 1) % 2 === 0) p = (p[0] + (p[1] === "l" ? "r" : p[1] === "r" ? "l" : p[1])) as Pos;
        const a = anchorBox(p, vw, vh, tw, th, margin * MM);
        const o = toPageSpace(page, a.x, a.y);
        page.drawText(text, { x: o.x, y: o.y, size, font: f, color: c, opacity: opacity / 100, rotate: degrees(o.rot) });
      }
      return [{ name: `${baseName(pdf.file.name)}-danh-so.pdf`, blob: pdfBlob(await savePdf(doc)) }];
    });

  const sample = style.replaceAll("{n}", formatNumber(startNum, fmt, digits)).replaceAll("{total}", formatNumber(startNum + Math.max(0, (pdf.doc?.numPages ?? 10) - firstPage), fmt, digits));

  return (
    <ToolLayout
      main={
        <div className="flex flex-col gap-4">
          <SinglePdfPicker {...pdf} />
          <Results state={state} onReset={reset} />
          {pdf.doc && state.status !== "done" && <PagePreview doc={pdf.doc} width={440} />}
        </div>
      }
      side={
        <>
          <Opt label="Kiểu" htmlFor="pn-style" hint={<>Dùng {"{n}"} cho số trang, {"{total}"} cho tổng số. Xem trước: <strong className="text-heading">{sample}</strong></>}>
            <SelectInput id="pn-style" value={styles.includes(style) ? style : "__custom"} onChange={(v) => v !== "__custom" && setStyle(v)} options={[...styles.map((s) => ({ value: s, label: s })), { value: "__custom", label: "Tuỳ chỉnh…" }]} />
            <TextInput value={style} onChange={setStyle} />
          </Opt>
          <div className="grid grid-cols-[auto_1fr] items-start gap-4">
            <Opt label="Vị trí">
              <PositionPicker value={pos} onChange={setPos} />
            </Opt>
            <div className="flex flex-col gap-3">
              <Opt label="Cỡ chữ" htmlFor="pn-size">
                <NumberInput id="pn-size" value={size} onChange={setSize} min={5} max={72} suffix="pt" />
              </Opt>
              <Opt label="Cách mép" htmlFor="pn-m">
                <NumberInput id="pn-m" value={margin} onChange={setMargin} min={0} max={100} suffix="mm" />
              </Opt>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Opt label="Font" htmlFor="pn-font">
              <SelectInput id="pn-font" value={font} onChange={setFont} options={[{ value: "sans", label: "Sans" }, { value: "serif", label: "Serif" }, { value: "mono", label: "Mono" }, { value: "sans-bold", label: "Sans đậm" }]} />
            </Opt>
            <Opt label="Màu" htmlFor="pn-color">
              <ColorInput id="pn-color" value={color} onChange={setColor} />
            </Opt>
          </div>
          <Opt label="Độ đậm" htmlFor="pn-op">
            <Range id="pn-op" value={opacity} onChange={setOpacity} min={10} max={100} format={(v) => `${v}%`} />
          </Opt>
          <div className="grid grid-cols-2 gap-3">
            <Opt label="Từ trang" htmlFor="pn-first">
              <NumberInput id="pn-first" value={firstPage} onChange={setFirstPage} min={1} />
            </Opt>
            <Opt label="Đến trang" htmlFor="pn-last" hint="0 = trang cuối">
              <NumberInput id="pn-last" value={lastPage} onChange={setLastPage} min={0} />
            </Opt>
            <Opt label="Số bắt đầu" htmlFor="pn-start">
              <NumberInput id="pn-start" value={startNum} onChange={setStartNum} min={0} />
            </Opt>
            <Opt label="Định dạng số" htmlFor="pn-fmt">
              <SelectInput id="pn-fmt" value={fmt} onChange={setFmt} options={[{ value: "1", label: "1, 2, 3" }, { value: "i", label: "i, ii, iii" }, { value: "I", label: "I, II, III" }, { value: "a", label: "a, b, c" }, { value: "A", label: "A, B, C" }]} />
            </Opt>
          </div>
          {fmt === "1" && (
            <Opt label="Số chữ số" htmlFor="pn-dig" hint="Ví dụ 3 → 001, 002. 0 = không thêm số 0.">
              <NumberInput id="pn-dig" value={digits} onChange={setDigits} min={0} max={6} />
            </Opt>
          )}
          <label className="flex items-start gap-2.5 text-sm text-heading">
            <input type="checkbox" checked={mirror} onChange={(e) => setMirror(e.target.checked)} className="mt-0.5 size-4 accent-[var(--primary)]" />
            Đối xứng cho in hai mặt (trang chẵn đổi trái ↔ phải)
          </label>
          <RunBar state={state} onRun={apply} label="Thêm số trang" disabled={!pdf.file} />
        </>
      }
    />
  );
}
