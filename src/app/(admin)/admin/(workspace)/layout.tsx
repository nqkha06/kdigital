import { Suspense } from "react";

// Không gian làm việc toàn màn hình (không có thanh điều hướng admin). Đọc phiên theo request.
export const instant = false;

export default function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={<div className="h-dvh animate-pulse bg-background" aria-busy="true" />}>{children}</Suspense>;
}
