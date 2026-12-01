import { Hl } from "@/components/ui/highlight";
import type { Metadata } from "next";
import Link from "next/link";
import { Clock, Mail, MapPin, Phone } from "lucide-react";

import { Container, Section } from "@/components/ui/section";
import { PageHeader } from "@/components/marketing/page-header";
import { getSettings } from "@/server/content/settings";
import { ContactForm } from "@/features/leads/contact-form";

export const metadata: Metadata = {
  title: "Liên hệ",
  description: "Liên hệ KDigital để được tư vấn thiết kế website, landing page, website bán hàng hoặc ứng dụng web.",
  alternates: { canonical: "/contact" },
};

export default async function ContactPage() {
  const { contact } = await getSettings();
  const items = [
    contact.email && { icon: Mail, label: "Email", value: contact.email, href: `mailto:${contact.email}` },
    contact.phone && { icon: Phone, label: "Điện thoại", value: contact.phone, href: `tel:${contact.phone.replace(/\s/g, "")}` },
    contact.zalo && { icon: Phone, label: "Zalo", value: contact.zalo, href: `https://zalo.me/${contact.zalo.replace(/\D/g, "")}` },
    contact.address && { icon: MapPin, label: "Địa chỉ", value: contact.address, href: null },
    contact.workingHours && { icon: Clock, label: "Giờ làm việc", value: contact.workingHours, href: null },
  ].filter(Boolean) as { icon: typeof Mail; label: string; value: string; href: string | null }[];

  return (
    <>
      <PageHeader
        crumbs={[{ label: "Liên hệ", href: "/contact" }]}
        title={<>Trao đổi với <Hl>KDigital</Hl></>}
        lede="Mô tả ngắn nhu cầu của bạn. Chúng tôi phản hồi trong vòng 1 ngày làm việc, kèm câu hỏi để hiểu rõ hơn trước khi đề xuất."
      />
      <Section className="pt-14 sm:pt-16">
        <Container className="grid gap-14 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <ContactForm />
          </div>
          <aside className="flex flex-col gap-8 lg:col-span-4 lg:col-start-9">
            {items.length > 0 && (
              <ul className="flex flex-col divide-y divide-border border-y border-border">
                {items.map((i) => (
                  <li key={i.label} className="flex items-start gap-4 py-5">
                    <i.icon className="mt-0.5 size-5 shrink-0 text-muted-foreground" aria-hidden />
                    <div>
                      <p className="text-sm text-muted-foreground">{i.label}</p>
                      {i.href ? (
                        <a href={i.href} className="mt-0.5 block font-medium text-heading hover:text-primary">
                          {i.value}
                        </a>
                      ) : (
                        <p className="mt-0.5 font-medium text-heading">{i.value}</p>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
            <div className="rounded-xl border border-border bg-surface p-6">
              <h2 className="font-semibold">Đã biết mình cần gì?</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Dùng công cụ báo giá để chọn loại website, chức năng và xem thời gian thực hiện dự kiến.
              </p>
              <Link href="/quote" className="mt-4 inline-block text-sm font-medium text-primary underline-offset-4 hover:underline">
                Mở công cụ báo giá
              </Link>
            </div>
          </aside>
        </Container>
      </Section>
    </>
  );
}
