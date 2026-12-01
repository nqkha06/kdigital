"use client";

import * as React from "react";

import { baseName, pdfBlob } from "../lib/files";
import { loadPdf, MM, PAPER, pdfLib, savePdf } from "../lib/pdf";
import { drawPageInBox, visualSize } from "../lib/place";
import { NumberInput, Opt, Results, RunBar, Segmented, SelectInput, ToolLayout, useRunner } from "../ui/kit";
import { SinglePdfPicker, useSinglePdf } from "./single-pdf";

export default function ResizeTool() {
  const { state, run, reset } = useRunner();
  const pdf = useSinglePdf(reset);
  const [paper, setPaper] = React.useState("A4");
  const [orient, setOrient] = React.useState<"auto" | "portrait" | "landscape">("auto");
  const [margin, setMargin] = React.useState(0);

  const apply = () =>
    run(async (progress) => {
      if (!pdf.file) return [];
      const { PDFDocument, degrees } = await pdfLib();
      const src = await loadPdf(pdf.file);
      const out = await PDFDocument.create();
      const pages = src.getPages();
      const embedded = await out.embedPages(pages);
      for (let i = 0; i < pages.length; i++) {
        progress(`Đang xử lý trang ${i + 1}/${pages.length}…`);
        const { w, h, r } = visualSize(pages[i]);
        let [pw, ph] = PAPER[paper];
        const land = orient === "landscape" || (orient === "auto" && w > h);
        if (land) [pw, ph] = [ph, pw];
        const page = out.addPage([pw, ph]);
        const m = margin * MM;
        drawPageInBox(page, embedded[i], r, { x: m, y: m, w: pw - 2 * m, h: ph - 2 * m }, degrees);
      }
      return [{ name: `${baseName(pdf.file.name)}-${paper}.pdf`, blob: pdfBlob(await savePdf(out)) }];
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
          <Opt label="Khổ giấy mới" htmlFor="rs-paper">
            <SelectInput id="rs-paper" value={paper} onChange={setPaper} options={Object.keys(PAPER).map((k) => ({ value: k, label: k }))} />
          </Opt>
          <Opt label="Hướng">
            <Segmented label="Hướng" value={orient} onChange={setOrient} options={[{ value: "auto", label: "Theo trang gốc" }, { value: "portrait", label: "Dọc" }, { value: "landscape", label: "Ngang" }]} />
          </Opt>
          <Opt label="Lề" htmlFor="rs-m" hint="Nội dung được co giãn cho vừa khổ mới, giữ nguyên tỉ lệ.">
            <NumberInput id="rs-m" value={margin} onChange={setMargin} min={0} max={50} suffix="mm" />
          </Opt>
          <RunBar state={state} onRun={apply} label="Đổi kích thước" disabled={!pdf.file} />
        </>
      }
    />
  );
}
