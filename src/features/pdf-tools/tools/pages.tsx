"use client";

import * as React from "react";

import { Button } from "@/components/ui/button";
import { baseName, pdfBlob } from "../lib/files";
import { loadPdf, pdfLib, savePdf } from "../lib/pdf";
import { Results, RunBar, ToolLayout, useRunner } from "../ui/kit";
import { initialPages, PageGrid, type PageItem } from "../ui/page-grid";
import { SinglePdfPicker, useSinglePdf } from "./single-pdf";
import type { ToolProps } from "./types";

type Mode = "organize" | "delete" | "extract" | "rotate";

const copy: Record<Mode, { hint: string; run: string; suffix: string }> = {
  organize: { hint: "Kéo thả để đổi thứ tự, xoay hoặc xoá từng trang.", run: "Lưu PDF", suffix: "da-sap-xep" },
  delete: { hint: "Bấm vào các trang muốn xoá.", run: "Xoá trang đã chọn", suffix: "da-xoa-trang" },
  extract: { hint: "Bấm chọn các trang muốn lấy ra thành file mới.", run: "Xuất trang đã chọn", suffix: "trang-da-chon" },
  rotate: { hint: "Xoay từng trang bằng nút dưới ảnh, hoặc xoay tất cả cùng lúc.", run: "Lưu PDF đã xoay", suffix: "da-xoay" },
};

export default function PagesTool({ preset }: ToolProps) {
  const mode = (preset.mode as Mode) ?? "organize";
  const { state, run, reset } = useRunner();
  const pdf = useSinglePdf(reset);
  const [pages, setPages] = React.useState<PageItem[]>([]);
  const [forDoc, setForDoc] = React.useState(pdf.doc);
  if (forDoc !== pdf.doc) {
    setForDoc(pdf.doc);
    setPages(pdf.doc ? initialPages(pdf.doc.numPages) : []);
  }

  const selected = pages.filter((p) => p.selected).length;
  const rotateAll = (deg: number) => setPages((ps) => ps.map((p) => ({ ...p, rotation: (p.rotation + deg + 360) % 360 })));
  const selectAll = (v: boolean) => setPages((ps) => ps.map((p) => ({ ...p, selected: v })));

  const save = () =>
    run(async () => {
      if (!pdf.file) return [];
      const { PDFDocument, degrees } = await pdfLib();
      const src = await loadPdf(pdf.file);
      let list = pages;
      if (mode === "delete") list = pages.filter((p) => !p.selected);
      if (mode === "extract") list = pages.filter((p) => p.selected);
      if (list.length === 0) throw new Error(mode === "delete" ? "Không thể xoá tất cả các trang." : "Hãy chọn ít nhất một trang.");
      const out = await PDFDocument.create();
      const copied = await out.copyPages(src, list.map((p) => p.src));
      copied.forEach((page, i) => {
        const extra = list[i].rotation;
        if (extra) page.setRotation(degrees((page.getRotation().angle + extra) % 360));
        out.addPage(page);
      });
      return [{ name: `${baseName(pdf.file.name)}-${copy[mode].suffix}.pdf`, blob: pdfBlob(await savePdf(out)) }];
    });

  return (
    <ToolLayout
      main={
        <div className="flex flex-col gap-5">
          <SinglePdfPicker {...pdf} />
          {pdf.loading && <p className="text-sm text-muted-foreground">Đang mở file…</p>}
          {pdf.doc && pages.length > 0 && (
            <PageGrid
              doc={pdf.doc}
              pages={pages}
              onChange={setPages}
              selectable={mode === "delete" || mode === "extract"}
              rotatable={mode === "rotate" || mode === "organize"}
              deletable={mode === "organize"}
              reorderable={mode === "organize"}
            />
          )}
          <Results state={state} onReset={reset} />
        </div>
      }
      side={
        <>
          <p className="text-sm text-muted-foreground">{copy[mode].hint}</p>
          {mode === "rotate" && pdf.doc && (
            <div className="flex gap-2">
              <Button variant="secondary" size="sm" onClick={() => rotateAll(-90)}>Xoay tất cả trái</Button>
              <Button variant="secondary" size="sm" onClick={() => rotateAll(90)}>Xoay tất cả phải</Button>
            </div>
          )}
          {(mode === "delete" || mode === "extract") && pdf.doc && (
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">
                Đã chọn <strong className="text-heading">{selected}</strong>/{pages.length} trang
              </span>
              <button type="button" className="font-medium text-primary hover:underline" onClick={() => selectAll(selected < pages.length)}>
                {selected < pages.length ? "Chọn tất cả" : "Bỏ chọn"}
              </button>
            </div>
          )}
          {mode === "organize" && pdf.doc && (
            <Button variant="secondary" size="sm" onClick={() => pdf.doc && setPages(initialPages(pdf.doc.numPages))}>
              Khôi phục thứ tự ban đầu
            </Button>
          )}
          <RunBar state={state} onRun={save} label={copy[mode].run} disabled={!pdf.doc || ((mode === "delete" || mode === "extract") && selected === 0)} />
        </>
      }
    />
  );
}
