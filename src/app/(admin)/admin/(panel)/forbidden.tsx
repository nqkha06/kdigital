import Link from "next/link";

/** 403 bên trong khung admin — giữ sidebar để người dùng chuyển sang mục khác. */
export default function AdminForbidden() {
  return (
    <div className="flex flex-col items-start gap-3 py-16">
      <p className="text-sm font-medium text-danger">Lỗi 403</p>
      <h1 className="text-2xl font-semibold tracking-[-0.02em]">Bạn không có quyền truy cập mục này.</h1>
      <p className="max-w-[52ch] text-muted-foreground">
        Vai trò hiện tại của bạn không bao gồm chức năng này. Liên hệ quản trị viên nếu bạn cần được cấp quyền.
      </p>
      <Link href="/admin" className="text-sm font-medium text-primary hover:underline underline-offset-4">
        Về trang tổng quan
      </Link>
    </div>
  );
}
