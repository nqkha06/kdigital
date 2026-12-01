"use client";

import * as React from "react";

import { OFFICE_ACCEPT } from "../catalog";
import { baseName, extOf, pdfBlob, type OutputFile } from "../lib/files";
import { canvasBytes, hasAlpha, imageToCanvas } from "../lib/images";
import { loadPdf, pdfLib, savePdf } from "../lib/pdf";
import { runServerTool } from "../lib/server";
import { Check, Dropzone, FileList, Results, RunBar, ToolLayout, useRunner } from "../ui/kit";
import type { ToolProps } from "./types";

const IMAGE_EXT = ["jpg", "jpeg", "png", "webp", "gif", "bmp", "svg", "avif"];

/** Ảnh → một trang A4 (xử lý ngay trên trình duyệt). */
async function imageToPdf(file: File): Promise<OutputFile> {
  const { PDFDocument } = await pdfLib();
  const doc = await PDFDocument.create();
  const c = await imageToCanvas(file, { maxSide: 3000 });
  const img = hasAlpha(c) ? await doc.embedPng(await canvasBytes(c, "image/png")) : await doc.embedJpg(await canvasBytes(c, "image/jpeg", 0.9));
  const land = c.width > c.height;
  const [pw, ph] = land ? [841.89, 595.28] : [595.28, 841.89];
  const page = doc.addPage([pw, ph]);
  const m = 28;
  const r = Math.min((pw - 2 * m) / c.width, (ph - 2 * m) / c.height);
  page.drawImage(img, { x: (pw - c.width * r) / 2, y: (ph - c.height * r) / 2, width: c.width * r, height: c.height * r });
  return { name: `${baseName(file.name)}.pdf`, blob: pdfBlob(await savePdf(doc)) };
}

export default function ToPdfTool({ preset }: ToolProps) {
  const accept = (preset.accept as string) ?? `${OFFICE_ACCEPT},.ps,.eps,.jpg,.jpeg,.png,.webp,.gif,.bmp,.svg`;
  const [files, setFiles] = React.useState<File[]>([]);
  const [merge, setMerge] = React.useState(false);
  const { state, run, reset } = useRunner();

  const convert = () =>
    run(async (progress) => {
      const outputs: OutputFile[] = [];
      for (let i = 0; i < files.length; i++) {
        const f = files[i];
        progress(`Đang chuyển ${i + 1}/${files.length}: ${f.name}`);
        try {
          outputs.push(IMAGE_EXT.includes(extOf(f.name)) ? await imageToPdf(f) : await runServerTool("to-pdf", [f]));
        } catch (e) {
          throw new Error(`${f.name}: ${(e as Error).message}`);
        }
      }
      if (merge && outputs.length > 1) {
        progress("Đang ghép các file…");
        const { PDFDocument } = await pdfLib();
        const out = await PDFDocument.create();
        for (const o of outputs) {
          const src = await loadPdf(o.blob);
          (await out.copyPages(src, src.getPageIndices())).forEach((p) => out.addPage(p));
        }
        return [{ name: `${baseName(files[0].name)}-va-${files.length - 1}-file-khac.pdf`, blob: pdfBlob(await savePdf(out)) }];
      }
      return outputs;
    });

  return (
    <ToolLayout
      main={
        <div className="flex flex-col gap-4">
          <Dropzone accept={accept} multiple maxMb={50} compact={files.length > 0} onFiles={(f) => setFiles((x) => [...x, ...f])} label={files.length ? "Thêm file" : undefined} />
          {files.length > 0 && <FileList files={files} onChange={setFiles} reorderable={merge} />}
          <Results state={state} onReset={reset} />
        </div>
      }
      side={
        <>
          <p className="text-sm text-muted-foreground">Tài liệu Office, OpenDocument, RTF, văn bản và PostScript được chuyển trên máy chủ bằng LibreOffice và Ghostscript. Hình ảnh được chuyển ngay trên trình duyệt.</p>
          {files.length > 1 && <Check checked={merge} onChange={setMerge} label="Ghép tất cả thành một file PDF" />}
          <RunBar state={state} onRun={convert} label="Chuyển sang PDF" disabled={files.length === 0} />
          <p className="text-xs leading-relaxed text-muted-foreground">File gửi lên máy chủ được xoá ngay sau khi chuyển. Tài liệu dùng font đặc biệt có thể hiển thị khác bản gốc nếu máy chủ không có font đó.</p>
        </>
      }
    />
  );
}
