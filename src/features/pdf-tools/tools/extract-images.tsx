"use client";

import * as React from "react";

import { baseName, type OutputFile } from "../lib/files";
import { canvasToBlob, pdfjs } from "../lib/pdfjs";
import { NumberInput, Opt, Results, RunBar, Segmented, ToolLayout, useRunner } from "../ui/kit";
import { SinglePdfPicker, useSinglePdf } from "./single-pdf";

type ImgObj = { width: number; height: number; bitmap?: ImageBitmap; data?: Uint8ClampedArray; kind?: number };

/** Đổi dữ liệu ảnh pdf.js (bitmap hoặc mảng điểm ảnh) sang canvas. */
function toCanvas(img: ImgObj) {
  const c = document.createElement("canvas");
  c.width = img.width;
  c.height = img.height;
  const ctx = c.getContext("2d")!;
  if (img.bitmap) {
    ctx.drawImage(img.bitmap, 0, 0);
    return c;
  }
  if (!img.data) return null;
  const out = ctx.createImageData(img.width, img.height);
  const d = img.data;
  const n = img.width * img.height;
  if (img.kind === 3) out.data.set(d.subarray(0, n * 4));
  else if (img.kind === 2) for (let i = 0; i < n; i++) { out.data[i * 4] = d[i * 3]; out.data[i * 4 + 1] = d[i * 3 + 1]; out.data[i * 4 + 2] = d[i * 3 + 2]; out.data[i * 4 + 3] = 255; }
  else if (img.kind === 1) {
    // 1 bit/điểm, mỗi hàng làm tròn lên byte.
    const rowBytes = (img.width + 7) >> 3;
    for (let y = 0; y < img.height; y++)
      for (let x = 0; x < img.width; x++) {
        const v = (d[y * rowBytes + (x >> 3)] >> (7 - (x & 7))) & 1 ? 255 : 0;
        const o = (y * img.width + x) * 4;
        out.data[o] = out.data[o + 1] = out.data[o + 2] = v;
        out.data[o + 3] = 255;
      }
  } else return null;
  ctx.putImageData(out, 0, 0);
  return c;
}

export default function ExtractImagesTool() {
  const { state, run, reset } = useRunner();
  const pdf = useSinglePdf(reset);
  const [format, setFormat] = React.useState<"png" | "jpg">("png");
  const [minSize, setMinSize] = React.useState(48);

  const go = () =>
    run(async (progress) => {
      const doc = pdf.doc;
      if (!doc || !pdf.file) return [];
      const { OPS } = await pdfjs();
      const outputs: OutputFile[] = [];
      const seen = new Set<string>();
      let skipped = 0;
      for (let p = 1; p <= doc.numPages; p++) {
        progress(`Đang quét trang ${p}/${doc.numPages}…`);
        const page = await doc.getPage(p);
        const ops = await page.getOperatorList();
        let k = 0;
        for (let i = 0; i < ops.fnArray.length; i++) {
          const fn = ops.fnArray[i];
          if (fn !== OPS.paintImageXObject && fn !== OPS.paintImageXObjectRepeat && fn !== OPS.paintInlineImageXObject) continue;
          const arg = ops.argsArray[i][0] as string | ImgObj;
          let img: ImgObj | null = null;
          if (typeof arg === "string") {
            if (seen.has(arg)) continue;
            seen.add(arg);
            const store = arg.startsWith("g_") ? page.commonObjs : page.objs;
            img = await new Promise<ImgObj | null>((resolve) => {
              try {
                store.get(arg, (o: ImgObj) => resolve(o ?? null));
              } catch {
                resolve(null);
              }
              setTimeout(() => resolve(null), 5000);
            });
          } else img = arg;
          if (!img || img.width < minSize || img.height < minSize) {
            skipped++;
            continue;
          }
          const c = toCanvas(img);
          if (!c) continue;
          const blob = await canvasToBlob(c, format === "png" ? "image/png" : "image/jpeg", 0.92);
          outputs.push({ name: `${baseName(pdf.file.name)}-trang-${p}-anh-${++k}.${format}`, blob });
        }
        page.cleanup();
      }
      if (outputs.length === 0) throw new Error(skipped ? `Chỉ có ảnh nhỏ hơn ${minSize}px (biểu tượng, đường kẻ). Giảm kích thước tối thiểu để lấy cả các ảnh này.` : "Không tìm thấy ảnh nào trong file.");
      return { outputs, note: skipped ? `Bỏ qua ${skipped} ảnh nhỏ hơn ${minSize}px.` : undefined };
    });

  return (
    <ToolLayout
      main={
        <div className="flex flex-col gap-4">
          <SinglePdfPicker {...pdf} />
          <Results state={state} onReset={reset} />
        </div>
      }
      side={
        <>
          <p className="text-sm text-muted-foreground">Lấy ra các ảnh được nhúng trong PDF (ảnh sản phẩm, hình minh hoạ, ảnh chụp) ở độ phân giải gốc.</p>
          <Opt label="Định dạng">
            <Segmented label="Định dạng" value={format} onChange={setFormat} options={[{ value: "png", label: "PNG (giữ nguyên)" }, { value: "jpg", label: "JPG (nhẹ hơn)" }]} />
          </Opt>
          <Opt label="Bỏ qua ảnh nhỏ hơn" htmlFor="xi-min" hint="Lọc bỏ biểu tượng, đường kẻ, chấm trang trí.">
            <NumberInput id="xi-min" value={minSize} onChange={setMinSize} min={1} max={2000} suffix="px" />
          </Opt>
          <RunBar state={state} onRun={go} label="Xuất hình ảnh" disabled={!pdf.doc} />
        </>
      }
    />
  );
}
