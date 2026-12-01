"use client";

import * as React from "react";

import { Button } from "@/components/ui/button";
import { Dropzone, Segmented, TextInput } from "../ui/kit";

type Tab = "draw" | "type" | "upload";

/** Tạo ảnh chữ ký (PNG nền trong suốt): vẽ, gõ hoặc tải ảnh. */
export function SignaturePad({ onDone, onCancel }: { onDone: (dataUrl: string, ratio: number) => void; onCancel: () => void }) {
  const [tab, setTab] = React.useState<Tab>("draw");
  const [color, setColor] = React.useState("#0b2a6f");
  const [typed, setTyped] = React.useState("");
  const [typedFont, setTypedFont] = React.useState<"cursive" | "serif" | "sans">("cursive");
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const drawing = React.useRef(false);
  const [hasInk, setHasInk] = React.useState(false);

  React.useEffect(() => {
    const c = canvasRef.current;
    if (!c || tab !== "draw") return;
    const dpr = window.devicePixelRatio || 1;
    const rect = c.getBoundingClientRect();
    c.width = rect.width * dpr;
    c.height = rect.height * dpr;
    const ctx = c.getContext("2d")!;
    ctx.scale(dpr, dpr);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = 2.6;
    setHasInk(false);
  }, [tab]);

  const point = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  /** Cắt sát vùng có nét để chữ ký không thừa khoảng trắng. */
  const trimmed = (c: HTMLCanvasElement) => {
    const ctx = c.getContext("2d")!;
    const { data, width, height } = ctx.getImageData(0, 0, c.width, c.height);
    let x0 = width, y0 = height, x1 = 0, y1 = 0;
    for (let y = 0; y < height; y++)
      for (let x = 0; x < width; x++)
        if (data[(y * width + x) * 4 + 3] > 8) {
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
        }
    if (x1 <= x0 || y1 <= y0) return null;
    const pad = 6;
    const out = document.createElement("canvas");
    out.width = x1 - x0 + pad * 2;
    out.height = y1 - y0 + pad * 2;
    out.getContext("2d")!.drawImage(c, x0 - pad, y0 - pad, out.width, out.height, 0, 0, out.width, out.height);
    return out;
  };

  const finish = async (file?: File) => {
    if (tab === "upload" && file) {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.src = url;
      await img.decode();
      const c = document.createElement("canvas");
      c.width = img.naturalWidth;
      c.height = img.naturalHeight;
      c.getContext("2d")!.drawImage(img, 0, 0);
      URL.revokeObjectURL(url);
      onDone(c.toDataURL("image/png"), c.height / c.width);
      return;
    }
    let src: HTMLCanvasElement | null = null;
    if (tab === "draw" && canvasRef.current) src = trimmed(canvasRef.current);
    if (tab === "type" && typed.trim()) {
      const c = document.createElement("canvas");
      c.width = 1400;
      c.height = 300;
      const ctx = c.getContext("2d")!;
      const family = typedFont === "cursive" ? '"Segoe Script","Brush Script MT","Snell Roundhand",cursive' : typedFont === "serif" ? "Georgia,serif" : "system-ui,sans-serif";
      ctx.font = `${typedFont === "cursive" ? "italic " : ""}120px ${family}`;
      ctx.fillStyle = color;
      ctx.textBaseline = "middle";
      ctx.fillText(typed.trim(), 20, 150);
      src = trimmed(c);
    }
    if (!src) return;
    onDone(src.toDataURL("image/png"), src.height / src.width);
  };

  return (
    <div className="flex flex-col gap-4">
      <Segmented label="Cách tạo chữ ký" value={tab} onChange={setTab} options={[{ value: "draw", label: "Vẽ" }, { value: "type", label: "Gõ" }, { value: "upload", label: "Tải ảnh" }]} />
      {tab !== "upload" && (
        <div className="flex items-center gap-2 text-sm">
          <span className="text-muted-foreground">Màu mực</span>
          {["#0b2a6f", "#111111", "#1f6f3a"].map((c) => (
            <button key={c} type="button" aria-label={`Màu ${c}`} onClick={() => setColor(c)} className={`size-6 rounded-full border-2 ${color === c ? "border-primary" : "border-transparent"}`} style={{ background: c }} />
          ))}
        </div>
      )}
      {tab === "draw" && (
        <div>
          <canvas
            ref={canvasRef}
            className="h-44 w-full touch-none rounded-xl border border-border-strong bg-white"
            aria-label="Vùng vẽ chữ ký"
            onPointerDown={(e) => {
              drawing.current = true;
              e.currentTarget.setPointerCapture(e.pointerId);
              const ctx = e.currentTarget.getContext("2d")!;
              ctx.strokeStyle = color;
              const p = point(e);
              ctx.beginPath();
              ctx.moveTo(p.x, p.y);
            }}
            onPointerMove={(e) => {
              if (!drawing.current) return;
              const ctx = e.currentTarget.getContext("2d")!;
              const p = point(e);
              ctx.lineTo(p.x, p.y);
              ctx.stroke();
              setHasInk(true);
            }}
            onPointerUp={() => (drawing.current = false)}
          />
          <button
            type="button"
            className="mt-2 text-sm text-muted-foreground hover:text-heading"
            onClick={() => {
              const c = canvasRef.current;
              if (!c) return;
              c.getContext("2d")!.clearRect(0, 0, c.width, c.height);
              setHasInk(false);
            }}
          >
            Xoá và vẽ lại
          </button>
        </div>
      )}
      {tab === "type" && (
        <div className="flex flex-col gap-3">
          <TextInput value={typed} onChange={setTyped} placeholder="Họ và tên" />
          <Segmented label="Kiểu chữ" value={typedFont} onChange={setTypedFont} options={[{ value: "cursive", label: "Viết tay" }, { value: "serif", label: "Có chân" }, { value: "sans", label: "Không chân" }]} />
        </div>
      )}
      {tab === "upload" && <Dropzone accept=".png,.jpg,.jpeg,.webp" compact onFiles={(f) => finish(f[0])} label="Chọn ảnh chữ ký" hint="Ảnh PNG nền trong suốt cho kết quả đẹp nhất" />}
      <div className="flex justify-end gap-2">
        <Button variant="secondary" onClick={onCancel}>
          Huỷ
        </Button>
        {tab !== "upload" && (
          <Button onClick={() => finish()} disabled={tab === "draw" ? !hasInk : !typed.trim()}>
            Dùng chữ ký này
          </Button>
        )}
      </div>
    </div>
  );
}
