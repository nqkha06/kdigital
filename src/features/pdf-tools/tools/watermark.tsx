"use client";

import * as React from "react";

import { baseName, pdfBlob } from "../lib/files";
import { canvasBytes, hasAlpha, imageToCanvas } from "../lib/images";
import { embedFont, hexColor, loadPdf, MM, savePdf, type FontFamily } from "../lib/pdf";
import { anchorBox, originForCenter, toPageSpace, visualSize } from "../lib/place";
import { ColorInput, Dropzone, NumberInput, Opt, PositionPicker, Range, Results, RunBar, Segmented, SelectInput, TextInput, ToolLayout, useRunner, type Pos } from "../ui/kit";
import { PagePreview } from "./page-preview";
import { SinglePdfPicker, useSinglePdf } from "./single-pdf";

type Kind = "text" | "image";
type Layout = "single" | "tile";

export default function WatermarkTool() {
  const { state, run, reset } = useRunner();
  const pdf = useSinglePdf(reset);
  const [kind, setKind] = React.useState<Kind>("text");
  const [text, setText] = React.useState("BẢN SAO");
  const [image, setImage] = React.useState<File | null>(null);
  const [layout, setLayout] = React.useState<Layout>("single");
  const [pos, setPos] = React.useState<Pos>("mc");
  const [size, setSize] = React.useState(60);
  const [imgPct, setImgPct] = React.useState(40);
  const [font, setFont] = React.useState<FontFamily>("sans-bold");
  const [color, setColor] = React.useState("#d32f2f");
  const [opacity, setOpacity] = React.useState(25);
  const [angle, setAngle] = React.useState(45);
  const [margin, setMargin] = React.useState(15);
  const [gap, setGap] = React.useState(40);

  const apply = () =>
    run(async () => {
      if (!pdf.file) return [];
      const { degrees } = await import("pdf-lib");
      const doc = await loadPdf(pdf.file);
      const date = new Date().toLocaleDateString("vi-VN");
      let draw: (page: ReturnType<typeof doc.getPage>, vx: number, vy: number, w: number, h: number) => void;
      let boxFor: (vw: number, vh: number) => { w: number; h: number };

      if (kind === "text") {
        const label = text.replaceAll("{date}", date).replaceAll("{file}", baseName(pdf.file.name));
        if (!label.trim()) throw new Error("Hãy nhập nội dung watermark.");
        const f = await embedFont(doc, font);
        const c = await hexColor(color);
        const w = f.widthOfTextAtSize(label, size);
        const h = f.heightAtSize(size, { descender: false });
        boxFor = () => ({ w, h });
        draw = (page, vx, vy, bw, bh) => {
          const o = originForCenter(vx + bw / 2, vy + bh / 2, bw, bh, angle);
          const p = toPageSpace(page, o.x, o.y);
          page.drawText(label, { x: p.x, y: p.y, size, font: f, color: c, opacity: opacity / 100, rotate: degrees(angle + p.rot) });
        };
      } else {
        if (!image) throw new Error("Hãy chọn ảnh làm watermark.");
        const canvas = await imageToCanvas(image, { maxSide: 2000 });
        const img = hasAlpha(canvas) ? await doc.embedPng(await canvasBytes(canvas, "image/png")) : await doc.embedJpg(await canvasBytes(canvas, "image/jpeg", 0.9));
        const ratio = canvas.height / canvas.width;
        boxFor = (vw) => ({ w: (vw * imgPct) / 100, h: ((vw * imgPct) / 100) * ratio });
        draw = (page, vx, vy, bw, bh) => {
          const o = originForCenter(vx + bw / 2, vy + bh / 2, bw, bh, angle);
          const p = toPageSpace(page, o.x, o.y);
          page.drawImage(img, { x: p.x, y: p.y, width: bw, height: bh, opacity: opacity / 100, rotate: degrees(angle + p.rot) });
        };
      }

      for (const page of doc.getPages()) {
        const { w: vw, h: vh } = visualSize(page);
        const { w, h } = boxFor(vw, vh);
        if (layout === "single") {
          const a = anchorBox(pos, vw, vh, w, h, margin * MM);
          draw(page, a.x, a.y, w, h);
        } else {
          const stepX = w + gap * MM;
          const stepY = h + gap * MM * 1.5;
          for (let y = -stepY / 2, row = 0; y < vh + stepY; y += stepY, row++) {
            for (let x = -stepX + (row % 2) * (stepX / 2); x < vw + stepX; x += stepX) draw(page, x, y, w, h);
          }
        }
      }
      return [{ name: `${baseName(pdf.file.name)}-watermark.pdf`, blob: pdfBlob(await savePdf(doc)) }];
    });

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
          <Opt label="Loại">
            <Segmented label="Loại watermark" value={kind} onChange={setKind} options={[{ value: "text", label: "Chữ" }, { value: "image", label: "Hình ảnh" }]} />
          </Opt>
          {kind === "text" ? (
            <>
              <Opt label="Nội dung" htmlFor="wm-text" hint="{date} = ngày hôm nay, {file} = tên file.">
                <TextInput id="wm-text" value={text} onChange={setText} />
              </Opt>
              <div className="grid grid-cols-2 gap-3">
                <Opt label="Cỡ chữ" htmlFor="wm-size">
                  <NumberInput id="wm-size" value={size} onChange={setSize} min={6} max={300} suffix="pt" />
                </Opt>
                <Opt label="Font" htmlFor="wm-font">
                  <SelectInput id="wm-font" value={font} onChange={setFont} options={[{ value: "sans-bold", label: "Sans đậm" }, { value: "sans", label: "Sans" }, { value: "serif", label: "Serif" }, { value: "mono", label: "Mono" }]} />
                </Opt>
              </div>
              <Opt label="Màu" htmlFor="wm-color">
                <ColorInput id="wm-color" value={color} onChange={setColor} />
              </Opt>
            </>
          ) : (
            <>
              {image ? (
                <p className="flex items-center justify-between text-sm">
                  <span className="truncate font-medium text-heading">{image.name}</span>
                  <button type="button" className="text-primary hover:underline" onClick={() => setImage(null)}>Đổi ảnh</button>
                </p>
              ) : (
                <Dropzone accept=".png,.jpg,.jpeg,.webp,.svg" compact onFiles={(f) => setImage(f[0])} label="Chọn ảnh watermark" hint="PNG nền trong suốt cho kết quả đẹp nhất" />
              )}
              <Opt label="Độ rộng ảnh" htmlFor="wm-pct">
                <Range id="wm-pct" value={imgPct} onChange={setImgPct} min={5} max={100} format={(v) => `${v}%`} />
              </Opt>
            </>
          )}
          <Opt label="Bố cục">
            <Segmented label="Bố cục" value={layout} onChange={setLayout} options={[{ value: "single", label: "Một vị trí" }, { value: "tile", label: "Phủ kín trang" }]} />
          </Opt>
          {layout === "single" ? (
            <div className="grid grid-cols-[auto_1fr] items-start gap-4">
              <Opt label="Vị trí">
                <PositionPicker value={pos} onChange={setPos} />
              </Opt>
              <Opt label="Cách mép" htmlFor="wm-m">
                <NumberInput id="wm-m" value={margin} onChange={setMargin} min={0} max={200} suffix="mm" />
              </Opt>
            </div>
          ) : (
            <Opt label="Khoảng cách" htmlFor="wm-gap">
              <NumberInput id="wm-gap" value={gap} onChange={setGap} min={0} max={200} suffix="mm" />
            </Opt>
          )}
          <Opt label="Góc xoay" htmlFor="wm-angle">
            <Range id="wm-angle" value={angle} onChange={setAngle} min={-90} max={90} format={(v) => `${v}°`} />
          </Opt>
          <Opt label="Độ đậm" htmlFor="wm-op">
            <Range id="wm-op" value={opacity} onChange={setOpacity} min={5} max={100} format={(v) => `${v}%`} />
          </Opt>
          <RunBar state={state} onRun={apply} label="Thêm watermark" disabled={!pdf.file || (kind === "image" && !image)} />
        </>
      }
    />
  );
}
