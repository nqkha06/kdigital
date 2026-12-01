"use client";

import * as React from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";

import { cn } from "@/lib/utils";
import { readBytes } from "../lib/files";
import { openPdfjs, renderPage } from "../lib/pdfjs";
import { pageTexts } from "../lib/text";
import { Dropzone, FileList, Opt, RunBar, Segmented, ToolLayout, useRunner } from "../ui/kit";

type Line = { kind: "same" | "add" | "del"; text: string };

/** So sánh theo dòng (LCS). Giới hạn kích thước để không treo trình duyệt. */
function diffLines(a: string[], b: string[]): Line[] {
  const n = a.length, m = b.length;
  if (n * m > 4_000_000) return [...a.map((t) => ({ kind: "del" as const, text: t })), ...b.map((t) => ({ kind: "add" as const, text: t }))];
  const dp = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const out: Line[] = [];
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) { out.push({ kind: "same", text: a[i] }); i++; j++; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) out.push({ kind: "del", text: a[i++] });
    else out.push({ kind: "add", text: b[j++] });
  }
  while (i < n) out.push({ kind: "del", text: a[i++] });
  while (j < m) out.push({ kind: "add", text: b[j++] });
  return out;
}

const lines = (s: string) => s.split("\n").map((l) => l.replace(/\s+/g, " ").trim()).filter(Boolean);

export default function CompareTool() {
  const { state, run } = useRunner();
  const [a, setA] = React.useState<File | null>(null);
  const [b, setB] = React.useState<File | null>(null);
  const [mode, setMode] = React.useState<"text" | "visual">("text");
  const [textResult, setTextResult] = React.useState<{ page: number; lines: Line[] }[] | null>(null);
  const [docs, setDocs] = React.useState<{ a: PDFDocumentProxy; b: PDFDocumentProxy } | null>(null);

  const go = () =>
    run(async (progress) => {
      if (!a || !b) return [];
      progress("Đang mở hai file…");
      const [da, db] = await Promise.all([openPdfjs(await readBytes(a)), openPdfjs(await readBytes(b))]);
      if (mode === "visual") {
        setDocs({ a: da, b: db });
        setTextResult(null);
        return [];
      }
      const [ta, tb] = [await pageTexts(da, (i) => progress(`Đang đọc bản cũ, trang ${i}…`)), await pageTexts(db, (i) => progress(`Đang đọc bản mới, trang ${i}…`))];
      const pages = Math.max(ta.length, tb.length);
      const res: { page: number; lines: Line[] }[] = [];
      for (let p = 0; p < pages; p++) {
        const d = diffLines(lines(ta[p] ?? ""), lines(tb[p] ?? ""));
        if (d.some((l) => l.kind !== "same")) res.push({ page: p + 1, lines: d });
      }
      setTextResult(res);
      setDocs(null);
      return [];
    });

  return (
    <ToolLayout
      main={
        <div className="flex flex-col gap-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <h2 className="mb-2 text-sm font-medium text-heading">Bản cũ</h2>
              {a ? <FileList files={[a]} onChange={() => setA(null)} /> : <Dropzone accept=".pdf" compact onFiles={(f) => setA(f[0])} label="Chọn bản cũ" />}
            </div>
            <div>
              <h2 className="mb-2 text-sm font-medium text-heading">Bản mới</h2>
              {b ? <FileList files={[b]} onChange={() => setB(null)} /> : <Dropzone accept=".pdf" compact onFiles={(f) => setB(f[0])} label="Chọn bản mới" />}
            </div>
          </div>

          {textResult && (
            <section aria-live="polite" className="flex flex-col gap-4">
              <h2 className="text-lg font-semibold">{textResult.length ? `Khác biệt ở ${textResult.length} trang` : "Nội dung chữ giống hệt nhau"}</h2>
              {textResult.map((r) => (
                <div key={r.page} className="overflow-hidden rounded-xl border border-border bg-surface">
                  <p className="border-b border-border px-4 py-2 text-sm font-medium text-heading">Trang {r.page}</p>
                  <ul className="max-h-[28rem] overflow-y-auto font-mono text-[13px] leading-relaxed">
                    {r.lines.map((l, i) => (
                      <li key={i} className={cn("whitespace-pre-wrap px-4 py-0.5", l.kind === "add" && "bg-success/10 text-success", l.kind === "del" && "bg-danger/10 text-danger line-through decoration-danger/40", l.kind === "same" && "text-muted-foreground")}>
                        <span aria-hidden className="mr-2 inline-block w-3 select-none">{l.kind === "add" ? "+" : l.kind === "del" ? "−" : " "}</span>
                        <span className="sr-only">{l.kind === "add" ? "Thêm: " : l.kind === "del" ? "Bỏ: " : ""}</span>
                        {l.text}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </section>
          )}

          {docs && (
            <section aria-live="polite" className="flex flex-col gap-6">
              <p className="text-sm text-muted-foreground">Vùng tô đỏ là nơi hai bản khác nhau về hình ảnh. Trang được so theo thứ tự.</p>
              {Array.from({ length: Math.max(docs.a.numPages, docs.b.numPages) }, (_, i) => (
                <VisualDiff key={i} a={docs.a} b={docs.b} page={i + 1} />
              ))}
            </section>
          )}
        </div>
      }
      side={
        <>
          <Opt label="Cách so sánh">
            <Segmented label="Cách so sánh" value={mode} onChange={setMode} options={[{ value: "text", label: "Nội dung chữ" }, { value: "visual", label: "Hình ảnh trang" }]} />
          </Opt>
          <p className="text-sm text-muted-foreground">
            {mode === "text" ? "Liệt kê dòng bị thêm (xanh) và bỏ (đỏ) trên từng trang. Phù hợp so hai phiên bản hợp đồng, báo giá." : "Chồng hai trang lên nhau và tô đỏ chỗ khác. Phù hợp so bản thiết kế, bản vẽ, file scan."}
          </p>
          <RunBar state={state} onRun={go} label="So sánh" disabled={!a || !b} />
        </>
      }
    />
  );
}

function VisualDiff({ a, b, page }: { a: PDFDocumentProxy; b: PDFDocumentProxy; page: number }) {
  const [src, setSrc] = React.useState<{ url: string; changed: number } | "missing" | null>(null);
  React.useEffect(() => {
    let alive = true;
    (async () => {
      if (page > a.numPages || page > b.numPages) return setSrc("missing");
      const W = 900;
      const [ca, cb] = await Promise.all([renderPage(a, page, { width: W }), renderPage(b, page, { width: W })]);
      const h = Math.max(ca.height, cb.height);
      const out = document.createElement("canvas");
      out.width = W;
      out.height = h;
      const ctx = out.getContext("2d")!;
      const da = ca.getContext("2d")!.getImageData(0, 0, W, h).data;
      const dbd = cb.getContext("2d")!.getImageData(0, 0, W, h).data;
      // Nền: bản mới nhạt màu; điểm khác nhau tô đỏ.
      ctx.globalAlpha = 0.35;
      ctx.drawImage(cb, 0, 0);
      ctx.globalAlpha = 1;
      const img = ctx.getImageData(0, 0, W, h);
      let changed = 0;
      for (let i = 0; i < img.data.length; i += 4) {
        const d = Math.abs(da[i] - dbd[i]) + Math.abs(da[i + 1] - dbd[i + 1]) + Math.abs(da[i + 2] - dbd[i + 2]);
        if (d > 60) {
          img.data[i] = 220; img.data[i + 1] = 38; img.data[i + 2] = 38; img.data[i + 3] = 255;
          changed++;
        }
      }
      ctx.putImageData(img, 0, 0);
      if (alive) setSrc({ url: out.toDataURL("image/png"), changed: changed / (W * h) });
    })();
    return () => {
      alive = false;
    };
  }, [a, b, page]);
  return (
    <div className="rounded-xl border border-border bg-surface p-3">
      <p className="mb-2 flex justify-between text-sm">
        <span className="font-medium text-heading">Trang {page}</span>
        <span className="text-muted-foreground">
          {src === "missing" ? "Chỉ có ở một bản" : src ? (src.changed === 0 ? "Giống nhau" : `Khác ${Math.max(0.1, src.changed * 100).toFixed(1)}% diện tích`) : "Đang so sánh…"}
        </span>
      </p>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {src && src !== "missing" && <img src={src.url} alt={`So sánh trang ${page}`} className="w-full border border-border bg-white" />}
    </div>
  );
}
