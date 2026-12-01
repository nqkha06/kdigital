import Link from "next/link";

import { Button } from "@/components/ui/button";

export default function Forbidden() {
  return (
    <div className="flex min-h-[60vh] flex-col items-start justify-center gap-4 px-6 py-16 sm:px-12">
      <p className="text-sm font-medium text-danger">Lỗi 403</p>
      <h1 className="text-2xl font-semibold tracking-[-0.02em]">Bạn không có quyền truy cập mục này.</h1>
      <p className="max-w-[52ch] text-muted-foreground">
        Vai trò hiện tại của bạn không bao gồm chức năng này. Liên hệ quản trị viên nếu bạn cần được cấp quyền.
      </p>
      <Button asChild variant="secondary">
        <Link href="/admin">Về trang tổng quan</Link>
      </Button>
    </div>
  );
}
