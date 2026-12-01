"use client";

import * as React from "react";

import { baseName, pdfBlob } from "../lib/files";
import { loadPdf, MM, PAPER, pdfLib, savePdf } from "../lib/pdf";
import { drawPageInBox, visualSize } from "../lib/place";
import { Check, NumberInput, Opt, Results, RunBar, Segmented, SelectInput, ToolLayout, useRunner } from "../ui/kit";
import { SinglePdfPicker, useSinglePdf } from "./single-pdf";

const grids: Record<string, [number, number]> = { "2": [2, 1], "4": [2, 2], "6": [3, 2], "8": [4, 2], "9": [3, 3], "16": [4, 4] };

export default function NupTool() {
  const { state, run, reset } = useRunner();
  const pdf = useSinglePdf(reset);
  const [per, setPer] = React.useState("2");
  const [paper, setPaper] = React.useState("A4");
  const [orient, setOrient] = React.useState<"auto" | "portrait" | "landscape">("auto");
  const [order, setOrder] = React.useState<"row" | "col">("row");
  const [margin, setMargin] = React.useState(8);
  const [spacing, setSpacing] = React.useState(4);
  const [border, setBorder] = React.useState(false);

  const apply = () =>
    run(async () => {
      if (!pdf.file) return [];
      const { PDFDocument, degrees, rgb } = await pdfLib();
      const src = await loadPdf(pdf.file);
      const out = await PDFDocument.create();
      const pages = src.getPages();
      const emb = await out.embedPages(pages);
      const [a, b] = grids[per];
      const first = visualSize(pages[0]);
      const srcPortrait = first.h >= first.w;
      // 2 và 8 trang dọc xếp đẹp nhất trên giấy ngang; 4, 6, 9, 16 trang dọc trên giấy dọc.
      const wide = per === "2" || per === "8";
      const land = orient === "landscape" || (orient === "auto" && (srcPortrait ? wide : !wide));
      let [pw, ph] = PAPER[paper];
      if (land) [pw, ph] = [ph, pw];
      const [cols, rows] = land ? [a, b] : [b, a];
      const m = margin * MM, g = spacing * MM;
      const cw = (pw - 2 * m - (cols - 1) * g) / cols;
      const ch = (ph - 2 * m - (rows - 1) * g) / rows;
      const n = cols * rows;
      for (let i = 0; i < pages.length; i += n) {
        const sheet = out.addPage([pw, ph]);
        for (let k = 0; k < n && i + k < pages.length; k++) {
          const c = order === "row" ? k % cols : Math.floor(k / rows);
          const r = order === "row" ? Math.floor(k / cols) : k % rows;
          const box = { x: m + c * (cw + g), y: ph - m - (r + 1) * ch - r * g, w: cw, h: ch };
          drawPageInBox(sheet, emb[i + k], visualSize(pages[i + k]).r, box, degrees);
          if (border) sheet.drawRectangle({ x: box.x, y: box.y, width: box.w, height: box.h, borderColor: rgb(0.6, 0.6, 0.6), borderWidth: 0.5 });
        }
      }
      return [{ name: `${baseName(pdf.file.name)}-${per}-trang-moi-mat.pdf`, blob: pdfBlob(await savePdf(out)) }];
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
          <Opt label="Số trang mỗi mặt">
            <Segmented label="Số trang mỗi mặt" value={per} onChange={setPer} options={Object.keys(grids).map((k) => ({ value: k, label: k }))} />
          </Opt>
          <div className="grid grid-cols-2 gap-3">
            <Opt label="Khổ giấy" htmlFor="nup-paper">
              <SelectInput id="nup-paper" value={paper} onChange={setPaper} options={Object.keys(PAPER).map((k) => ({ value: k, label: k }))} />
            </Opt>
            <Opt label="Thứ tự" htmlFor="nup-order">
              <SelectInput id="nup-order" value={order} onChange={setOrder} options={[{ value: "row", label: "Theo hàng" }, { value: "col", label: "Theo cột" }]} />
            </Opt>
          </div>
          <Opt label="Hướng giấy">
            <Segmented label="Hướng giấy" value={orient} onChange={setOrient} options={[{ value: "auto", label: "Tự động" }, { value: "portrait", label: "Dọc" }, { value: "landscape", label: "Ngang" }]} />
          </Opt>
          <div className="grid grid-cols-2 gap-3">
            <Opt label="Lề" htmlFor="nup-m"><NumberInput id="nup-m" value={margin} onChange={setMargin} min={0} suffix="mm" /></Opt>
            <Opt label="Khoảng cách" htmlFor="nup-g"><NumberInput id="nup-g" value={spacing} onChange={setSpacing} min={0} suffix="mm" /></Opt>
          </div>
          <Check checked={border} onChange={setBorder} label="Vẽ viền quanh mỗi trang" />
          <RunBar state={state} onRun={apply} label="Tạo PDF" disabled={!pdf.file} />
        </>
      }
    />
  );
}
