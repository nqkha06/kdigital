import * as React from "react";

import { cn } from "@/lib/utils";

/**
 * Phần nhấn trong tiêu đề: đổi màu + vệt gạch chân vẽ dần khi tải trang.
 * Vệt gạch dùng background (không dùng ::after) để vẫn đúng khi tiêu đề xuống nhiều dòng.
 * `onDark`: dùng trên nền navy (chữ vàng, vệt xanh).
 */
export function Hl({ children, onDark = false, className }: { children: React.ReactNode; onDark?: boolean; className?: string }) {
  return <span className={cn("kd-hl", onDark ? "kd-hl-dark text-tone-amber-solid" : "text-primary", className)}>{children}</span>;
}

/**
 * Cho phép đánh dấu phần nhấn trong chuỗi bằng *dấu sao* — dùng cho nội dung lưu trong file/DB.
 * Ví dụ: "Website bán hàng *quản lý được* sản phẩm" → phần giữa hai dấu * được nhấn.
 */
export function withHighlight(text: string, opts?: { onDark?: boolean }) {
  const parts = text.split(/\*([^*]+)\*/g);
  if (parts.length === 1) return text;
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <Hl key={i} onDark={opts?.onDark}>
        {part}
      </Hl>
    ) : (
      <React.Fragment key={i}>{part}</React.Fragment>
    ),
  );
}

/** Bỏ dấu * để dùng chuỗi trong metadata / alt / aria. */
export function plainText(text: string) {
  return text.replace(/\*([^*]+)\*/g, "$1");
}
