"use client";

import * as React from "react";

import { baseName, pdfBlob } from "../lib/files";
import { loadPdf, pdfLib, savePdf } from "../lib/pdf";
import { visualRectToPage, visualSize } from "../lib/place";
import { Check, Opt, Results, RunBar, Segmented, ToolLayout, useRunner } from "../ui/kit";
import { PagePreview } from "./page-preview";
import { SinglePdfPicker, useSinglePdf } from "./single-pdf";

export default function SplitHalfTool() {
  const { state, run, reset } = useRunner();
  const pdf = useSinglePdf(reset);
  const [dir, setDir] = React.useState<"vertical" | "horizontal">("vertical");
  const [rtl, setRtl] = React.useState(false);

  const apply = () =>
    run(async () => {
      if (!pdf.file) return [];
      const { PDFDocument } = await pdfLib();
      const src = await loadPdf(pdf.file);
      const out = await PDFDocument.create();
      const idx = src.getPageIndices();
      for (const i of idx) {
        const [a, b] = await out.copyPages(src, [i, i]);
        const { w, h } = visualSize(src.getPage(i));
        const halves =
          dir === "vertical"
            ? [visualRectToPage(a, 0, 0, w / 2, h), visualRectToPage(b, w / 2, 0, w / 2, h)]
            : [visualRectToPage(a, 0, h / 2, w, h / 2), visualRectToPage(b, 0, 0, w, h / 2)];
        const pair = rtl ? [[a, halves[1]], [b, halves[0]]] as const : [[a, halves[0]], [b, halves[1]]] as const;
        for (const [p, r] of pair) {
          p.setCropBox(r.x, r.y, r.width, r.height);
          p.setMediaBox(r.x, r.y, r.width, r.height);
          out.addPage(p);
        }
      }
      return [{ name: `${baseName(pdf.file.name)}-cat-doi.pdf`, blob: pdfBlob(await savePdf(out)) }];
    });

  return (
    <ToolLayout
      main={
        <div className="flex flex-col gap-4">
          <SinglePdfPicker {...pdf} />
          {pdf.doc && (
            <PagePreview
              doc={pdf.doc}
              width={440}
              overlay={() => <div className={dir === "vertical" ? "absolute inset-y-0 left-1/2 border-l-2 border-dashed border-primary" : "absolute inset-x-0 top-1/2 border-t-2 border-dashed border-primary"} />}
            />
          )}
          <Results state={state} onReset={reset} />
        </div>
      }
      side={
        <>
          <Opt label="Đường cắt">
            <Segmented label="Đường cắt" value={dir} onChange={setDir} options={[{ value: "vertical", label: "Dọc (trái | phải)" }, { value: "horizontal", label: "Ngang (trên / dưới)" }]} />
          </Opt>
          {dir === "vertical" && <Check checked={rtl} onChange={setRtl} label="Phải sang trái" hint="Cho sách đọc từ phải sang trái." />}
          <RunBar state={state} onRun={apply} label="Cắt đôi trang" disabled={!pdf.file} />
        </>
      }
    />
  );
}
