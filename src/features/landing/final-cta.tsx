import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/section";
import { getSettings } from "@/server/content/settings";

/** Kêu gọi hành động cuối trang chủ, kèm kênh liên hệ trực tiếp nếu đã cấu hình trong Admin. */
export async function FinalCta() {
  const { contact } = await getSettings();
  const methods = [
    contact.phone && { label: "Điện thoại", value: contact.phone, href: `tel:${contact.phone.replace(/\s/g, "")}` },
    contact.zalo && { label: "Zalo", value: contact.zalo, href: `https://zalo.me/${contact.zalo.replace(/\D/g, "")}` },
    contact.email && { label: "Email", value: contact.email, href: `mailto:${contact.email}` },
  ].filter((m): m is { label: string; value: string; href: string } => Boolean(m));

  return (
    <section aria-labelledby="cta-title" className="border-t border-border bg-surface">
      <Container className="grid gap-10 py-16 sm:py-24 lg:grid-cols-12 lg:items-end lg:gap-10">
        <div className="lg:col-span-7">
          <h2 id="cta-title" className="max-w-[16ch] font-display text-display font-semibold text-heading">Có mẫu ưng ý, hoặc cần một thiết kế riêng?</h2>
          <p className="mt-5 max-w-[54ch] text-lede text-muted-foreground">Gửi tên mẫu bạn thích hoặc vài dòng mô tả nhu cầu. KDigital phản hồi với phạm vi, tiến độ và chi phí dự kiến.</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Button asChild size="lg"><Link href="/quote">Nhận báo giá <ArrowRight aria-hidden /></Link></Button>
            <Button asChild size="lg" variant="secondary"><Link href="/contact">Liên hệ tư vấn</Link></Button>
          </div>
        </div>
        {methods.length > 0 && (
          <dl className="grid gap-5 border-t border-heading pt-6 lg:col-span-4 lg:col-start-9">
            {methods.map((m) => (
              <div key={m.label}>
                <dt className="text-sm text-muted-foreground">{m.label}</dt>
                <dd className="mt-0.5 break-all text-lg font-semibold text-heading">
                  <a href={m.href} className="underline-offset-4 hover:underline">{m.value}</a>
                </dd>
              </div>
            ))}
          </dl>
        )}
      </Container>
    </section>
  );
}
