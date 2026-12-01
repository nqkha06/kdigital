"use client";

import * as React from "react";

import { Field, Input, Textarea } from "@/components/ui/form-controls";
import { cn } from "@/lib/utils";

/**
 * Xem trước kết quả tìm kiếm và kiểm tra độ dài tiêu đề/mô tả.
 * Google cắt theo độ rộng hiển thị (~580px cho tiêu đề, ~920px cho mô tả trên desktop);
 * công cụ đo bằng chính font hiển thị trên canvas để ước lượng sát hơn đếm ký tự.
 */
const TITLE_PX = 580;
const DESC_PX = 920;

export function SeoPreview() {
  const [title, setTitle] = React.useState("Thiết kế website doanh nghiệp | KDigital");
  const [description, setDescription] = React.useState(
    "Thiết kế website doanh nghiệp giao diện riêng, trang quản trị nội dung, chuẩn SEO kỹ thuật và tối ưu tốc độ trên di động.",
  );
  const [url, setUrl] = React.useState("https://kdigital.vn/services/website-design");

  const titleWidth = useTextWidth(title, "20px Arial");
  const descWidth = useTextWidth(description, "14px Arial");

  let host = "kdigital.vn";
  let path = "";
  try {
    const u = new URL(url);
    host = u.hostname;
    path = u.pathname.split("/").filter(Boolean).join(" › ");
  } catch {}

  return (
    <div className="grid gap-10 lg:grid-cols-12">
      <div className="flex flex-col gap-5 lg:col-span-6">
        <Field label="Tiêu đề trang (title)" htmlFor="seo-title" required>
          <Input id="seo-title" value={title} onChange={(e) => setTitle(e.target.value)} />
        </Field>
        <Meter label="Tiêu đề" chars={title.length} width={titleWidth} max={TITLE_PX} idealChars={[30, 60]} />

        <Field label="Mô tả (meta description)" htmlFor="seo-desc" required>
          <Textarea id="seo-desc" value={description} onChange={(e) => setDescription(e.target.value)} className="min-h-28" />
        </Field>
        <Meter label="Mô tả" chars={description.length} width={descWidth} max={DESC_PX} idealChars={[70, 160]} />

        <Field label="Đường dẫn" htmlFor="seo-url">
          <Input id="seo-url" type="url" value={url} onChange={(e) => setUrl(e.target.value)} />
        </Field>
      </div>

      <div className="lg:col-span-6">
        <div className="rounded-xl border border-border bg-white p-6 text-[#202124] lg:sticky lg:top-24" aria-label="Xem trước kết quả tìm kiếm">
          <p className="mb-4 text-xs font-medium text-[#5f6368]">Xem trước trên máy tính</p>
          <div className="flex items-center gap-3">
            <span className="flex size-7 items-center justify-center rounded-full bg-[#f1f3f4] text-xs font-semibold text-[#5f6368]">{host.charAt(0).toUpperCase()}</span>
            <div className="min-w-0 leading-tight">
              <p className="truncate text-sm">{host}</p>
              <p className="truncate text-xs text-[#4d5156]">
                {host}
                {path && ` › ${path}`}
              </p>
            </div>
          </div>
          <p className="mt-2 text-xl leading-snug text-[#1a0dab]" style={{ fontFamily: "Arial, sans-serif" }}>
            {truncateToWidth(title || "Tiêu đề trang", TITLE_PX, "20px Arial")}
          </p>
          <p className="mt-1 text-sm leading-[1.58] text-[#4d5156]" style={{ fontFamily: "Arial, sans-serif" }}>
            {truncateToWidth(description || "Mô tả trang sẽ hiển thị ở đây.", DESC_PX, "14px Arial")}
          </p>
          <p className="mt-5 text-xs text-[#5f6368]">
            Google có thể tự viết lại tiêu đề hoặc mô tả nếu thấy nội dung khác phù hợp hơn với từ khoá tìm kiếm.
          </p>
        </div>
      </div>
    </div>
  );
}

function Meter({ label, chars, width, max, idealChars }: { label: string; chars: number; width: number; max: number; idealChars: [number, number] }) {
  const ratio = Math.min(width / max, 1.2);
  const over = width > max;
  const short = chars > 0 && chars < idealChars[0];
  const tone = over ? "bg-danger" : short ? "bg-tone-amber-solid" : "bg-success";
  const message = over
    ? `${label} dài quá khung hiển thị, phần cuối sẽ bị cắt.`
    : short
      ? `${label} hơi ngắn — nên khoảng ${idealChars[0]}–${idealChars[1]} ký tự.`
      : chars === 0
        ? `Chưa có ${label.toLowerCase()}.`
        : `${label} vừa khung hiển thị.`;
  return (
    <div className="-mt-2 flex flex-col gap-1.5">
      <div className="h-1.5 overflow-hidden rounded-full bg-surface-2" aria-hidden>
        <div className={cn("h-full rounded-full transition-[width]", tone)} style={{ width: `${Math.min(ratio, 1) * 100}%` }} />
      </div>
      <p className={cn("text-[0.8125rem]", over ? "text-danger" : "text-muted-foreground")} aria-live="polite">
        {chars} ký tự, khoảng {Math.round(width)}/{max}px. {message}
      </p>
    </div>
  );
}

let canvas: HTMLCanvasElement | null = null;
function measure(text: string, font: string) {
  if (typeof document === "undefined") return text.length * 8;
  canvas ??= document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) return text.length * 8;
  ctx.font = font;
  return ctx.measureText(text).width;
}

function useTextWidth(text: string, font: string) {
  return React.useSyncExternalStore(
    () => () => {},
    () => measure(text, font),
    () => text.length * 8,
  );
}

function truncateToWidth(text: string, max: number, font: string) {
  if (typeof document === "undefined" || measure(text, font) <= max) return text;
  let lo = 0;
  let hi = text.length;
  while (lo < hi) {
    const mid = Math.ceil((lo + hi) / 2);
    if (measure(text.slice(0, mid) + " …", font) <= max) lo = mid;
    else hi = mid - 1;
  }
  return text.slice(0, lo).trimEnd() + " …";
}
