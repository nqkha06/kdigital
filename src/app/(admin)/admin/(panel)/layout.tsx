import { Suspense } from "react";

import { AdminShell, AdminShellSkeleton } from "@/features/admin/shell/admin-shell";

// Mọi trang admin đọc phiên đăng nhập theo request — không cần kiểm tra "instant navigation".
export const instant = false;

export default function AdminPanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<AdminShellSkeleton />}>
      <AdminShell>{children}</AdminShell>
    </Suspense>
  );
}
