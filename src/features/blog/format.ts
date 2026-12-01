/** Ngày theo múi giờ Việt Nam, dạng 18/11/2026 — cố định để server và client giống nhau. */
export function formatDateVN(date: Date) {
  return new Intl.DateTimeFormat("vi-VN", { timeZone: "Asia/Ho_Chi_Minh", day: "2-digit", month: "2-digit", year: "numeric" }).format(date);
}
