"use client";

import * as React from "react";

import { baseName, parseRanges, type OutputFile } from "../lib/files";
import { canvasToBlob, renderPage } from "../lib/pdfjs";
import { Check, Opt, Range, Results, RunBar, Segmented, SelectInput, TextInput, ToolLayout, useRunner } from "../ui/kit";
import { SinglePdfPicker, useSinglePdf } from "./single-pdf";
import type { ToolProps } from "./types";

export default function PdfToImagesTool({ preset }: ToolProps) {
  const { state, run, reset } = useRunner();
  const pdf = useSinglePdf(reset);
  const [format, setFormat] = React.useState<"jpg" | "png">((preset.format as "jpg" | "png") ?? "jpg");
  const [dpi, setDpi] = React.useState("150");
  const [quality, setQuality] = React.useState(85);
  const [gray, setGray] = React.useState(false);
  const [range, setRange] = React.useState("");

  const convert = () =>
    run(async (progress) => {
      const doc = pdf.doc;
      if (!doc || !pdf.file) return [];
      const idx = range.trim() ? parseRanges(range, doc.numPages).flat() : Array.from({ length: doc.numPages }, (_, i) => i);
      const scale = Number(dpi) / 72;
      const outputs: OutputFile[] = [];
      const pad = String(doc.numPages).length;
      for (let k = 0; k < idx.length; k++) {
        progress(`Đang xuất trang ${k + 1}/${idx.length}…`);
        const canvas = await renderPage(doc, idx[k] + 1, { scale });
        if (gray) {
          const ctx = canvas.getContext("2d")!;
          ctx.filter = "grayscale(1)";
          ctx.drawImage(canvas, 0, 0);
          ctx.filter = "none";
        }
        const blob = await canvasToBlob(canvas, format === "jpg" ? "image/jpeg" : "image/png", quality / 100);
        canvas.width = canvas.height = 0;
        outputs.push({ name: `${baseName(pdf.file.name)}-trang-${String(idx[k] + 1).padStart(pad, "0")}.${format}`, blob });
      }
      return outputs;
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
          <Opt label="Định dạng">
            <Segmented label="Định dạng" value={format} onChange={setFormat} options={[{ value: "jpg", label: "JPG" }, { value: "png", label: "PNG" }]} />
          </Opt>
          <Opt label="Độ phân giải" htmlFor="p2i-dpi" hint="DPI càng cao ảnh càng nét và nặng. 150 đủ xem trên màn hình, 300 để in.">
            <SelectInput id="p2i-dpi" value={dpi} onChange={setDpi} options={["72", "96", "150", "200", "300", "600"].map((v) => ({ value: v, label: `${v} DPI` }))} />
          </Opt>
          {format === "jpg" && (
            <Opt label="Chất lượng" htmlFor="p2i-q">
              <Range id="p2i-q" value={quality} onChange={setQuality} min={30} max={100} format={(v) => `${v}%`} />
            </Opt>
          )}
          <Opt label="Trang" htmlFor="p2i-range" hint="Để trống để xuất tất cả. Ví dụ: 1-3, 5">
            <TextInput id="p2i-range" value={range} onChange={setRange} placeholder="Tất cả các trang" />
          </Opt>
          <Check checked={gray} onChange={setGray} label="Thang xám (đen trắng)" />
          <RunBar state={state} onRun={convert} label="Chuyển sang ảnh" disabled={!pdf.doc} />
        </>
      }
    />
  );
}
