"use client";

import * as React from "react";

import { baseName, pdfBlob } from "../lib/files";
import { loadPdf, pdfLib, savePdf } from "../lib/pdf";
import { Opt, Results, RunBar, TextInput, ToolLayout, useRunner } from "../ui/kit";
import { SinglePdfPicker, useSinglePdf } from "./single-pdf";
import type { ToolProps } from "./types";

type Meta = { title: string; author: string; subject: string; keywords: string; creator: string; producer: string };
const empty: Meta = { title: "", author: "", subject: "", keywords: "", creator: "", producer: "" };
const labels: Record<keyof Meta, string> = { title: "Tiêu đề", author: "Tác giả", subject: "Chủ đề", keywords: "Từ khoá", creator: "Ứng dụng tạo", producer: "Phần mềm xuất PDF" };

export default function MetadataTool({ preset }: ToolProps) {
  const remove = preset.mode === "remove";
  const { state, run, reset } = useRunner();
  const pdf = useSinglePdf(reset);
  const [meta, setMeta] = React.useState<Meta>(empty);
  const [loaded, setLoaded] = React.useState<{ file: File; meta: Meta } | null>(null);
  const original = loaded?.file === pdf.file ? loaded.meta : null;

  React.useEffect(() => {
    const file = pdf.file;
    if (!file) return;
    loadPdf(file)
      .then((d) => {
        const m: Meta = {
          title: d.getTitle() ?? "",
          author: d.getAuthor() ?? "",
          subject: d.getSubject() ?? "",
          keywords: d.getKeywords() ?? "",
          creator: d.getCreator() ?? "",
          producer: d.getProducer() ?? "",
        };
        setMeta(m);
        setLoaded({ file, meta: m });
      })
      .catch(() => setLoaded(null));
  }, [pdf.file]);

  const apply = () =>
    run(async () => {
      if (!pdf.file) return [];
      const doc = await loadPdf(pdf.file);
      const { PDFName, PDFDict } = await pdfLib();
      if (remove) {
        const infoRef = doc.context.trailerInfo.Info;
        const info = infoRef ? doc.context.lookup(infoRef) : undefined;
        if (info instanceof PDFDict) for (const key of info.keys()) info.delete(key);
        doc.catalog.delete(PDFName.of("Metadata"));
        return [{ name: `${baseName(pdf.file.name)}-khong-metadata.pdf`, blob: pdfBlob(await savePdf(doc, { producer: false })) }];
      }
      doc.setTitle(meta.title, { showInWindowTitleBar: !!meta.title });
      doc.setAuthor(meta.author);
      doc.setSubject(meta.subject);
      doc.setKeywords(meta.keywords.split(",").map((k) => k.trim()).filter(Boolean));
      doc.setCreator(meta.creator);
      doc.setProducer(meta.producer);
      doc.setModificationDate(new Date());
      return [{ name: `${baseName(pdf.file.name)}.pdf`, blob: pdfBlob(await savePdf(doc, { producer: false })) }];
    });

  return (
    <ToolLayout
      main={
        <div className="flex flex-col gap-4">
          <SinglePdfPicker {...pdf} />
          {remove && original && (
            <dl className="divide-y divide-border rounded-xl border border-border bg-surface text-sm">
              {(Object.keys(labels) as (keyof Meta)[]).map((k) => (
                <div key={k} className="grid grid-cols-[10rem_1fr] gap-4 px-4 py-2.5">
                  <dt className="text-muted-foreground">{labels[k]}</dt>
                  <dd className="break-words text-heading">{original[k] || <span className="text-muted-foreground">(trống)</span>}</dd>
                </div>
              ))}
            </dl>
          )}
          <Results state={state} onReset={reset} />
        </div>
      }
      side={
        remove ? (
          <>
            <p className="text-sm text-muted-foreground">Xoá toàn bộ thông tin tài liệu (tiêu đề, tác giả, phần mềm tạo, ngày tạo) và khối metadata XMP. Nội dung trang giữ nguyên.</p>
            <RunBar state={state} onRun={apply} label="Xoá metadata" disabled={!pdf.file} />
          </>
        ) : (
          <>
            {(Object.keys(labels) as (keyof Meta)[]).map((k) => (
              <Opt key={k} label={labels[k]} htmlFor={`md-${k}`} hint={k === "keywords" ? "Phân cách bằng dấu phẩy." : undefined}>
                <TextInput id={`md-${k}`} value={meta[k]} onChange={(v) => setMeta((m) => ({ ...m, [k]: v }))} />
              </Opt>
            ))}
            <RunBar state={state} onRun={apply} label="Lưu thông tin" disabled={!pdf.file} />
          </>
        )
      }
    />
  );
}
