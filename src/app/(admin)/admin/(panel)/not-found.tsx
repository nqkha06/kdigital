import Link from "next/link";

export default function AdminNotFound() {
  return (
    <div className="flex flex-col items-start gap-3 py-16">
      <p className="text-sm font-medium text-primary">Lỗi 404</p>
      <h1 className="text-2xl font-semibold tracking-[-0.02em]">Không tìm thấy mục này.</h1>
      <p className="text-muted-foreground">Có thể bản ghi đã bị xoá hoặc đường dẫn không đúng.</p>
      <Link href="/admin" className="text-sm font-medium text-primary hover:underline underline-offset-4">
        Về trang tổng quan
      </Link>
    </div>
  );
}
