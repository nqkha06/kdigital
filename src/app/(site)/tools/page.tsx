import type { Metadata } from "next";

import { LpContainer } from "@/features/landing/primitives";
import { Breadcrumbs } from "@/components/marketing/page-header";
import { tools } from "@/features/pdf-tools/catalog";
import { ToolsDirectory } from "@/features/pdf-tools/ui/directory";

export const metadata: Metadata = {
  title: "Công cụ PDF miễn phí",
  description: "Ghép, tách, nén, chỉnh sửa, ký, bảo vệ PDF; chuyển Word, Excel, ảnh sang PDF và ngược lại. Miễn phí, không cần đăng ký, nhiều công cụ chạy ngay trên trình duyệt.",
  alternates: { canonical: "/tools" },
};

export default function ToolsPage() {
  const ready = tools.filter((t) => t.status === "ready");
  const browser = ready.filter((t) => t.engine === "browser").length;
  return (
    <LpContainer className="pb-24 pt-10 sm:pt-14">
      <Breadcrumbs items={[{ label: "Công cụ", href: "/tools" }]} />
      <div className="mt-6 grid gap-6 lg:grid-cols-12 lg:items-end">
        <h1 className="font-display text-[clamp(2.25rem,1.4rem+3.4vw,4rem)] font-semibold leading-[1.02] tracking-[-0.04em] lg:col-span-8">
          Công cụ PDF miễn phí.
        </h1>
        <p className="leading-relaxed text-muted-foreground lg:col-span-4">
          {ready.length} công cụ dùng được ngay, không cần đăng ký. {browser} công cụ chạy hoàn toàn trên trình duyệt nên file không rời máy bạn; số còn lại xử lý trên máy chủ KDigital và xoá file ngay khi xong.
        </p>
      </div>
      <div className="mt-10">
        <ToolsDirectory />
      </div>
    </LpContainer>
  );
}
