"use client";

import * as React from "react";
import { Check as CheckIcon, Copy, Download } from "lucide-react";

import { Button } from "@/components/ui/button";
import { baseName, downloadBlob } from "../lib/files";
import { Check, Results, RunBar, ToolLayout, useRunner } from "../ui/kit";
import { SinglePdfPicker, useSinglePdf } from "./single-pdf";

export default function PdfToTextTool() {
  const { state, run, reset } = useRunner();
  const [text, setText] = React.useState("");
  const pdf = useSinglePdf(() => {
    reset();
    setText("");
  });
  const [pageBreaks, setPageBreaks] = React.useState(true);
  const [copied, setCopied] = React.useState(false);

  const extract = () =>
    run(async (progress) => {
      const doc = pdf.doc;
      if (!doc || !pdf.file) return [];
      const parts: string[] = [];
      for (let i = 1; i <= doc.numPages; i++) {
        progress(`Đang đọc trang ${i}/${doc.numPages}…`);
        const page = await doc.getPage(i);
        const content = await page.getTextContent();
        let line = "";
        const lines: string[] = [];
        for (const item of content.items) {
          if (!("str" in item)) continue;
          line += item.str;
          if (item.hasEOL) {
            lines.push(line);
            line = "";
          }
        }
        if (line) lines.push(line);
        parts.push((pageBreaks ? `--- Trang ${i} ---\n` : "") + lines.join("\n").trim());
        page.cleanup();
      }
      const all = parts.join("\n\n").trim();
      setText(all);
      const blob = new Blob([all], { type: "text/plain;charset=utf-8" });
      return {
        outputs: [{ name: `${baseName(pdf.file.name)}.txt`, blob }],
        note: all.replace(/--- Trang \d+ ---/g, "").trim() ? undefined : "Không tìm thấy chữ. File có thể là bản scan dạng ảnh; cần OCR để nhận dạng chữ.",
      };
    });

  return (
    <ToolLayout
      main={
        <div className="flex flex-col gap-4">
          <SinglePdfPicker {...pdf} />
          {text && (
            <div className="rounded-xl border border-border bg-surface">
              <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-2">
                <span className="text-sm text-muted-foreground">{text.length.toLocaleString("vi-VN")} ký tự</span>
                <span className="flex gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={async () => {
                      await navigator.clipboard.writeText(text);
                      setCopied(true);
                      setTimeout(() => setCopied(false), 1500);
                    }}
                  >
                    {copied ? <CheckIcon aria-hidden /> : <Copy aria-hidden />}
                    {copied ? "Đã sao chép" : "Sao chép"}
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => downloadBlob(new Blob([text], { type: "text/plain;charset=utf-8" }), `${baseName(pdf.file?.name ?? "van-ban")}.txt`)}>
                    <Download aria-hidden />
                    .txt
                  </Button>
                </span>
              </div>
              <textarea readOnly value={text} className="h-[28rem] w-full resize-y bg-transparent p-4 font-mono text-[13px] leading-relaxed text-heading outline-none" aria-label="Văn bản trích xuất" />
            </div>
          )}
          {!text && <Results state={state} onReset={reset} />}
          {text && state.status === "done" && state.note && <p className="text-sm text-muted-foreground">{state.note}</p>}
        </div>
      }
      side={
        <>
          <p className="text-sm text-muted-foreground">Lấy lớp chữ có sẵn trong PDF. Bản scan dạng ảnh không có lớp chữ.</p>
          <Check checked={pageBreaks} onChange={setPageBreaks} label="Ghi dấu ngắt trang" />
          <RunBar state={state} onRun={extract} label="Trích xuất văn bản" disabled={!pdf.doc} />
        </>
      }
    />
  );
}
