"use client";

import * as React from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { Check as CheckIcon, Loader2, RotateCcw, RotateCw, Trash2 } from "lucide-react";

import { cn } from "@/lib/utils";
import { openPdfjs, renderPage } from "../lib/pdfjs";
import { IconButton } from "./kit";

/** Mở file bằng pdf.js để xem trước. */
export function usePdfjs(bytes: Uint8Array | null) {
  // Kết quả gắn với đúng mảng bytes đã mở; bytes đổi thì kết quả cũ tự hết hiệu lực.
  const [state, setState] = React.useState<{ for: Uint8Array | null; doc: PDFDocumentProxy | null; error: string | null }>({ for: null, doc: null, error: null });
  React.useEffect(() => {
    if (!bytes) return;
    let cancelled = false;
    let opened: PDFDocumentProxy | null = null;
    openPdfjs(bytes)
      .then((d) => {
        opened = d;
        if (!cancelled) setState({ for: bytes, doc: d, error: null });
        else d.loadingTask.destroy();
      })
      .catch((e: Error) => !cancelled && setState({ for: bytes, doc: null, error: e.message }));
    return () => {
      cancelled = true;
      opened?.loadingTask.destroy();
    };
  }, [bytes]);
  const current = bytes !== null && state.for === bytes;
  return { doc: current ? state.doc : null, error: current ? state.error : null, loading: bytes !== null && !current };
}

/** Ảnh thu nhỏ của một trang, chỉ vẽ khi cuộn tới. */
export function Thumb({ doc, page, rotation = 0, width = 180, className }: { doc: PDFDocumentProxy; page: number; rotation?: number; width?: number; className?: string }) {
  const ref = React.useRef<HTMLDivElement>(null);
  const [src, setSrc] = React.useState<string | null>(null);
  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let done = false;
    const io = new IntersectionObserver(
      (entries) => {
        if (done || !entries.some((e) => e.isIntersecting)) return;
        done = true;
        io.disconnect();
        renderPage(doc, page, { width: width * 1.5 })
          .then((c) => setSrc(c.toDataURL("image/jpeg", 0.8)))
          .catch(() => setSrc(""));
      },
      { rootMargin: "300px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [doc, page, width]);
  return (
    <div ref={ref} className={cn("flex aspect-[3/4] items-center justify-center overflow-hidden rounded-md bg-surface-2", className)}>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={`Trang ${page}`} className="max-h-full max-w-full shadow-sm transition-transform duration-200" style={{ transform: `rotate(${rotation}deg)` }} />
      ) : (
        <Loader2 className="size-5 animate-spin text-muted-foreground" aria-hidden />
      )}
    </div>
  );
}

export type PageItem = { id: string; src: number; rotation: number; selected: boolean };

export function initialPages(count: number): PageItem[] {
  return Array.from({ length: count }, (_, i) => ({ id: `p${i}`, src: i, rotation: 0, selected: false }));
}

/** Lưới trang: chọn, xoay, xoá, kéo thả đổi thứ tự (tuỳ cấu hình). */
export function PageGrid({
  doc,
  pages,
  onChange,
  selectable = false,
  rotatable = false,
  deletable = false,
  reorderable = false,
}: {
  doc: PDFDocumentProxy;
  pages: PageItem[];
  onChange: (p: PageItem[]) => void;
  selectable?: boolean;
  rotatable?: boolean;
  deletable?: boolean;
  reorderable?: boolean;
}) {
  const [drag, setDrag] = React.useState<number | null>(null);
  const update = (i: number, patch: Partial<PageItem>) => onChange(pages.map((p, j) => (j === i ? { ...p, ...patch } : p)));
  return (
    <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
      {pages.map((p, i) => (
        <li
          key={p.id}
          draggable={reorderable}
          onDragStart={() => setDrag(i)}
          onDragOver={(e) => reorderable && e.preventDefault()}
          onDrop={() => {
            if (drag === null || drag === i) return;
            const next = pages.slice();
            const [x] = next.splice(drag, 1);
            next.splice(i, 0, x);
            onChange(next);
            setDrag(null);
          }}
          className={cn(
            "group relative rounded-xl border-2 bg-surface p-2 transition-colors",
            p.selected ? "border-primary" : "border-transparent hover:border-border-strong",
            reorderable && "cursor-grab active:cursor-grabbing",
            drag === i && "opacity-40",
          )}
        >
          <button
            type="button"
            className="block w-full text-left disabled:cursor-default"
            disabled={!selectable}
            aria-pressed={selectable ? p.selected : undefined}
            aria-label={selectable ? `Chọn trang ${p.src + 1}` : `Trang ${p.src + 1}`}
            onClick={() => selectable && update(i, { selected: !p.selected })}
          >
            <Thumb doc={doc} page={p.src + 1} rotation={p.rotation} />
          </button>
          <div className="mt-2 flex items-center justify-between gap-1">
            <span className="text-xs tabular-nums text-muted-foreground">Trang {p.src + 1}</span>
            <span className="flex">
              {rotatable && (
                <>
                  <IconButton label={`Xoay trái trang ${p.src + 1}`} className="size-7" onClick={() => update(i, { rotation: (p.rotation + 270) % 360 })}>
                    <RotateCcw className="size-3.5" />
                  </IconButton>
                  <IconButton label={`Xoay phải trang ${p.src + 1}`} className="size-7" onClick={() => update(i, { rotation: (p.rotation + 90) % 360 })}>
                    <RotateCw className="size-3.5" />
                  </IconButton>
                </>
              )}
              {deletable && (
                <IconButton label={`Xoá trang ${p.src + 1}`} className="size-7 hover:text-danger" onClick={() => onChange(pages.filter((_, j) => j !== i))}>
                  <Trash2 className="size-3.5" />
                </IconButton>
              )}
            </span>
          </div>
          {p.selected && (
            <span className="absolute right-3 top-3 inline-flex size-6 items-center justify-center rounded-full bg-primary text-primary-foreground">
              <CheckIcon className="size-3.5" aria-hidden />
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}
