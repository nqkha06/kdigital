"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, Upload, XCircle } from "lucide-react";

import { cn } from "@/lib/utils";
import { uploadMedia, type UploadResult } from "./actions";

type Item = { name: string; status: "pending" | "uploading" | "done" | "error"; message?: string };

/** Kéo thả hoặc chọn nhiều ảnh; tải lần lượt từng ảnh để giữ giới hạn kích thước request. */
export function MediaUploader({ onUploaded, compact = false }: { onUploaded?: (asset: Extract<UploadResult, { ok: true }>["asset"]) => void; compact?: boolean }) {
  const router = useRouter();
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [items, setItems] = React.useState<Item[]>([]);
  const [dragging, setDragging] = React.useState(false);
  const busy = items.some((i) => i.status === "uploading" || i.status === "pending");

  async function handle(files: FileList | File[]) {
    const list = Array.from(files).slice(0, 20);
    if (list.length === 0) return;
    setItems(list.map((f) => ({ name: f.name, status: "pending" })));
    for (const [idx, file] of list.entries()) {
      setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, status: "uploading" } : it)));
      const fd = new FormData();
      fd.set("file", file);
      let result: UploadResult;
      try {
        result = await uploadMedia(fd);
      } catch {
        result = { ok: false, message: `“${file.name}” vượt quá giới hạn hoặc mất kết nối.` };
      }
      setItems((prev) => prev.map((it, i) => (i === idx ? { ...it, status: result.ok ? "done" : "error", message: result.ok ? undefined : result.message } : it)));
      if (result.ok) onUploaded?.(result.asset);
    }
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-3">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          void handle(e.dataTransfer.files);
        }}
        className={cn(
          "flex flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed px-6 text-center transition-colors",
          compact ? "py-6" : "py-10",
          dragging ? "border-primary bg-primary-soft/50" : "border-border-strong bg-surface",
        )}
      >
        <Upload className="size-6 text-muted-foreground" aria-hidden />
        <p className="text-sm text-heading">
          Kéo thả ảnh vào đây hoặc{" "}
          <button type="button" onClick={() => inputRef.current?.click()} disabled={busy} className="font-medium text-primary underline-offset-4 hover:underline">
            chọn từ máy
          </button>
        </p>
        <p className="text-xs text-muted-foreground">JPG, PNG, WebP, GIF, AVIF. Tối đa 5MB mỗi ảnh.</p>
        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
          multiple
          className="sr-only"
          onChange={(e) => {
            if (e.target.files) void handle(e.target.files);
            e.target.value = "";
          }}
        />
      </div>
      {items.length > 0 && (
        <ul className="flex flex-col gap-1.5 text-sm" aria-live="polite">
          {items.map((it, i) => (
            <li key={`${it.name}-${i}`} className="flex items-start gap-2">
              {it.status === "done" ? (
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
              ) : it.status === "error" ? (
                <XCircle className="mt-0.5 size-4 shrink-0 text-danger" aria-hidden />
              ) : (
                <Loader2 className={cn("mt-0.5 size-4 shrink-0 text-muted-foreground", it.status === "uploading" && "animate-spin")} aria-hidden />
              )}
              <span className={cn("min-w-0 break-words", it.status === "error" ? "text-danger" : "text-foreground")}>{it.message ?? it.name}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
