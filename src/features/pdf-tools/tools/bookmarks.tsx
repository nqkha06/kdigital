"use client";

import * as React from "react";
import { ArrowDown, ArrowUp, Plus, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { baseName, pdfBlob } from "../lib/files";
import { loadPdf, pdfLib, savePdf } from "../lib/pdf";
import { IconButton, NumberInput, Results, RunBar, TextInput, ToolLayout, useRunner } from "../ui/kit";
import { SinglePdfPicker, useSinglePdf } from "./single-pdf";

type Mark = { id: number; title: string; page: number; child: boolean };
let seq = 0;

export default function BookmarksTool() {
  const { state, run, reset } = useRunner();
  const pdf = useSinglePdf(reset);
  const [marks, setMarks] = React.useState<Mark[]>([{ id: ++seq, title: "Trang bìa", page: 1, child: false }]);
  const total = pdf.doc?.numPages ?? 1;
  const set = (id: number, patch: Partial<Mark>) => setMarks((m) => m.map((x) => (x.id === id ? { ...x, ...patch } : x)));
  const move = (i: number, d: number) =>
    setMarks((m) => {
      const n = m.slice();
      const j = i + d;
      if (j < 0 || j >= n.length) return m;
      [n[i], n[j]] = [n[j], n[i]];
      return n;
    });

  const save = () =>
    run(async () => {
      if (!pdf.file) return [];
      const list = marks.filter((m) => m.title.trim());
      if (list.length === 0) throw new Error("Hãy nhập ít nhất một mục.");
      if (list.some((m) => m.page < 1 || m.page > total)) throw new Error(`Số trang phải từ 1 đến ${total}.`);
      const doc = await loadPdf(pdf.file);
      const { PDFName, PDFHexString, PDFNumber, PDFNull } = await pdfLib();
      const ctx = doc.context;
      const pages = doc.getPages();
      const rootRef = ctx.nextRef();

      // Dựng cây 2 cấp: mục "con" thuộc mục cha gần nhất phía trên.
      type Node = { m: Mark; ref: ReturnType<typeof ctx.nextRef>; kids: Node[] };
      const top: Node[] = [];
      for (const m of list) {
        const node: Node = { m, ref: ctx.nextRef(), kids: [] };
        if (m.child && top.length) top[top.length - 1].kids.push(node);
        else top.push(node);
      }
      const write = (nodes: Node[], parent: typeof rootRef) => {
        nodes.forEach((n, i) => {
          const dict = ctx.obj({});
          dict.set(PDFName.of("Title"), PDFHexString.fromText(n.m.title.trim()));
          dict.set(PDFName.of("Parent"), parent);
          dict.set(PDFName.of("Dest"), ctx.obj([pages[n.m.page - 1].ref, PDFName.of("XYZ"), PDFNull, PDFNull, PDFNull]));
          if (i > 0) dict.set(PDFName.of("Prev"), nodes[i - 1].ref);
          if (i < nodes.length - 1) dict.set(PDFName.of("Next"), nodes[i + 1].ref);
          if (n.kids.length) {
            dict.set(PDFName.of("First"), n.kids[0].ref);
            dict.set(PDFName.of("Last"), n.kids[n.kids.length - 1].ref);
            dict.set(PDFName.of("Count"), PDFNumber.of(n.kids.length));
            write(n.kids, n.ref);
          }
          ctx.assign(n.ref, dict);
        });
      };
      write(top, rootRef);
      const root = ctx.obj({ Type: "Outlines", First: top[0].ref, Last: top[top.length - 1].ref, Count: PDFNumber.of(top.length) });
      ctx.assign(rootRef, root);
      doc.catalog.set(PDFName.of("Outlines"), rootRef);
      doc.catalog.set(PDFName.of("PageMode"), PDFName.of("UseOutlines"));
      return [{ name: `${baseName(pdf.file.name)}-muc-luc.pdf`, blob: pdfBlob(await savePdf(doc)) }];
    });

  return (
    <ToolLayout
      main={
        <div className="flex flex-col gap-4">
          <SinglePdfPicker {...pdf} />
          {pdf.doc && (
            <ol className="flex flex-col gap-2">
              {marks.map((m, i) => (
                <li key={m.id} className={`flex items-center gap-2 rounded-xl border border-border bg-surface p-2.5 ${m.child ? "ml-8" : ""}`}>
                  <div className="min-w-0 flex-1">
                    <TextInput value={m.title} onChange={(v) => set(m.id, { title: v })} placeholder="Tên mục, ví dụ: Chương 1. Giới thiệu" />
                  </div>
                  <div className="w-24 shrink-0">
                    <NumberInput value={m.page} onChange={(v) => set(m.id, { page: Math.round(v) })} min={1} max={total} />
                  </div>
                  <label className="flex shrink-0 items-center gap-1.5 text-xs text-muted-foreground" title="Mục con của mục phía trên">
                    <input type="checkbox" checked={m.child} disabled={i === 0} onChange={(e) => set(m.id, { child: e.target.checked })} className="size-4 accent-[var(--primary)]" />
                    Mục con
                  </label>
                  <IconButton label="Lên" onClick={() => move(i, -1)} disabled={i === 0}><ArrowUp className="size-4" /></IconButton>
                  <IconButton label="Xuống" onClick={() => move(i, 1)} disabled={i === marks.length - 1}><ArrowDown className="size-4" /></IconButton>
                  <IconButton label="Xoá mục" onClick={() => setMarks((x) => x.filter((y) => y.id !== m.id))}><X className="size-4" /></IconButton>
                </li>
              ))}
            </ol>
          )}
          {pdf.doc && (
            <Button variant="secondary" className="self-start" onClick={() => setMarks((m) => [...m, { id: ++seq, title: "", page: Math.min(total, (m[m.length - 1]?.page ?? 0) + 1), child: false }])}>
              <Plus aria-hidden />
              Thêm mục
            </Button>
          )}
          <Results state={state} onReset={reset} />
        </div>
      }
      side={
        <>
          <p className="text-sm text-muted-foreground">Tạo mục lục (bookmark) hiển thị ở thanh bên của trình đọc PDF, bấm để nhảy tới trang. Dấu trang cũ trong file sẽ được thay bằng danh sách này.</p>
          {pdf.doc && <p className="text-sm text-muted-foreground">File có {total} trang.</p>}
          <RunBar state={state} onRun={save} label="Lưu dấu trang" disabled={!pdf.doc} />
        </>
      }
    />
  );
}
