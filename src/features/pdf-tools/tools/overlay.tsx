"use client";

import * as React from "react";

import { baseName, pdfBlob } from "../lib/files";
import { loadPdf, pdfLib, savePdf } from "../lib/pdf";
import { drawPageInBox, visualSize } from "../lib/place";
import { Dropzone, FileList, Opt, Results, RunBar, Segmented, ToolLayout, useRunner } from "../ui/kit";

export default function OverlayTool() {
  const { state, run, reset } = useRunner();
  const [main, setMain] = React.useState<File | null>(null);
  const [layer, setLayer] = React.useState<File | null>(null);
  const [mode, setMode] = React.useState<"first" | "pages">("first");
  const [position, setPosition] = React.useState<"background" | "foreground">("background");

  const go = () =>
    run(async () => {
      if (!main || !layer) return [];
      const { PDFDocument, degrees } = await pdfLib();
      const src = await loadPdf(main);
      const over = await loadPdf(layer);
      const out = await PDFDocument.create();
      const srcPages = src.getPages();
      const overPages = over.getPages();
      const embSrc = await out.embedPages(srcPages);
      const embOver = await out.embedPages(overPages);
      srcPages.forEach((p, i) => {
        const { w, h, r } = visualSize(p);
        const page = out.addPage([w, h]);
        const oi = mode === "first" ? 0 : i % overPages.length;
        const box = { x: 0, y: 0, w, h };
        const drawOver = () => drawPageInBox(page, embOver[oi], visualSize(overPages[oi]).r, box, degrees);
        if (position === "background") drawOver();
        drawPageInBox(page, embSrc[i], r, box, degrees);
        if (position === "foreground") drawOver();
      });
      return [{ name: `${baseName(main.name)}-lop-phu.pdf`, blob: pdfBlob(await savePdf(out)) }];
    });

  return (
    <ToolLayout
      main={
        <div className="flex flex-col gap-5">
          <div>
            <h2 className="mb-2 text-sm font-medium text-heading">1. File nội dung</h2>
            {main ? <FileList files={[main]} onChange={() => setMain(null)} /> : <Dropzone accept=".pdf" compact onFiles={(f) => { setMain(f[0]); reset(); }} label="Chọn file nội dung" />}
          </div>
          <div>
            <h2 className="mb-2 text-sm font-medium text-heading">2. File lớp phủ (giấy tiêu đề, khung, con dấu…)</h2>
            {layer ? <FileList files={[layer]} onChange={() => setLayer(null)} /> : <Dropzone accept=".pdf" compact onFiles={(f) => { setLayer(f[0]); reset(); }} label="Chọn file lớp phủ" />}
          </div>
          <Results state={state} onReset={reset} />
        </div>
      }
      side={
        <>
          <p className="text-sm text-muted-foreground">Ghép trang của file lớp phủ lên từng trang nội dung, ví dụ in văn bản lên mẫu giấy tiêu đề công ty. Lớp phủ được co giãn vừa khổ trang nội dung.</p>
          <Opt label="Vị trí lớp phủ">
            <Segmented label="Vị trí lớp phủ" value={position} onChange={setPosition} options={[{ value: "background", label: "Phía sau nội dung" }, { value: "foreground", label: "Phía trước" }]} />
          </Opt>
          <Opt label="Trang lớp phủ dùng cho">
            <Segmented label="Trang lớp phủ" value={mode} onChange={setMode} options={[{ value: "first", label: "Trang 1 cho mọi trang" }, { value: "pages", label: "Lần lượt theo trang" }]} />
          </Opt>
          <RunBar state={state} onRun={go} label="Tạo PDF" disabled={!main || !layer} />
        </>
      }
    />
  );
}
