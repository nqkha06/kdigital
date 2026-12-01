"use client";

import * as React from "react";

import { baseName, pdfBlob } from "../lib/files";
import { loadPdf, MM, PAPER, pdfLib, savePdf } from "../lib/pdf";
import { drawPageInBox, visualSize } from "../lib/place";
import { Check, NumberInput, Opt, Results, RunBar, SelectInput, ToolLayout, useRunner } from "../ui/kit";
import { SinglePdfPicker, useSinglePdf } from "./single-pdf";

/**
 * Tập sách gấp giữa (saddle-stitch): mỗi tờ in 2 mặt, mỗi mặt 2 trang.
 * Tờ s: mặt trước [N-1-2s | 2s], mặt sau [2s+1 | N-2-2s] (đánh số từ 0, N chia hết cho 4).
 */
export function bookletOrder(n: number, rtl = false): [number, number][] {
  const total = Math.ceil(n / 4) * 4;
  const sides: [number, number][] = [];
  for (let s = 0; s < total / 4; s++) {
    sides.push([total - 1 - 2 * s, 2 * s]);
    sides.push([2 * s + 1, total - 2 - 2 * s]);
  }
  return rtl ? sides.map(([a, b]) => [b, a]) : sides;
}

export default function BookletTool() {
  const { state, run, reset } = useRunner();
  const pdf = useSinglePdf(reset);
  const [paper, setPaper] = React.useState("A4");
  const [margin, setMargin] = React.useState(5);
  const [rtl, setRtl] = React.useState(false);

  const go = () =>
    run(async () => {
      if (!pdf.file) return [];
      const { PDFDocument, degrees } = await pdfLib();
      const src = await loadPdf(pdf.file);
      const out = await PDFDocument.create();
      const pages = src.getPages();
      const emb = await out.embedPages(pages);
      // Tờ ngang: mỗi nửa là một trang của tập sách.
      const [pw, ph] = [PAPER[paper][1], PAPER[paper][0]];
      const m = margin * MM;
      const half = pw / 2;
      for (const [l, r] of bookletOrder(pages.length, rtl)) {
        const sheet = out.addPage([pw, ph]);
        ([[l, 0], [r, half]] as const).forEach(([idx, x]) => {
          if (idx < pages.length) drawPageInBox(sheet, emb[idx], visualSize(pages[idx]).r, { x: x + m, y: m, w: half - 2 * m, h: ph - 2 * m }, degrees);
        });
      }
      const blanks = Math.ceil(pages.length / 4) * 4 - pages.length;
      return {
        outputs: [{ name: `${baseName(pdf.file.name)}-tap-sach.pdf`, blob: pdfBlob(await savePdf(out)) }],
        note: `${out.getPageCount() / 2} tờ giấy ${paper}, in 2 mặt lật theo cạnh ngắn, rồi gấp đôi và dập ghim giữa.${blanks ? ` Đã thêm ${blanks} trang trắng ở cuối cho đủ bội số của 4.` : ""}`,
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
          <p className="text-sm text-muted-foreground">Sắp xếp lại trang để in 2 mặt, gấp đôi xấp giấy là thành cuốn sách nhỏ đúng thứ tự (catalogue, menu, tài liệu hội thảo).</p>
          <div className="grid grid-cols-2 gap-3">
            <Opt label="Khổ giấy in" htmlFor="bk-paper">
              <SelectInput id="bk-paper" value={paper} onChange={setPaper} options={["A4", "A3", "Letter"].map((k) => ({ value: k, label: `${k} ngang` }))} />
            </Opt>
            <Opt label="Lề" htmlFor="bk-m">
              <NumberInput id="bk-m" value={margin} onChange={setMargin} min={0} max={30} suffix="mm" />
            </Opt>
          </div>
          <Check checked={rtl} onChange={setRtl} label="Đóng gáy bên phải" hint="Cho sách đọc từ phải sang trái." />
          <RunBar state={state} onRun={go} label="Tạo tập sách" disabled={!pdf.file} />
        </>
      }
    />
  );
}
