"use client";

import * as React from "react";

import { baseName, pdfBlob } from "../lib/files";
import { savePdf } from "../lib/pdf";
import { rasterizePages } from "../lib/raster";
import { Check, Opt, Range, Results, RunBar, SelectInput, ToolLayout, useRunner } from "../ui/kit";
import { PagePreview } from "./page-preview";
import { SinglePdfPicker, useSinglePdf } from "./single-pdf";
import type { ToolProps } from "./types";

/** Raster hoá (mode=rasterize) hoặc đảo màu (mode=invert): dựng lại mỗi trang thành ảnh. */
export default function RasterTool({ preset }: ToolProps) {
  const invert = preset.mode === "invert";
  const { state, run, reset } = useRunner();
  const pdf = useSinglePdf(reset);
  const [dpi, setDpi] = React.useState(invert ? "150" : "200");
  const [quality, setQuality] = React.useState(85);
  const [gray, setGray] = React.useState(false);

  const go = () =>
    run(async (progress) => {
      if (!pdf.doc || !pdf.file || !pdf.bytes) return [];
      const filter = [invert ? "invert(1)" : "", invert ? "hue-rotate(180deg)" : "", gray ? "grayscale(1)" : ""].filter(Boolean).join(" ");
      const out = await rasterizePages(pdf.doc, pdf.bytes, {
        dpi: Number(dpi),
        quality,
        progress,
        transform: filter
          ? (ctx, canvas) => {
              ctx.filter = filter;
              ctx.drawImage(canvas, 0, 0);
              ctx.filter = "none";
            }
          : undefined,
      });
      return [{ name: `${baseName(pdf.file.name)}-${invert ? "dao-mau" : "raster"}.pdf`, blob: pdfBlob(await savePdf(out)) }];
    });

  return (
    <ToolLayout
      main={
        <div className="flex flex-col gap-4">
          <SinglePdfPicker {...pdf} />
          <Results state={state} onReset={reset} />
          {pdf.doc && state.status !== "done" && <PagePreview doc={pdf.doc} width={420} />}
        </div>
      }
      side={
        <>
          <p className="text-sm text-muted-foreground">
            {invert
              ? "Đảo màu trang (nền trắng thành đen) để đọc ban đêm hoặc in tiết kiệm. Màu sắc được giữ gần đúng tông nhờ xoay sắc độ."
              : "Chuyển mỗi trang thành ảnh. Người nhận không thể bôi chọn, sao chép hay sửa chữ; dùng khi gửi bản xem trước, hồ sơ cần chống chỉnh sửa."}
          </p>
          <Opt label="Độ phân giải" htmlFor="rs-dpi" hint="Cao hơn: nét hơn nhưng file nặng hơn.">
            <SelectInput id="rs-dpi" value={dpi} onChange={setDpi} options={["100", "150", "200", "300"].map((v) => ({ value: v, label: `${v} DPI` }))} />
          </Opt>
          <Opt label="Chất lượng ảnh" htmlFor="rs-q">
            <Range id="rs-q" value={quality} onChange={setQuality} min={40} max={100} format={(v) => `${v}%`} />
          </Opt>
          <Check checked={gray} onChange={setGray} label="Thang xám" />
          <p className="text-xs text-muted-foreground">Kết quả không còn lớp chữ: không tìm kiếm hay sao chép được.</p>
          <RunBar state={state} onRun={go} label={invert ? "Đảo màu PDF" : "Raster hóa PDF"} disabled={!pdf.doc} />
        </>
      }
    />
  );
}
