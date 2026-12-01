"use client";

import * as React from "react";
import { ImageIcon, Search, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Field, Input } from "@/components/ui/form-controls";
import { cn } from "@/lib/utils";
import { useFieldError } from "../content/form-kit";
import { listMedia } from "./actions";
import { MediaUploader } from "./uploader";

type Asset = { id: string; url: string; filename: string; alt?: string | null };

/** Hộp chọn ảnh từ thư viện (kèm tải ảnh mới). */
export function MediaPickerDialog({ open, onOpenChange, onPick }: { open: boolean; onOpenChange: (v: boolean) => void; onPick: (a: Asset) => void }) {
  const [q, setQ] = React.useState("");
  const [items, setItems] = React.useState<Asset[]>([]);
  const [loading, setLoading] = React.useState(false);

  const load = React.useCallback(async (query: string) => {
    setLoading(true);
    const res = await listMedia({ q: query });
    setItems(res.items);
    setLoading(false);
  }, []);

  React.useEffect(() => {
    if (!open) return;
    const t = window.setTimeout(() => void load(q), q ? 250 : 0);
    return () => window.clearTimeout(t);
  }, [open, q, load]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title="Chọn ảnh" description="Chọn ảnh có sẵn hoặc tải ảnh mới lên thư viện." className="max-w-3xl">
        <div className="flex flex-col gap-4">
          <MediaUploader compact onUploaded={(a) => setItems((prev) => [a, ...prev])} />
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
            <label htmlFor="media-q" className="sr-only">
              Tìm ảnh
            </label>
            <Input id="media-q" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm theo tên tệp hoặc mô tả…" className="pl-10" />
          </div>
          {loading && items.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">Đang tải…</p>
          ) : items.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">Chưa có ảnh nào. Tải ảnh lên ở khung phía trên.</p>
          ) : (
            <ul className="grid max-h-[50vh] grid-cols-3 gap-3 overflow-y-auto sm:grid-cols-4">
              {items.map((a) => (
                <li key={a.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onPick(a);
                      onOpenChange(false);
                    }}
                    className="group block w-full overflow-hidden rounded-md border border-border text-left hover:border-primary focus-visible:border-primary"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element -- ảnh xem trước trong admin, không cần tối ưu */}
                    <img src={a.url} alt={a.alt || a.filename} loading="lazy" className="aspect-square w-full bg-surface-2 object-cover" />
                    <span className="block truncate px-2 py-1.5 text-xs text-muted-foreground group-hover:text-heading">{a.filename}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** Trường URL ảnh + nút chọn từ thư viện + xem trước. Giá trị gửi lên là URL. */
export function ImageField({ name, label, defaultValue, hint }: { name: string; label: string; defaultValue?: string | null; hint?: string }) {
  const [value, setValue] = React.useState(defaultValue ?? "");
  const [open, setOpen] = React.useState(false);
  const error = useFieldError(name);
  const id = `f-${name}`;

  return (
    <Field label={label} htmlFor={id} hint={hint} error={error}>
      <div className="flex gap-3">
        <div className={cn("flex size-[4.5rem] shrink-0 items-center justify-center overflow-hidden rounded-md border border-border bg-surface-2", !value && "border-dashed")}>
          {value ? (
            // eslint-disable-next-line @next/next/no-img-element -- xem trước trong admin
            <img src={value} alt="" className="size-full object-cover" />
          ) : (
            <ImageIcon className="size-5 text-muted-foreground" aria-hidden />
          )}
        </div>
        <div className="flex flex-1 flex-col gap-2">
          <Input id={id} name={name} value={value} onChange={(e) => setValue(e.target.value)} placeholder="https://… hoặc /media/…" aria-invalid={!!error} />
          <div className="flex gap-2">
            <Button type="button" variant="secondary" size="sm" onClick={() => setOpen(true)}>
              Chọn từ thư viện
            </Button>
            {value && (
              <Button type="button" variant="ghost" size="sm" onClick={() => setValue("")}>
                <X aria-hidden />
                Bỏ ảnh
              </Button>
            )}
          </div>
        </div>
      </div>
      <MediaPickerDialog open={open} onOpenChange={setOpen} onPick={(a) => setValue(a.url)} />
    </Field>
  );
}

/** Danh sách nhiều ảnh (gallery) — gửi lên dưới dạng JSON trong một input ẩn. */
export function GalleryField({ name, label, defaultValue, hint }: { name: string; label: string; defaultValue: { url: string; alt: string }[]; hint?: string }) {
  const [items, setItems] = React.useState(defaultValue);
  const [open, setOpen] = React.useState(false);
  const error = useFieldError(name);

  const move = (i: number, d: -1 | 1) =>
    setItems((prev) => {
      const next = [...prev];
      const j = i + d;
      if (j < 0 || j >= next.length) return prev;
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-medium text-heading">{label}</p>
      {hint && <p className="text-[0.8125rem] text-muted-foreground">{hint}</p>}
      <input type="hidden" name={name} value={JSON.stringify(items)} />
      {items.length > 0 && (
        <ul className="flex flex-col gap-2">
          {items.map((img, i) => (
            <li key={`${img.url}-${i}`} className="flex items-center gap-3 rounded-md border border-border bg-background p-2">
              {/* eslint-disable-next-line @next/next/no-img-element -- xem trước trong admin */}
              <img src={img.url} alt="" className="size-14 shrink-0 rounded object-cover" />
              <Input
                aria-label={`Mô tả ảnh ${i + 1}`}
                value={img.alt}
                onChange={(e) => setItems((prev) => prev.map((x, k) => (k === i ? { ...x, alt: e.target.value } : x)))}
                placeholder="Mô tả ảnh (alt)"
                className="h-9 flex-1"
              />
              <div className="flex shrink-0 gap-1">
                <Button type="button" variant="ghost" size="sm" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Lên">
                  ↑
                </Button>
                <Button type="button" variant="ghost" size="sm" onClick={() => move(i, 1)} disabled={i === items.length - 1} aria-label="Xuống">
                  ↓
                </Button>
                <Button type="button" variant="ghost" size="sm" onClick={() => setItems((prev) => prev.filter((_, k) => k !== i))} aria-label="Bỏ ảnh">
                  <X aria-hidden />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <Button type="button" variant="secondary" size="sm" onClick={() => setOpen(true)} className="self-start">
        Thêm ảnh
      </Button>
      {error && <p className="text-[0.8125rem] text-danger">{error}</p>}
      <MediaPickerDialog open={open} onOpenChange={setOpen} onPick={(a) => setItems((prev) => [...prev, { url: a.url, alt: a.alt ?? "" }])} />
    </div>
  );
}
