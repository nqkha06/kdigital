"use client";

import * as React from "react";

import { baseName, pdfBlob } from "../lib/files";
import { loadPdf, MM, savePdf } from "../lib/pdf";
import { visualRectToPage, visualSize } from "../lib/place";
import { NumberInput, Opt, Results, RunBar, ToolLayout, useRunner } from "../ui/kit";
import { PagePreview } from "./page-preview";
import { SinglePdfPicker, useSinglePdf } from "./single-pdf";

export default function CropTool() {
  const { state, run, reset } = useRunner();
  const pdf = useSinglePdf(reset);
  const [m, setM] = React.useState({ top: 10, right: 10, bottom: 10, left: 10 });
  const [measured, setMeasured] = React.useState<{ doc: unknown; w: number; h: number } | null>(null);
  const pageSize = measured && measured.doc === pdf.doc ? measured : null;

  React.useEffect(() => {
    const doc = pdf.doc;
    if (!doc) return;
    doc.getPage(1).then((p) => {
      const v = p.getViewport({ scale: 1 });
      setMeasured({ doc, w: v.width, h: v.height });
    });
  }, [pdf.doc]);

  const set = (k: keyof typeof m) => (v: number) => setM((x) => ({ ...x, [k]: Math.max(0, v) }));

  const apply = () =>
    run(async () => {
      if (!pdf.file) return [];
      const doc = await loadPdf(pdf.file);
      for (const page of doc.getPages()) {
        const { w, h } = visualSize(page);
        const l = m.left * MM, r = m.right * MM, t = m.top * MM, b = m.bottom * MM;
        if (l + r >= w || t + b >= h) throw new Error("Lề cắt lớn hơn kích thước trang.");
        const rect = visualRectToPage(page, l, b, w - l - r, h - t - b);
        page.setCropBox(rect.x, rect.y, rect.width, rect.height);
        page.setMediaBox(rect.x, rect.y, rect.width, rect.height);
      }
      return [{ name: `${baseName(pdf.file.name)}-da-cat.pdf`, blob: pdfBlob(await savePdf(doc)) }];
    });

  return (
    <ToolLayout
      main={
        <div className="flex flex-col gap-4">
          <SinglePdfPicker {...pdf} />
          {pdf.doc && pageSize && (
            <PagePreview
              doc={pdf.doc}
              overlay={({ w }) => {
                const k = w / pageSize.w; // px mỗi pt
                const s = (mm: number) => mm * MM * k;
                return <div className="absolute border-2 border-dashed border-primary" style={{ top: s(m.top), right: s(m.right), bottom: s(m.bottom), left: s(m.left), boxShadow: "0 0 0 9999px rgba(11,23,48,0.45)" }} />;
              }}
            />
          )}
          <Results state={state} onReset={reset} />
        </div>
      }
      side={
        <>
          <p className="text-sm text-muted-foreground">Phần tối trên ảnh xem trước sẽ bị cắt bỏ. Áp dụng cho mọi trang.</p>
          <div className="grid grid-cols-2 gap-3">
            <Opt label="Trên" htmlFor="c-t"><NumberInput id="c-t" value={m.top} onChange={set("top")} min={0} suffix="mm" /></Opt>
            <Opt label="Dưới" htmlFor="c-b"><NumberInput id="c-b" value={m.bottom} onChange={set("bottom")} min={0} suffix="mm" /></Opt>
            <Opt label="Trái" htmlFor="c-l"><NumberInput id="c-l" value={m.left} onChange={set("left")} min={0} suffix="mm" /></Opt>
            <Opt label="Phải" htmlFor="c-r"><NumberInput id="c-r" value={m.right} onChange={set("right")} min={0} suffix="mm" /></Opt>
          </div>
          <RunBar state={state} onRun={apply} label="Cắt PDF" disabled={!pdf.file} />
        </>
      }
    />
  );
}
