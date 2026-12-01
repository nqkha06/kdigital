"use client";

import * as React from "react";

import { baseName, pdfBlob } from "../lib/files";
import { loadPdf, pdfLib, savePdf } from "../lib/pdf";
import { Check, Dropzone, FileList, Opt, Results, RunBar, TextInput, ToolLayout, useRunner } from "../ui/kit";

export default function MergeTool() {
  const [files, setFiles] = React.useState<File[]>([]);
  const [name, setName] = React.useState("");
  const [bookmarks, setBookmarks] = React.useState(false);
  const { state, run, reset } = useRunner();

  const merge = () =>
    run(async (progress) => {
      const { PDFDocument } = await pdfLib();
      const out = await PDFDocument.create();
      for (let i = 0; i < files.length; i++) {
        progress(`Đang ghép file ${i + 1}/${files.length}…`);
        const src = await loadPdf(files[i]).catch((e: Error) => {
          throw new Error(`${files[i].name}: ${e.message}`);
        });
        const pages = await out.copyPages(src, src.getPageIndices());
        pages.forEach((p) => out.addPage(p));
      }
      if (bookmarks) out.setTitle(files.map((f) => baseName(f.name)).join(" + "));
      const bytes = await savePdf(out);
      return [{ name: `${(name.trim() || baseName(files[0].name) + "-da-ghep").replace(/\.pdf$/i, "")}.pdf`, blob: pdfBlob(bytes) }];
    });

  return (
    <ToolLayout
      main={
        <div className="flex flex-col gap-4">
          <Dropzone accept=".pdf" multiple compact={files.length > 0} onFiles={(f) => setFiles((x) => [...x, ...f])} label={files.length ? "Thêm file PDF" : undefined} />
          {files.length > 0 && <FileList files={files} onChange={setFiles} reorderable />}
          <Results state={state} onReset={reset} />
        </div>
      }
      side={
        <>
          <p className="text-sm text-muted-foreground">Kéo thả hoặc dùng mũi tên để đổi thứ tự. File được ghép từ trên xuống.</p>
          <Opt label="Tên file kết quả" htmlFor="merge-name">
            <TextInput id="merge-name" value={name} onChange={setName} placeholder={files[0] ? `${baseName(files[0].name)}-da-ghep` : "tai-lieu-da-ghep"} />
          </Opt>
          <Check checked={bookmarks} onChange={setBookmarks} label="Đặt tiêu đề tài liệu theo tên các file" />
          <RunBar state={state} onRun={merge} label={`Ghép ${files.length || ""} file PDF`} disabled={files.length < 2} />
          {files.length === 1 && <p className="text-xs text-muted-foreground">Cần ít nhất 2 file để ghép.</p>}
        </>
      }
    />
  );
}
