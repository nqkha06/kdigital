import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/section";

/** Khối kêu gọi hành động cuối trang: một dòng tiêu đề, một câu giải thích, tối đa hai nút. Nằm ngay trên footer. */
export function CtaBand({
  title = "Kể cho chúng tôi nghe về dự án của bạn",
  body = "Chỉ cần vài dòng mô tả: bạn kinh doanh gì, cần website để làm gì và dự kiến khi nào ra mắt. Chúng tôi phản hồi kèm đề xuất phạm vi và chi phí tham khảo.",
  primary = { label: "Nhận tư vấn", href: "/contact" },
  secondary = { label: "Yêu cầu báo giá", href: "/quote" },
}: {
  title?: string;
  body?: string;
  primary?: { label: string; href: string };
  secondary?: { label: string; href: string } | null;
}) {
  return (
    <section aria-labelledby="cta-title" className="border-t border-border bg-surface">
      <Container className="grid gap-8 py-14 sm:py-20 lg:grid-cols-12 lg:items-end lg:gap-10">
        <div className="lg:col-span-8">
          <h2 id="cta-title" className="max-w-[20ch] font-display text-h2 font-semibold text-heading">
            {title}
          </h2>
          <p className="mt-4 max-w-[58ch] leading-relaxed text-muted-foreground">{body}</p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row lg:col-span-4 lg:justify-end">
          <Button asChild size="lg">
            <Link href={primary.href}>
              {primary.label} <ArrowRight aria-hidden />
            </Link>
          </Button>
          {secondary && (
            <Button asChild size="lg" variant="secondary">
              <Link href={secondary.href}>{secondary.label}</Link>
            </Button>
          )}
        </div>
      </Container>
    </section>
  );
}
