"use client";

import * as React from "react";

import { formatBytes } from "../lib/files";
import { loadPdf, PAPER } from "../lib/pdf";
import { visualSize } from "../lib/place";
import { SinglePdfPicker, useSinglePdf } from "./single-pdf";

type Row = [string, React.ReactNode];

function paperName(w: number, h: number) {
  const [a, b] = [Math.min(w, h), Math.max(w, h)];
  for (const [name, [pw, ph]] of Object.entries(PAPER)) if (Math.abs(a - pw) < 3 && Math.abs(b - ph) < 3) return `${name} ${w > h ? "ngang" : "dọc"}`;
  return null;
}
const mm = (pt: number) => Math.round((pt * 25.4) / 72);
const fmtDate = (d?: Date) => (d ? d.toLocaleString("vi-VN") : "—");

export default function InfoTool() {
  const pdf = useSinglePdf();
  const [result, setResult] = React.useState<{ file: File; rows?: { general: Row[]; sizes: [string, number][] }; error?: string } | null>(null);
  const rows = result?.file === pdf.file ? result.rows : null;
  const error = result?.file === pdf.file ? result.error : null;

  React.useEffect(() => {
    if (!pdf.file || !pdf.doc) return;
    const file = pdf.file;
    const pj = pdf.doc;
    (async () => {
      const doc = await loadPdf(file);
      const meta = await pj.getMetadata().catch(() => null);
      const info = (meta?.info ?? {}) as Record<string, unknown>;
      const sizes = new Map<string, number>();
      for (const p of doc.getPages()) {
        const { w, h } = visualSize(p);
        const key = `${mm(w)} × ${mm(h)} mm${paperName(w, h) ? ` (${paperName(w, h)})` : ""}`;
        sizes.set(key, (sizes.get(key) ?? 0) + 1);
      }
      const form = (() => {
        try {
          return doc.getForm().getFields().length;
        } catch {
          return 0;
        }
      })();
      const general: Row[] = [
        ["Tên file", file.name],
        ["Dung lượng", formatBytes(file.size)],
        ["Số trang", doc.getPageCount()],
        ["Phiên bản PDF", String(info.PDFFormatVersion ?? "—")],
        ["Tối ưu cho web", info.IsLinearized ? "Có" : "Không"],
        ["Ô biểu mẫu", form ? `${form} ô` : "Không có"],
        ["Tiêu đề", doc.getTitle() || "—"],
        ["Tác giả", doc.getAuthor() || "—"],
        ["Chủ đề", doc.getSubject() || "—"],
        ["Từ khoá", doc.getKeywords() || "—"],
        ["Ứng dụng tạo", doc.getCreator() || "—"],
        ["Phần mềm xuất PDF", doc.getProducer() || "—"],
        ["Ngày tạo", fmtDate(doc.getCreationDate())],
        ["Ngày sửa", fmtDate(doc.getModificationDate())],
      ];
      setResult({ file, rows: { general, sizes: [...sizes.entries()] } });
    })().catch((e: Error) => setResult({ file, error: e.message }));
  }, [pdf.file, pdf.doc]);

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <SinglePdfPicker {...pdf} />
      {error && <p role="alert" className="text-sm text-danger">{error}</p>}
      {rows && (
        <>
          <dl className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface text-[0.9375rem]">
            {rows.general.map(([k, v]) => (
              <div key={k} className="grid gap-1 px-5 py-3 sm:grid-cols-[12rem_1fr] sm:gap-4">
                <dt className="text-muted-foreground">{k}</dt>
                <dd className="break-words font-medium text-heading">{v}</dd>
              </div>
            ))}
          </dl>
          <section>
            <h2 className="text-lg font-semibold">Kích thước trang</h2>
            <ul className="mt-3 divide-y divide-border rounded-xl border border-border bg-surface text-[0.9375rem]">
              {rows.sizes.map(([k, n]) => (
                <li key={k} className="flex justify-between px-5 py-3">
                  <span className="text-heading">{k}</span>
                  <span className="text-muted-foreground">{n} trang</span>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </div>
  );
}
