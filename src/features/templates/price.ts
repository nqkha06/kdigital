import { formatVnd } from "@/lib/utils";

/** Nhãn giá thống nhất cho mọi nơi hiển thị mẫu. */
export function templatePriceLabel(priceFrom: number | null, mode: "short" | "long" = "short") {
  if (priceFrom === null) return mode === "short" ? "Báo giá riêng" : "Báo giá theo phạm vi triển khai";
  return mode === "short" ? `Từ ${formatVnd(priceFrom)}` : `Giá triển khai từ ${formatVnd(priceFrom)}`;
}
