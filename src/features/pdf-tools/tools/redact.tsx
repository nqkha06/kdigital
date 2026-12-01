"use client";

import * as React from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { Loader2, Search, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { baseName, pdfBlob } from "../lib/files";
import { savePdf } from "../lib/pdf";
import { renderPage } from "../lib/pdfjs";
import { rasterizePages } from "../lib/raster";
import { Opt, Results, RunBar, SelectInput, TextInput, useRunner } from "../ui/kit";
import { SinglePdfPicker, useSinglePdf } from "./single-pdf";

/** Vùng bôi đen: toạ độ tỉ lệ 0–1 theo trang hiển thị, gốc trên-trái. */
type Box = { id: string; page: number; x: number; y: number; w: number; h: number };
let seq = 0;

export default function RedactTool() {
  const { state, run, reset } = useRunner();
  const [boxes, setBoxes] = React.useState<Box[]>([]);
  const pdf = useSinglePdf(() => {
    reset();
    setBoxes([]);
  });
  const [query, setQuery] = React.useState("");
  const [searchMsg, setSearchMsg] = React.useState<string | null>(null);
  const [dpi, setDpi] = React.useState("200");

  const findText = async () => {
    const doc = pdf.doc;
    const q = query.trim().toLowerCase();
    if (!doc || !q) return;
    const found: Box[] = [];
    for (let p = 1; p <= doc.numPages; p++) {
      const page = await doc.getPage(p);
      const vp = page.getViewport({ scale: 1 });
      const content = await page.getTextContent();
      for (const item of content.items) {
        if (!("str" in item) || !item.str) continue;
        const lower = item.str.toLowerCase();
        let at = lower.indexOf(q);
        while (at !== -1) {
          // Ước lượng vị trí phần khớp theo tỉ lệ ký tự trong đoạn chữ.
          const [a, b, , , e, f] = item.transform as number[];
          const fontH = Math.hypot(a, b) || item.height;
          const x0 = e + (item.width * at) / item.str.length;
          const x1 = e + (item.width * (at + q.length)) / item.str.length;
          // Đổi hai góc từ toạ độ PDF sang toạ độ hiển thị (đã tính xoay trang).
          const [vx0, vy0] = vp.convertToViewportPoint(x0, f - fontH * 0.25) as [number, number];
          const [vx1, vy1] = vp.convertToViewportPoint(x1, f + fontH * 0.95) as [number, number];
          const left = Math.min(vx0, vx1), top = Math.min(vy0, vy1);
          found.push({ id: `b${++seq}`, page: p - 1, x: left / vp.width, y: top / vp.height, w: Math.abs(vx1 - vx0) / vp.width, h: Math.abs(vy1 - vy0) / vp.height });
          at = lower.indexOf(q, at + q.length);
        }
      }
    }
    setBoxes((b) => [...b, ...found]);
    setSearchMsg(found.length ? `Đã đánh dấu ${found.length} chỗ khớp "${query.trim()}". Kiểm tra lại trước khi lưu.` : `Không tìm thấy "${query.trim()}" trong lớp chữ. Bản scan cần kéo chọn thủ công.`);
  };

  const save = () =>
    run(async (progress) => {
      if (!pdf.doc || !pdf.file || !pdf.bytes) return [];
      const pages = new Set(boxes.map((b) => b.page));
      const out = await rasterizePages(pdf.doc, pdf.bytes, {
        dpi: Number(dpi),
        quality: 90,
        only: pages,
        progress,
        transform: (ctx, canvas, i) => {
          ctx.fillStyle = "#000";
          for (const b of boxes.filter((x) => x.page === i)) ctx.fillRect(b.x * canvas.width - 1, b.y * canvas.height - 1, b.w * canvas.width + 2, b.h * canvas.height + 2);
        },
      });
      return {
        outputs: [{ name: `${baseName(pdf.file.name)}-da-boi-den.pdf`, blob: pdfBlob(await savePdf(out)) }],
        note: `${pages.size} trang có vùng bôi đen đã được chuyển thành ảnh: nội dung bên dưới bị xoá hẳn. Các trang khác giữ nguyên.`,
      };
    });

  if (!pdf.file) return <SinglePdfPicker {...pdf} />;

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      <div className="min-w-0 lg:col-span-8">
        <p className="mb-3 text-sm text-muted-foreground">Kéo chuột trên trang để chọn vùng cần bôi đen. Bấm vào vùng đã chọn để bỏ.</p>
        {pdf.doc ? (
          <div className="flex flex-col items-center gap-6 rounded-2xl bg-surface-2 p-3 sm:p-6">
            {Array.from({ length: pdf.doc.numPages }, (_, i) => (
              <RedactPage key={i} doc={pdf.doc!} index={i} boxes={boxes.filter((b) => b.page === i)} onAdd={(b) => setBoxes((x) => [...x, b])} onRemove={(id) => setBoxes((x) => x.filter((b) => b.id !== id))} />
            ))}
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">Đang mở file…</p>
        )}
      </div>
      <aside className="lg:col-span-4">
        <div className="flex flex-col gap-5 rounded-2xl border border-border bg-surface p-5 sm:p-6 lg:sticky lg:top-24">
          <div className="flex items-center justify-between text-sm">
            <span className="truncate font-medium text-heading">{pdf.file.name}</span>
            <button type="button" className="shrink-0 text-primary hover:underline" onClick={pdf.clear}>Đổi file</button>
          </div>
          <Opt label="Tìm và bôi đen theo từ khoá" htmlFor="rd-q" hint="Ví dụ: số điện thoại, số CCCD, tên người. Phân biệt dấu, không phân biệt hoa thường.">
            <div className="flex gap-2">
              <TextInput id="rd-q" value={query} onChange={setQuery} placeholder="Nhập nội dung cần che" />
              <Button variant="secondary" onClick={findText} disabled={!query.trim() || !pdf.doc} aria-label="Tìm">
                <Search aria-hidden />
              </Button>
            </div>
          </Opt>
          {searchMsg && <p className="-mt-2 text-sm text-muted-foreground">{searchMsg}</p>}
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground"><strong className="text-heading">{boxes.length}</strong> vùng bôi đen</span>
            {boxes.length > 0 && (
              <button type="button" className="inline-flex items-center gap-1 text-danger hover:underline" onClick={() => setBoxes([])}>
                <Trash2 className="size-3.5" aria-hidden />
                Xoá tất cả
              </button>
            )}
          </div>
          <Opt label="Độ nét trang được bôi đen" htmlFor="rd-dpi">
            <SelectInput id="rd-dpi" value={dpi} onChange={setDpi} options={["150", "200", "300"].map((v) => ({ value: v, label: `${v} DPI` }))} />
          </Opt>
          <p className="text-xs leading-relaxed text-muted-foreground">File kết quả được dựng mới nên không mang theo thông tin tài liệu cũ (tác giả, tiêu đề…). Trang có vùng bôi đen được chuyển thành ảnh nên chữ trên trang đó không còn sao chép được. Đây là cách chắc chắn để thông tin bị xoá hẳn, không chỉ bị che.</p>
          <RunBar state={state} onRun={save} label="Bôi đen và lưu PDF" disabled={boxes.length === 0} />
          <Results state={state} onReset={reset} />
        </div>
      </aside>
    </div>
  );
}

function RedactPage({ doc, index, boxes, onAdd, onRemove }: { doc: PDFDocumentProxy; index: number; boxes: Box[]; onAdd: (b: Box) => void; onRemove: (id: string) => void }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [img, setImg] = React.useState<{ src: string; ratio: number } | null>(null);
  const [draft, setDraft] = React.useState<{ x0: number; y0: number; x: number; y: number } | null>(null);

  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let alive = true;
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      renderPage(doc, index + 1, { width: 1400 }).then((c) => alive && setImg({ src: c.toDataURL("image/jpeg", 0.85), ratio: c.width / c.height }));
    }, { rootMargin: "600px" });
    io.observe(el);
    return () => {
      alive = false;
      io.disconnect();
    };
  }, [doc, index]);

  const frac = (e: React.PointerEvent) => {
    const r = ref.current!.getBoundingClientRect();
    return { x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) };
  };

  return (
    <div className="w-full max-w-[860px]">
      <div
        ref={ref}
        className="relative w-full cursor-crosshair touch-none select-none bg-white shadow-md"
        style={{ aspectRatio: img ? String(img.ratio) : "1 / 1.414" }}
        onPointerDown={(e) => {
          if (!img) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          const p = frac(e);
          setDraft({ x0: p.x, y0: p.y, x: p.x, y: p.y });
        }}
        onPointerMove={(e) => draft && setDraft({ ...draft, ...frac(e) })}
        onPointerUp={() => {
          if (draft) {
            const w = Math.abs(draft.x - draft.x0), h = Math.abs(draft.y - draft.y0);
            if (w > 0.005 && h > 0.003) onAdd({ id: `b${++seq}`, page: index, x: Math.min(draft.x, draft.x0), y: Math.min(draft.y, draft.y0), w, h });
          }
          setDraft(null);
        }}
      >
        {img ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={img.src} alt={`Trang ${index + 1}`} draggable={false} className="pointer-events-none absolute inset-0 size-full" />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center"><Loader2 className="size-6 animate-spin text-muted-foreground" aria-hidden /></div>
        )}
        {boxes.map((b) => (
          <button
            key={b.id}
            type="button"
            aria-label="Bỏ vùng bôi đen này"
            title="Bấm để bỏ"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={() => onRemove(b.id)}
            className="absolute bg-black/85 outline-1 outline-danger hover:bg-danger/70"
            style={{ left: `${b.x * 100}%`, top: `${b.y * 100}%`, width: `${b.w * 100}%`, height: `${b.h * 100}%` }}
          />
        ))}
        {draft && (
          <div className="absolute border-2 border-dashed border-danger bg-black/40" style={{ left: `${Math.min(draft.x, draft.x0) * 100}%`, top: `${Math.min(draft.y, draft.y0) * 100}%`, width: `${Math.abs(draft.x - draft.x0) * 100}%`, height: `${Math.abs(draft.y - draft.y0) * 100}%` }} />
        )}
      </div>
      <p className="mt-2 text-center text-xs text-muted-foreground">Trang {index + 1}/{doc.numPages}</p>
    </div>
  );
}
