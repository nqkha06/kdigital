"use client";

import * as React from "react";

import { readBytes } from "../lib/files";
import { openPdfjs } from "../lib/pdfjs";
import { foldVi, pageTexts } from "../lib/text";
import { Check, Dropzone, FileList, Opt, RunBar, TextInput, ToolLayout, useRunner } from "../ui/kit";

type Hit = { page: number; before: string; match: string; after: string };
type FileResult = { name: string; hits: Hit[]; error?: string };

export default function SearchTool() {
  const { state, run } = useRunner();
  const [files, setFiles] = React.useState<File[]>([]);
  const [query, setQuery] = React.useState("");
  const [ignoreAccents, setIgnoreAccents] = React.useState(true);
  const [caseSensitive, setCaseSensitive] = React.useState(false);
  const [results, setResults] = React.useState<FileResult[] | null>(null);
  const cache = React.useRef(new Map<File, string[]>());

  const go = () =>
    run(async (progress) => {
      const q = query.trim();
      if (!q) throw new Error("Hãy nhập nội dung cần tìm.");
      const norm = (s: string) => {
        let t = ignoreAccents ? foldVi(s) : s;
        if (!caseSensitive) t = t.toLowerCase();
        return t;
      };
      const nq = norm(q);
      const out: FileResult[] = [];
      for (let f = 0; f < files.length; f++) {
        const file = files[f];
        try {
          let texts = cache.current.get(file);
          if (!texts) {
            const doc = await openPdfjs(await readBytes(file));
            texts = await pageTexts(doc, (i) => progress(`Đang đọc ${file.name}, trang ${i}/${doc.numPages}…`));
            doc.loadingTask.destroy();
            cache.current.set(file, texts);
          }
          const hits: Hit[] = [];
          texts.forEach((raw, i) => {
            const text = raw.replace(/\s+/g, " ");
            const hay = norm(text);
            let at = hay.indexOf(nq);
            while (at !== -1 && hits.length < 500) {
              hits.push({ page: i + 1, before: text.slice(Math.max(0, at - 60), at), match: text.slice(at, at + q.length), after: text.slice(at + q.length, at + q.length + 60) });
              at = hay.indexOf(nq, at + nq.length);
            }
          });
          out.push({ name: file.name, hits });
        } catch (e) {
          out.push({ name: file.name, hits: [], error: (e as Error).message });
        }
      }
      setResults(out);
      return [];
    });

  const total = results?.reduce((n, r) => n + r.hits.length, 0) ?? 0;

  return (
    <ToolLayout
      main={
        <div className="flex flex-col gap-4">
          <Dropzone accept=".pdf" multiple compact={files.length > 0} onFiles={(f) => { setFiles((x) => [...x, ...f]); setResults(null); }} label={files.length ? "Thêm file PDF" : "Chọn một hoặc nhiều file PDF"} />
          {files.length > 0 && <FileList files={files} onChange={(f) => { setFiles(f); setResults(null); }} />}
          {results && (
            <section aria-live="polite" className="flex flex-col gap-5">
              <h2 className="text-lg font-semibold">
                {total ? `${total} kết quả cho "${query.trim()}"` : `Không tìm thấy "${query.trim()}"`}
              </h2>
              {results.map((r) => (
                <div key={r.name} className="rounded-xl border border-border bg-surface">
                  <p className="flex items-center justify-between border-b border-border px-4 py-2.5 text-sm">
                    <span className="truncate font-medium text-heading">{r.name}</span>
                    <span className="shrink-0 text-muted-foreground">{r.error ? "Lỗi" : `${r.hits.length} kết quả`}</span>
                  </p>
                  {r.error && <p className="px-4 py-3 text-sm text-danger">{r.error}</p>}
                  {r.hits.length > 0 && (
                    <ul className="max-h-96 divide-y divide-border overflow-y-auto">
                      {r.hits.map((h, i) => (
                        <li key={i} className="flex gap-3 px-4 py-2.5 text-sm">
                          <span className="w-16 shrink-0 tabular-nums text-muted-foreground">Trang {h.page}</span>
                          <span className="min-w-0 text-foreground">
                            …{h.before}
                            <mark className="rounded bg-[#ffe14d] px-0.5 text-heading">{h.match}</mark>
                            {h.after}…
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                  {!r.error && r.hits.length === 0 && <p className="px-4 py-3 text-sm text-muted-foreground">Không có kết quả. Nếu là bản scan, hãy chạy OCR trước.</p>}
                </div>
              ))}
            </section>
          )}
        </div>
      }
      side={
        <>
          <Opt label="Tìm" htmlFor="sr-q">
            <TextInput id="sr-q" value={query} onChange={setQuery} placeholder="Từ khoá, số hợp đồng, tên…" />
          </Opt>
          <Check checked={ignoreAccents} onChange={setIgnoreAccents} label="Không phân biệt dấu" hint={'"hop dong" khớp cả "hợp đồng".'} />
          <Check checked={caseSensitive} onChange={setCaseSensitive} label="Phân biệt chữ hoa, chữ thường" />
          <RunBar state={state} onRun={go} label="Tìm kiếm" disabled={files.length === 0 || !query.trim()} />
        </>
      }
    />
  );
}
