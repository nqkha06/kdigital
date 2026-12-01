"use client";

import * as React from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { Highlighter, ImagePlus, Loader2, MousePointer2, PenLine, Signature, Square, Trash2, Type } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { baseName, pdfBlob, readBytes } from "../lib/files";
import { canvasBytes, imageToCanvas } from "../lib/images";
import { embedFont, hexColor, loadPdf, savePdf, type FontFamily } from "../lib/pdf";
import { toPageSpace, visualRectToPage, visualSize } from "../lib/place";
import { renderPage } from "../lib/pdfjs";
import { ColorInput, NumberInput, Opt, Range, Results, RunBar, SelectInput, useRunner } from "../ui/kit";
import { SignaturePad } from "./signature-pad";
import { SinglePdfPicker, useSinglePdf } from "./single-pdf";
import type { ToolProps } from "./types";

/* Toạ độ đối tượng: tỉ lệ 0–1 theo trang hiển thị, gốc trên-trái. Cỡ chữ, nét vẽ: pt. */
type Base = { id: string; page: number; x: number; y: number; w: number; h: number };
type TextObj = Base & { kind: "text"; text: string; size: number; color: string; font: FontFamily };
type RectObj = Base & { kind: "rect"; fill: string; stroke: string; strokeWidth: number; fillOn: boolean };
type HighlightObj = Base & { kind: "highlight"; color: string };
type ImageObj = Base & { kind: "image"; src: string };
type DrawObj = Base & { kind: "draw"; points: [number, number][]; color: string; width: number };
type Obj = TextObj | RectObj | HighlightObj | ImageObj | DrawObj;
type Tool = "select" | "text" | "rect" | "highlight" | "draw" | "image" | "signature";

const toolDefs: { id: Tool; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "select", label: "Chọn & di chuyển", icon: MousePointer2 },
  { id: "text", label: "Thêm chữ", icon: Type },
  { id: "signature", label: "Chữ ký", icon: Signature },
  { id: "image", label: "Hình ảnh", icon: ImagePlus },
  { id: "rect", label: "Hình chữ nhật / che phủ", icon: Square },
  { id: "highlight", label: "Đánh dấu", icon: Highlighter },
  { id: "draw", label: "Vẽ tay", icon: PenLine },
];

let seq = 0;
const uid = () => `o${++seq}`;

export default function EditorTool({ preset }: ToolProps) {
  const mode = (preset.mode as "edit" | "sign" | "annotate") ?? "edit";
  const { state, run, reset } = useRunner();
  const [objs, setObjs] = React.useState<Obj[]>([]);
  const pdf = useSinglePdf(() => {
    reset();
    setObjs([]);
  });
  const [tool, setTool] = React.useState<Tool>(mode === "sign" ? "signature" : mode === "annotate" ? "highlight" : "text");
  const [selected, setSelected] = React.useState<string | null>(null);
  const [sigOpen, setSigOpen] = React.useState(false);
  const [pendingImage, setPendingImage] = React.useState<{ src: string; ratio: number } | null>(null);
  const [defaults, setDefaults] = React.useState({ color: "#111827", size: 14, font: "sans" as FontFamily, stroke: "#d32f2f", fill: "#ffffff", fillOn: true, strokeWidth: 0, highlight: "#ffe14d", pen: "#1d4ed8", penWidth: 2 });
  const fileImgRef = React.useRef<HTMLInputElement>(null);

  // Công cụ Ký PDF: mở ngay hộp tạo chữ ký khi file đã sẵn sàng.
  const askedSig = React.useRef(false);
  React.useEffect(() => {
    if (mode === "sign" && pdf.doc && !askedSig.current) {
      askedSig.current = true;
      setSigOpen(true);
    }
  }, [mode, pdf.doc]);

  const sel = objs.find((o) => o.id === selected) ?? null;
  const update = (id: string, patch: Partial<Obj>) => setObjs((os) => os.map((o) => (o.id === id ? ({ ...o, ...patch } as Obj) : o)));
  const remove = (id: string) => {
    setObjs((os) => os.filter((o) => o.id !== id));
    setSelected(null);
  };

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!selected) return;
      const t = e.target as HTMLElement;
      if (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable) return;
      if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        remove(selected);
      }
      if (e.key === "Escape") setSelected(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected]);

  const pickTool = (t: Tool) => {
    if (t === "signature") setSigOpen(true);
    else if (t === "image") fileImgRef.current?.click();
    setTool(t);
  };

  const save = () =>
    run(async () => {
      if (!pdf.file) return [];
      const { degrees, BlendMode, LineCapStyle } = await import("pdf-lib");
      const doc = await loadPdf(pdf.file);
      const pages = doc.getPages();
      const fonts = new Map<FontFamily, Awaited<ReturnType<typeof embedFont>>>();
      const images = new Map<string, Awaited<ReturnType<typeof doc.embedPng>>>();
      for (const o of objs) {
        const page = pages[o.page];
        if (!page) continue;
        const { w: W, h: H } = visualSize(page);
        const x = o.x * W;
        const yTop = o.y * H;
        const w = o.w * W;
        const h = o.h * H;
        if (o.kind === "text") {
          if (!fonts.has(o.font)) fonts.set(o.font, await embedFont(doc, o.font));
          const f = fonts.get(o.font)!;
          const c = await hexColor(o.color);
          const lh = o.size * 1.25;
          o.text.split("\n").forEach((line, i) => {
            if (!line) return;
            const vy = H - yTop - f.heightAtSize(o.size, { descender: false }) - i * lh;
            const p = toPageSpace(page, x, vy);
            page.drawText(line, { x: p.x, y: p.y, size: o.size, font: f, color: c, rotate: degrees(p.rot) });
          });
        } else if (o.kind === "rect" || o.kind === "highlight") {
          const r = visualRectToPage(page, x, H - yTop - h, w, h);
          if (o.kind === "highlight") page.drawRectangle({ ...r, color: await hexColor(o.color), opacity: 0.4, blendMode: BlendMode.Multiply });
          else
            page.drawRectangle({
              ...r,
              ...(o.fillOn ? { color: await hexColor(o.fill) } : {}),
              ...(o.strokeWidth > 0 ? { borderColor: await hexColor(o.stroke), borderWidth: o.strokeWidth } : {}),
            });
        } else if (o.kind === "image") {
          if (!images.has(o.src)) {
            const bytes = await readBytes(await (await fetch(o.src)).blob());
            images.set(o.src, await doc.embedPng(bytes));
          }
          const p = toPageSpace(page, x, H - yTop - h);
          page.drawImage(images.get(o.src)!, { x: p.x, y: p.y, width: w, height: h, rotate: degrees(p.rot) });
        } else if (o.kind === "draw") {
          const c = await hexColor(o.color);
          for (let i = 1; i < o.points.length; i++) {
            const a = toPageSpace(page, o.points[i - 1][0] * W, H - o.points[i - 1][1] * H);
            const b = toPageSpace(page, o.points[i][0] * W, H - o.points[i][1] * H);
            page.drawLine({ start: { x: a.x, y: a.y }, end: { x: b.x, y: b.y }, thickness: o.width, color: c, lineCap: LineCapStyle.Round });
          }
        }
      }
      const suffix = mode === "sign" ? "da-ky" : mode === "annotate" ? "chu-thich" : "da-sua";
      return [{ name: `${baseName(pdf.file.name)}-${suffix}.pdf`, blob: pdfBlob(await savePdf(doc)) }];
    });

  return (
    <div className="flex flex-col gap-5">
      {!pdf.file && <SinglePdfPicker {...pdf} />}
      {pdf.file && (
        <>
          <div className="sticky top-[72px] z-30 -mx-1 flex flex-wrap items-center gap-2 rounded-2xl border border-border bg-surface/95 p-2 backdrop-blur">
            <div role="toolbar" aria-label="Công cụ chỉnh sửa" className="flex flex-wrap gap-1">
              {toolDefs.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  aria-pressed={tool === t.id}
                  title={t.label}
                  onClick={() => pickTool(t.id)}
                  className={cn("inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-sm font-medium", tool === t.id ? "bg-primary text-primary-foreground" : "text-heading hover:bg-surface-2")}
                >
                  <t.icon className="size-4" />
                  <span className="hidden md:inline">{t.label.split(" /")[0]}</span>
                </button>
              ))}
            </div>
            <span className="ml-auto flex items-center gap-2">
              <span className="hidden text-sm text-muted-foreground sm:inline">{pdf.file.name}</span>
              <Button size="sm" variant="ghost" onClick={pdf.clear}>
                Đổi file
              </Button>
            </span>
          </div>

          <input
            ref={fileImgRef}
            type="file"
            accept=".png,.jpg,.jpeg,.webp,.svg"
            className="sr-only"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              if (!f) return;
              const c = await imageToCanvas(f, { maxSide: 1600 });
              const bytes = await canvasBytes(c, "image/png");
              const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: "image/png" }));
              setPendingImage({ src: url, ratio: c.height / c.width });
            }}
          />

          <div className="grid gap-6 lg:grid-cols-12">
            <div className="min-w-0 lg:col-span-8">
              <p className="mb-3 text-sm text-muted-foreground">
                {pendingImage
                  ? "Bấm vào trang để đặt ảnh / chữ ký."
                  : tool === "text"
                    ? "Bấm vào trang để thêm chữ."
                    : tool === "rect" || tool === "highlight"
                      ? "Kéo trên trang để vẽ vùng."
                      : tool === "draw"
                        ? "Giữ chuột và vẽ trên trang."
                        : "Bấm vào đối tượng để chọn, kéo để di chuyển, kéo góc dưới phải để đổi kích thước. Phím Delete để xoá."}
              </p>
              {pdf.doc ? (
                <PagesView
                  doc={pdf.doc}
                  objs={objs}
                  tool={tool}
                  selected={selected}
                  onSelect={setSelected}
                  onUpdate={update}
                  onCreate={(o) => {
                    setObjs((os) => [...os, o]);
                    setSelected(o.id);
                    if (o.kind === "text" || o.kind === "image") setTool("select");
                  }}
                  pendingImage={pendingImage}
                  clearPending={() => setPendingImage(null)}
                  defaults={defaults}
                />
              ) : (
                <p className="text-sm text-muted-foreground">Đang mở file…</p>
              )}
            </div>

            <aside className="lg:col-span-4">
              <div className="flex flex-col gap-5 rounded-2xl border border-border bg-surface p-5 lg:sticky lg:top-40">
                {sel ? (
                  <Inspector obj={sel} onChange={(p) => update(sel.id, p)} onDelete={() => remove(sel.id)} />
                ) : (
                  <Defaults tool={tool} d={defaults} set={(p) => setDefaults((x) => ({ ...x, ...p }))} />
                )}
                <div className="border-t border-border pt-5">
                  <p className="mb-3 text-sm text-muted-foreground">{objs.length} đối tượng đã thêm</p>
                  <RunBar state={state} onRun={save} label="Lưu PDF" disabled={objs.length === 0} />
                </div>
                <Results state={state} onReset={reset} />
                {objs.some((o) => o.kind === "rect" && o.fillOn) && (
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Lưu ý: hình che phủ chỉ che nội dung khi hiển thị, chữ bên dưới vẫn có thể được sao chép. Không dùng để giấu thông tin nhạy cảm.
                  </p>
                )}
              </div>
            </aside>
          </div>
        </>
      )}

      <Dialog open={sigOpen} onOpenChange={setSigOpen}>
        <DialogContent title="Tạo chữ ký" className="max-w-lg">
          <SignaturePad
            onCancel={() => setSigOpen(false)}
            onDone={(src, ratio) => {
              setPendingImage({ src, ratio });
              setSigOpen(false);
            }}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* ------------------------------------------------------------------ Trang + lớp phủ */

type Defaults = { color: string; size: number; font: FontFamily; stroke: string; fill: string; fillOn: boolean; strokeWidth: number; highlight: string; pen: string; penWidth: number };

function PagesView(props: {
  doc: PDFDocumentProxy;
  objs: Obj[];
  tool: Tool;
  selected: string | null;
  onSelect: (id: string | null) => void;
  onUpdate: (id: string, p: Partial<Obj>) => void;
  onCreate: (o: Obj) => void;
  pendingImage: { src: string; ratio: number } | null;
  clearPending: () => void;
  defaults: Defaults;
}) {
  return (
    <div className="flex flex-col items-center gap-6 rounded-2xl bg-surface-2 p-3 sm:p-6">
      {Array.from({ length: props.doc.numPages }, (_, i) => (
        <EditablePage key={i} index={i} {...props} />
      ))}
    </div>
  );
}

function EditablePage({ doc, index, objs, tool, selected, onSelect, onUpdate, onCreate, pendingImage, clearPending, defaults }: Parameters<typeof PagesView>[0] & { index: number }) {
  const wrapRef = React.useRef<HTMLDivElement>(null);
  const [img, setImg] = React.useState<{ src: string; ptW: number; ptH: number } | null>(null);
  const [box, setBox] = React.useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const drag = React.useRef<
    | { type: "new"; id: string; x0: number; y0: number }
    | { type: "move"; id: string; dx: number; dy: number; ox: number; oy: number; points?: [number, number][] }
    | { type: "resize"; id: string; ox: number; oy: number; ratio?: number }
    | null
  >(null);

  React.useEffect(() => {
    let alive = true;
    const el = wrapRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        io.disconnect();
        doc.getPage(index + 1).then((p) => {
          const v = p.getViewport({ scale: 1 });
          renderPage(doc, index + 1, { width: Math.min(1700, v.width * 2) }).then((c) => alive && setImg({ src: c.toDataURL("image/jpeg", 0.88), ptW: v.width, ptH: v.height }));
        });
      },
      { rootMargin: "600px" },
    );
    io.observe(el);
    return () => {
      alive = false;
      io.disconnect();
    };
  }, [doc, index]);

  React.useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setBox({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, [img]);

  const ptToPx = img ? box.w / img.ptW : 1;
  const frac = (e: React.PointerEvent) => {
    const r = wrapRef.current!.getBoundingClientRect();
    return { fx: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), fy: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) };
  };

  const onDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!img || e.button !== 0) return;
    const { fx, fy } = frac(e);
    if (pendingImage) {
      const w = 0.3;
      const h = (w * img.ptW * pendingImage.ratio) / img.ptH;
      onCreate({ id: uid(), page: index, kind: "image", src: pendingImage.src, x: Math.min(fx, 1 - w), y: Math.min(fy, 1 - h), w, h });
      clearPending();
      return;
    }
    if (tool === "select") {
      onSelect(null);
      return;
    }
    const id = uid();
    if (tool === "text") {
      const size = defaults.size;
      onCreate({ id, page: index, kind: "text", text: "Nhập nội dung", size, color: defaults.color, font: defaults.font, x: fx, y: fy, w: (size * 8) / img.ptW, h: (size * 1.3) / img.ptH });
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    if (tool === "rect") onCreate({ id, page: index, kind: "rect", fill: defaults.fill, stroke: defaults.stroke, strokeWidth: defaults.strokeWidth, fillOn: defaults.fillOn, x: fx, y: fy, w: 0, h: 0 });
    else if (tool === "highlight") onCreate({ id, page: index, kind: "highlight", color: defaults.highlight, x: fx, y: fy, w: 0, h: 0 });
    else if (tool === "draw") onCreate({ id, page: index, kind: "draw", color: defaults.pen, width: defaults.penWidth, points: [[fx, fy]], x: fx, y: fy, w: 0, h: 0 });
    drag.current = { type: "new", id, x0: fx, y0: fy };
  };

  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    const { fx, fy } = frac(e);
    const o = objs.find((x) => x.id === d.id);
    if (!o) return;
    if (d.type === "new") {
      if (o.kind === "draw") {
        const pts = [...o.points, [fx, fy] as [number, number]];
        const xs = pts.map((p) => p[0]);
        const ys = pts.map((p) => p[1]);
        onUpdate(o.id, { points: pts, x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) } as Partial<Obj>);
      } else onUpdate(o.id, { x: Math.min(d.x0, fx), y: Math.min(d.y0, fy), w: Math.abs(fx - d.x0), h: Math.abs(fy - d.y0) });
    } else if (d.type === "move") {
      const nx = Math.min(1 - o.w, Math.max(0, fx - d.dx));
      const ny = Math.min(1 - o.h, Math.max(0, fy - d.dy));
      const patch: Partial<Obj> = { x: nx, y: ny };
      if (o.kind === "draw" && d.points) (patch as Partial<DrawObj>).points = d.points.map(([px, py]) => [px + nx - d.ox, py + ny - d.oy]);
      onUpdate(o.id, patch);
    } else if (d.type === "resize") {
      let w = Math.max(0.01, fx - o.x);
      let h = Math.max(0.005, fy - o.y);
      if (d.ratio) h = (w * img!.ptW * d.ratio) / img!.ptH;
      if (o.kind === "text") {
        // Kéo góc chữ = đổi cỡ chữ theo chiều cao.
        const lines = o.text.split("\n").length;
        const size = Math.max(4, Math.round(((h * img!.ptH) / lines / 1.25) * 2) / 2);
        onUpdate(o.id, { size } as Partial<Obj>);
        return;
      }
      w = Math.min(w, 1 - o.x);
      onUpdate(o.id, { w, h });
    }
  };

  const onUp = () => {
    const d = drag.current;
    drag.current = null;
    if (d?.type === "new") {
      const o = objs.find((x) => x.id === d.id);
      if (o && o.kind !== "draw" && (o.w < 0.005 || o.h < 0.003)) onUpdate(o.id, { w: 0.2, h: 0.05 });
    }
  };

  const startMove = (o: Obj, e: React.PointerEvent) => {
    if (tool !== "select" && !pendingImage) return;
    e.stopPropagation();
    onSelect(o.id);
    const { fx, fy } = frac(e);
    wrapRef.current?.setPointerCapture(e.pointerId);
    drag.current = { type: "move", id: o.id, dx: fx - o.x, dy: fy - o.y, ox: o.x, oy: o.y, points: o.kind === "draw" ? o.points : undefined };
  };
  const startResize = (o: Obj, e: React.PointerEvent) => {
    e.stopPropagation();
    wrapRef.current?.setPointerCapture(e.pointerId);
    drag.current = { type: "resize", id: o.id, ox: o.x, oy: o.y, ratio: o.kind === "image" ? (o.h * img!.ptH) / (o.w * img!.ptW) : undefined };
  };

  const pageObjs = objs.filter((o) => o.page === index);

  return (
    <div className="w-full max-w-[860px]">
      <div
        ref={wrapRef}
        className={cn("relative w-full select-none bg-white shadow-md", tool !== "select" || pendingImage ? "cursor-crosshair" : "cursor-default")}
        style={{ aspectRatio: img ? `${img.ptW} / ${img.ptH}` : "1 / 1.414", touchAction: tool === "select" ? "auto" : "none" }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
      >
        {img ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={img.src} alt={`Trang ${index + 1}`} draggable={false} className="pointer-events-none absolute inset-0 size-full" />
        ) : (
          <div className="absolute inset-0 flex items-center justify-center">
            <Loader2 className="size-6 animate-spin text-muted-foreground" aria-hidden />
          </div>
        )}
        {img && (
          <svg className="pointer-events-none absolute inset-0 size-full" viewBox="0 0 1 1" preserveAspectRatio="none">
            {pageObjs.map((o) =>
              o.kind === "draw" ? (
                <polyline key={o.id} points={o.points.map((p) => p.join(",")).join(" ")} fill="none" stroke={o.color} strokeWidth={o.width * ptToPx} vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" />
              ) : null,
            )}
          </svg>
        )}
        {img &&
          pageObjs.map((o) => {
            const style: React.CSSProperties = { left: `${o.x * 100}%`, top: `${o.y * 100}%`, width: `${o.w * 100}%`, height: `${o.h * 100}%` };
            const isSel = o.id === selected;
            return (
              <div
                key={o.id}
                className={cn("absolute", (tool === "select" || pendingImage) && "cursor-move", isSel && "outline outline-2 outline-offset-1 outline-primary")}
                style={o.kind === "text" ? { left: style.left, top: style.top } : style}
                onPointerDown={(e) => startMove(o, e)}
                onDoubleClick={() => o.kind === "text" && onSelect(o.id)}
              >
                {o.kind === "text" && (
                  <div className="whitespace-pre leading-[1.25]" style={{ fontSize: o.size * ptToPx, color: o.color, fontFamily: o.font === "serif" ? "Georgia, serif" : o.font === "mono" ? "ui-monospace, monospace" : "system-ui, sans-serif", fontWeight: o.font === "sans-bold" ? 700 : 400 }}>
                    {o.text || " "}
                  </div>
                )}
                {o.kind === "rect" && <div className="size-full" style={{ background: o.fillOn ? o.fill : "transparent", border: o.strokeWidth ? `${o.strokeWidth * ptToPx}px solid ${o.stroke}` : undefined }} />}
                {o.kind === "highlight" && <div className="size-full mix-blend-multiply" style={{ background: o.color, opacity: 0.4 }} />}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {o.kind === "image" && <img src={o.src} alt="" draggable={false} className="pointer-events-none size-full" />}
                {o.kind === "draw" && <div className="size-full" />}
                {isSel && o.kind !== "draw" && (
                  <span
                    role="presentation"
                    onPointerDown={(e) => startResize(o, e)}
                    className="absolute -bottom-1.5 -right-1.5 size-3 cursor-nwse-resize rounded-sm border-2 border-white bg-primary"
                  />
                )}
              </div>
            );
          })}
      </div>
      <p className="mt-2 text-center text-xs text-muted-foreground">
        Trang {index + 1}/{doc.numPages}
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ Bảng thuộc tính */

const fontOpts: { value: FontFamily; label: string }[] = [
  { value: "sans", label: "Sans" },
  { value: "sans-bold", label: "Sans đậm" },
  { value: "serif", label: "Serif" },
  { value: "mono", label: "Mono" },
];

function Inspector({ obj, onChange, onDelete }: { obj: Obj; onChange: (p: Partial<Obj>) => void; onDelete: () => void }) {
  const names: Record<Obj["kind"], string> = { text: "Chữ", rect: "Hình chữ nhật", highlight: "Đánh dấu", image: "Hình ảnh / chữ ký", draw: "Nét vẽ" };
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold">{names[obj.kind]}</h3>
        <Button size="sm" variant="ghost" onClick={onDelete} className="text-danger hover:text-danger">
          <Trash2 aria-hidden />
          Xoá
        </Button>
      </div>
      {obj.kind === "text" && (
        <>
          <Opt label="Nội dung" htmlFor="ed-text">
            <textarea id="ed-text" autoFocus value={obj.text} onChange={(e) => onChange({ text: e.target.value } as Partial<Obj>)} className="min-h-24 rounded-md border border-border-strong bg-surface p-2.5 text-[0.9375rem] text-heading" />
          </Opt>
          <div className="grid grid-cols-2 gap-3">
            <Opt label="Cỡ chữ" htmlFor="ed-size"><NumberInput id="ed-size" value={obj.size} onChange={(v) => onChange({ size: v } as Partial<Obj>)} min={4} max={200} suffix="pt" /></Opt>
            <Opt label="Font" htmlFor="ed-font"><SelectInput id="ed-font" value={obj.font} onChange={(v) => onChange({ font: v } as Partial<Obj>)} options={fontOpts} /></Opt>
          </div>
          <Opt label="Màu" htmlFor="ed-color"><ColorInput id="ed-color" value={obj.color} onChange={(v) => onChange({ color: v } as Partial<Obj>)} /></Opt>
        </>
      )}
      {obj.kind === "rect" && (
        <>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={obj.fillOn} onChange={(e) => onChange({ fillOn: e.target.checked } as Partial<Obj>)} className="size-4 accent-[var(--primary)]" />Tô nền</label>
          {obj.fillOn && <Opt label="Màu nền" htmlFor="ed-fill"><ColorInput id="ed-fill" value={obj.fill} onChange={(v) => onChange({ fill: v } as Partial<Obj>)} /></Opt>}
          <Opt label="Độ dày viền" htmlFor="ed-sw"><Range id="ed-sw" value={obj.strokeWidth} onChange={(v) => onChange({ strokeWidth: v } as Partial<Obj>)} min={0} max={10} format={(v) => `${v} pt`} /></Opt>
          {obj.strokeWidth > 0 && <Opt label="Màu viền" htmlFor="ed-stroke"><ColorInput id="ed-stroke" value={obj.stroke} onChange={(v) => onChange({ stroke: v } as Partial<Obj>)} /></Opt>}
        </>
      )}
      {obj.kind === "highlight" && <Opt label="Màu" htmlFor="ed-hl"><ColorInput id="ed-hl" value={obj.color} onChange={(v) => onChange({ color: v } as Partial<Obj>)} /></Opt>}
      {obj.kind === "draw" && (
        <>
          <Opt label="Màu" htmlFor="ed-pen"><ColorInput id="ed-pen" value={obj.color} onChange={(v) => onChange({ color: v } as Partial<Obj>)} /></Opt>
          <Opt label="Độ dày" htmlFor="ed-pw"><Range id="ed-pw" value={obj.width} onChange={(v) => onChange({ width: v } as Partial<Obj>)} min={0.5} max={12} step={0.5} format={(v) => `${v} pt`} /></Opt>
        </>
      )}
      {obj.kind === "image" && <p className="text-sm text-muted-foreground">Kéo để di chuyển, kéo góc dưới phải để đổi kích thước (giữ tỉ lệ).</p>}
    </div>
  );
}

function Defaults({ tool, d, set }: { tool: Tool; d: Defaults; set: (p: Partial<Defaults>) => void }) {
  if (tool === "text")
    return (
      <div className="flex flex-col gap-4">
        <h3 className="font-semibold">Chữ mới</h3>
        <div className="grid grid-cols-2 gap-3">
          <Opt label="Cỡ chữ" htmlFor="df-size"><NumberInput id="df-size" value={d.size} onChange={(v) => set({ size: v })} min={4} max={200} suffix="pt" /></Opt>
          <Opt label="Font" htmlFor="df-font"><SelectInput id="df-font" value={d.font} onChange={(v) => set({ font: v })} options={fontOpts} /></Opt>
        </div>
        <Opt label="Màu" htmlFor="df-color"><ColorInput id="df-color" value={d.color} onChange={(v) => set({ color: v })} /></Opt>
      </div>
    );
  if (tool === "rect")
    return (
      <div className="flex flex-col gap-4">
        <h3 className="font-semibold">Hình chữ nhật mới</h3>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={d.fillOn} onChange={(e) => set({ fillOn: e.target.checked })} className="size-4 accent-[var(--primary)]" />Tô nền (che phủ)</label>
        {d.fillOn && <Opt label="Màu nền" htmlFor="df-fill"><ColorInput id="df-fill" value={d.fill} onChange={(v) => set({ fill: v })} /></Opt>}
        <Opt label="Độ dày viền" htmlFor="df-sw"><Range id="df-sw" value={d.strokeWidth} onChange={(v) => set({ strokeWidth: v })} min={0} max={10} format={(v) => `${v} pt`} /></Opt>
        {d.strokeWidth > 0 && <Opt label="Màu viền" htmlFor="df-stroke"><ColorInput id="df-stroke" value={d.stroke} onChange={(v) => set({ stroke: v })} /></Opt>}
      </div>
    );
  if (tool === "highlight")
    return (
      <div className="flex flex-col gap-4">
        <h3 className="font-semibold">Đánh dấu</h3>
        <div className="flex gap-2">
          {["#ffe14d", "#7ee787", "#79c0ff", "#ff9bce"].map((c) => (
            <button key={c} type="button" aria-label={`Màu ${c}`} onClick={() => set({ highlight: c })} className={cn("size-8 rounded-full border-2", d.highlight === c ? "border-primary" : "border-transparent")} style={{ background: c }} />
          ))}
        </div>
      </div>
    );
  if (tool === "draw")
    return (
      <div className="flex flex-col gap-4">
        <h3 className="font-semibold">Vẽ tay</h3>
        <Opt label="Màu" htmlFor="df-pen"><ColorInput id="df-pen" value={d.pen} onChange={(v) => set({ pen: v })} /></Opt>
        <Opt label="Độ dày" htmlFor="df-pw"><Range id="df-pw" value={d.penWidth} onChange={(v) => set({ penWidth: v })} min={0.5} max={12} step={0.5} format={(v) => `${v} pt`} /></Opt>
      </div>
    );
  return <p className="text-sm text-muted-foreground">Chọn một công cụ trên thanh công cụ, hoặc bấm vào đối tượng đã thêm để chỉnh.</p>;
}
