"use client";

import * as React from "react";

import { baseName, pdfBlob } from "../lib/files";
import { embedFont, loadPdf, MM, PAPER, pdfLib, savePdf } from "../lib/pdf";
import { drawPageInBox, visualSize } from "../lib/place";
import { Check, NumberInput, Opt, Results, RunBar, Segmented, SelectInput, TextInput, ToolLayout, useRunner } from "../ui/kit";
import { SinglePdfPicker, useSinglePdf } from "./single-pdf";

export default function PosterTool() {
  const { state, run, reset } = useRunner();
  const pdf = useSinglePdf(reset);
  const [grid, setGrid] = React.useState("2x2");
  const [paper, setPaper] = React.useState("A4");
  const [orient, setOrient] = React.useState<"portrait" | "landscape">("portrait");
  const [overlap, setOverlap] = React.useState(10);
  const [margin, setMargin] = React.useState(6);
  const [labels, setLabels] = React.useState(true);
  const [range, setRange] = React.useState("1");

  const go = () =>
    run(async (progress) => {
      if (!pdf.file) return [];
      const { PDFDocument, degrees, rgb } = await pdfLib();
      const src = await loadPdf(pdf.file);
      const out = await PDFDocument.create();
      const font = labels ? await embedFont(out, "sans") : null;
      const [cols, rows] = grid.split("x").map(Number);
      let [tw, th] = PAPER[paper];
      if (orient === "landscape") [tw, th] = [th, tw];
      const m = margin * MM;
      const ov = overlap * MM;
      // Vùng nội dung mỗi tờ trừ lề; các tờ chồng lên nhau một đoạn "ov" để dán.
      const cw = tw - 2 * m;
      const ch = th - 2 * m;
      const bigW = cols * cw - (cols - 1) * ov;
      const bigH = rows * ch - (rows - 1) * ov;
      const pageNums = range.split(/[,\s]+/).filter(Boolean).map(Number).filter((n) => n >= 1 && n <= src.getPageCount());
      if (pageNums.length === 0) throw new Error("Hãy nhập số trang hợp lệ.");
      for (const n of pageNums) {
        progress(`Đang chia trang ${n}…`);
        const page = src.getPage(n - 1);
        const [emb] = await out.embedPages([page]);
        const { r } = visualSize(page);
        for (let row = 0; row < rows; row++) {
          for (let col = 0; col < cols; col++) {
            const sheet = out.addPage([tw, th]);
            // Vẽ cả trang phóng to, dịch sao cho phần ô (row, col) rơi vào vùng nội dung của tờ.
            const offX = m - col * (cw - ov);
            const offY = m - (rows - 1 - row) * (ch - ov);
            drawPageInBox(sheet, emb, r, { x: offX, y: offY, w: bigW, h: bigH }, degrees);
            // Phủ trắng phần lề để in sạch, rồi vẽ khung cắt.
            const white = rgb(1, 1, 1);
            sheet.drawRectangle({ x: 0, y: 0, width: tw, height: m, color: white });
            sheet.drawRectangle({ x: 0, y: th - m, width: tw, height: m, color: white });
            sheet.drawRectangle({ x: 0, y: 0, width: m, height: th, color: white });
            sheet.drawRectangle({ x: tw - m, y: 0, width: m, height: th, color: white });
            sheet.drawRectangle({ x: m, y: m, width: cw, height: ch, borderColor: rgb(0.7, 0.7, 0.7), borderWidth: 0.4, borderDashArray: [3, 3] });
            if (font) sheet.drawText(`Trang ${n} · Hàng ${row + 1}/${rows} · Cột ${col + 1}/${cols}`, { x: m, y: m / 2 - 2.5, size: 7, font, color: rgb(0.45, 0.45, 0.45) });
          }
        }
      }
      const finalW = Math.round(bigW / MM / 10);
      const finalH = Math.round(bigH / MM / 10);
      return {
        outputs: [{ name: `${baseName(pdf.file.name)}-poster-${grid}.pdf`, blob: pdfBlob(await savePdf(out)) }],
        note: `Mỗi trang thành ${cols * rows} tờ ${paper}. Kích thước poster sau khi dán khoảng ${finalW} × ${finalH} cm (tối đa, giữ tỉ lệ trang gốc).`,
      };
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
          <p className="text-sm text-muted-foreground">Phóng to một trang ra nhiều tờ giấy thường để in rồi ghép thành poster, sơ đồ, bản vẽ khổ lớn.</p>
          <Opt label="Số tờ (cột × hàng)">
            <Segmented label="Số tờ" value={grid} onChange={setGrid} options={["2x1", "2x2", "3x3", "4x4"].map((g) => ({ value: g, label: g.replace("x", "×") }))} />
          </Opt>
          <div className="grid grid-cols-2 gap-3">
            <Opt label="Giấy in" htmlFor="ps-paper">
              <SelectInput id="ps-paper" value={paper} onChange={setPaper} options={["A4", "A3", "Letter"].map((k) => ({ value: k, label: k }))} />
            </Opt>
            <Opt label="Hướng" htmlFor="ps-o">
              <SelectInput id="ps-o" value={orient} onChange={setOrient} options={[{ value: "portrait", label: "Dọc" }, { value: "landscape", label: "Ngang" }]} />
            </Opt>
            <Opt label="Phần chồng để dán" htmlFor="ps-ov">
              <NumberInput id="ps-ov" value={overlap} onChange={setOverlap} min={0} max={40} suffix="mm" />
            </Opt>
            <Opt label="Lề máy in" htmlFor="ps-m">
              <NumberInput id="ps-m" value={margin} onChange={setMargin} min={0} max={20} suffix="mm" />
            </Opt>
          </div>
          <Opt label="Trang cần in poster" htmlFor="ps-r" hint="Ví dụ: 1 hoặc 1, 3">
            <TextInput id="ps-r" value={range} onChange={setRange} />
          </Opt>
          <Check checked={labels} onChange={setLabels} label="Ghi vị trí hàng/cột trên mỗi tờ" />
          <RunBar state={state} onRun={go} label="Tạo poster" disabled={!pdf.file} />
        </>
      }
    />
  );
}
