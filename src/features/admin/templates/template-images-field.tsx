"use client";

import * as React from "react";
import Image from "next/image";
import { ArrowDown, ArrowUp, ImagePlus, Link2, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/form-controls";
import { useFieldError } from "../content/form-kit";
import { MediaPickerDialog } from "../media/media-picker";

export type TemplateImageInput = {
  url: string;
  alt: string;
  label: string;
  kind: "COVER" | "FULL_PAGE" | "SCREEN";
  device: "DESKTOP" | "MOBILE";
};

const kindOptions = [
  { value: "COVER", label: "Ảnh đại diện" },
  { value: "SCREEN", label: "Trang / khối" },
  { value: "FULL_PAGE", label: "Toàn trang" },
];
const deviceOptions = [
  { value: "DESKTOP", label: "Desktop" },
  { value: "MOBILE", label: "Mobile" },
];

/**
 * Quản lý ảnh của website mẫu: mỗi ảnh có loại (đại diện / trang / toàn trang), thiết bị, nhãn và mô tả.
 * Thứ tự trong danh sách là thứ tự hiển thị ở trình xem. Gửi lên dưới dạng JSON trong input ẩn.
 */
export function TemplateImagesField({ name, defaultValue }: { name: string; defaultValue: TemplateImageInput[] }) {
  const [items, setItems] = React.useState(defaultValue);
  const [pickerOpen, setPickerOpen] = React.useState(false);
  const [manualUrl, setManualUrl] = React.useState("");
  const error = useFieldError(name);

  const update = (i: number, patch: Partial<TemplateImageInput>) => setItems((prev) => prev.map((x, k) => (k === i ? { ...x, ...patch } : x)));
  const move = (i: number, d: -1 | 1) =>
    setItems((prev) => {
      const j = i + d;
      if (j < 0 || j >= prev.length) return prev;
      const next = [...prev];
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });
  const add = (url: string, alt = "") => {
    setItems((prev) => {
      const hasCover = prev.some((x) => x.kind === "COVER" && x.device === "DESKTOP");
      return [...prev, { url, alt, label: hasCover ? "" : "Trang chủ", kind: hasCover ? "SCREEN" : "COVER", device: "DESKTOP" }];
    });
  };

  const summary = {
    desktopCover: items.some((x) => x.kind === "COVER" && x.device === "DESKTOP"),
    mobileCover: items.some((x) => x.kind === "COVER" && x.device === "MOBILE"),
  };

  return (
    <div className="flex flex-col gap-3">
      <input type="hidden" name={name} value={JSON.stringify(items)} />
      <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[0.8125rem]">
        <li className={summary.desktopCover ? "text-success" : "text-danger"}>{summary.desktopCover ? "✓ Có ảnh đại diện desktop" : "Thiếu ảnh đại diện desktop (dùng cho thẻ mẫu)"}</li>
        <li className={summary.mobileCover ? "text-success" : "text-muted-foreground"}>{summary.mobileCover ? "✓ Có ảnh đại diện mobile" : "Chưa có ảnh đại diện mobile (không bắt buộc)"}</li>
      </ul>

      {items.length > 0 && (
        <ul className="flex flex-col gap-2">
          {items.map((img, i) => (
            <li key={`${img.url}-${i}`} className="grid gap-3 rounded-md border border-border bg-background p-3 sm:grid-cols-[88px_minmax(0,1fr)_auto]">
              <Image src={img.url} alt="" unoptimized width={img.device === "MOBILE" ? 56 : 88} height={img.device === "MOBILE" ? 120 : 56} className={`rounded border border-border bg-surface-2 object-cover object-top ${img.device === "MOBILE" ? "h-[120px] w-[56px]" : "h-[56px] w-[88px]"}`} />
              <div className="grid min-w-0 gap-2 sm:grid-cols-2">
                <p className="truncate text-xs text-muted-foreground sm:col-span-2" title={img.url}>{img.url}</p>
                <Select aria-label={`Loại ảnh ${i + 1}`} value={img.kind} onChange={(e) => update(i, { kind: e.target.value as TemplateImageInput["kind"] })} className="h-9 text-sm">
                  {kindOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </Select>
                <Select aria-label={`Thiết bị ảnh ${i + 1}`} value={img.device} onChange={(e) => update(i, { device: e.target.value as TemplateImageInput["device"] })} className="h-9 text-sm">
                  {deviceOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </Select>
                <Input aria-label={`Nhãn ảnh ${i + 1}`} value={img.label} onChange={(e) => update(i, { label: e.target.value })} placeholder="Nhãn, ví dụ: Chi tiết sản phẩm" maxLength={80} className="h-9 text-sm" />
                <Input aria-label={`Mô tả ảnh ${i + 1}`} value={img.alt} onChange={(e) => update(i, { alt: e.target.value })} placeholder="Mô tả ảnh (alt)" maxLength={200} className="h-9 text-sm" />
              </div>
              <div className="flex gap-1 sm:flex-col">
                <Button type="button" variant="ghost" size="icon" className="size-8" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Đưa ảnh ${i + 1} lên`}><ArrowUp aria-hidden /></Button>
                <Button type="button" variant="ghost" size="icon" className="size-8" onClick={() => move(i, 1)} disabled={i === items.length - 1} aria-label={`Đưa ảnh ${i + 1} xuống`}><ArrowDown aria-hidden /></Button>
                <Button type="button" variant="ghost" size="icon" className="size-8" onClick={() => setItems((prev) => prev.filter((_, k) => k !== i))} aria-label={`Bỏ ảnh ${i + 1}`}><X aria-hidden /></Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <Button type="button" variant="secondary" size="sm" onClick={() => setPickerOpen(true)}>
          <ImagePlus aria-hidden /> Chọn từ thư viện
        </Button>
        <div className="flex flex-1 gap-2">
          <Input
            aria-label="Đường dẫn ảnh"
            value={manualUrl}
            onChange={(e) => setManualUrl(e.target.value)}
            placeholder="/templates/ten-mau/anh.webp hoặc https://…"
            className="h-9 text-sm"
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                if (manualUrl.trim()) { add(manualUrl.trim()); setManualUrl(""); }
              }
            }}
          />
          <Button type="button" variant="secondary" size="sm" disabled={!manualUrl.trim()} onClick={() => { add(manualUrl.trim()); setManualUrl(""); }}>
            <Link2 aria-hidden /> Thêm
          </Button>
        </div>
      </div>
      {error && <p className="text-[0.8125rem] text-danger">{error}</p>}
      <MediaPickerDialog open={pickerOpen} onOpenChange={setPickerOpen} onPick={(a) => add(a.url, a.alt ?? "")} />
    </div>
  );
}
