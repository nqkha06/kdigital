import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/section";

/** Khối kêu gọi hành động cuối trang (nền navy). */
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
    <section aria-labelledby="cta-title" className="py-20 sm:py-28">
      <Container>
        <div className="grid gap-10 rounded-xl bg-navy px-7 py-12 sm:px-12 sm:py-16 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <h2 id="cta-title" className="text-h2 font-semibold text-white">
              {title}
            </h2>
            <p className="mt-5 max-w-[52ch] leading-relaxed text-navy-foreground/75">{body}</p>
          </div>
          <div className="flex flex-wrap gap-3 lg:col-span-5 lg:justify-end">
            <Button asChild size="lg" variant="inverse">
              <Link href={primary.href}>{primary.label}</Link>
            </Button>
            {secondary && (
              <Button asChild size="lg" variant="inverse-outline">
                <Link href={secondary.href}>{secondary.label}</Link>
              </Button>
            )}
          </div>
        </div>
      </Container>
    </section>
  );
}
