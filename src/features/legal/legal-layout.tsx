import type { ReactNode } from "react";
import Link from "next/link";

import { Container, Section } from "@/components/ui/section";
import { PageHeader } from "@/components/marketing/page-header";
import { getSettings } from "@/server/content/settings";

/** Ngày cập nhật nội dung pháp lý. Sửa khi thay đổi nội dung. */
export const LEGAL_UPDATED_AT = "2026-11-21";

function formatDate(iso: string) {
  return new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(iso));
}

export async function LegalLayout({
  title,
  path,
  label,
  lede,
  toc,
  children,
}: {
  title: ReactNode;
  path: string;
  label: string;
  lede: string;
  toc: { id: string; label: string }[];
  children: ReactNode;
}) {
  const { contact } = await getSettings();
  return (
    <>
      <PageHeader crumbs={[{ label, href: path }]} title={title} lede={lede} />
      <Section className="pt-12 sm:pt-14">
        <Container className="grid gap-12 lg:grid-cols-12">
          <aside className="lg:col-span-3">
            <div className="lg:sticky lg:top-24">
              <p className="text-sm text-muted-foreground">
                Cập nhật lần cuối: <time dateTime={LEGAL_UPDATED_AT} className="font-medium text-foreground">{formatDate(LEGAL_UPDATED_AT)}</time>
              </p>
              <nav aria-label="Mục lục" className="mt-6 hidden lg:block">
                <ol className="space-y-2 border-l border-border text-sm">
                  {toc.map((t) => (
                    <li key={t.id}>
                      <a href={`#${t.id}`} className="-ml-px block border-l border-transparent py-0.5 pl-4 text-muted-foreground hover:border-foreground hover:text-foreground">
                        {t.label}
                      </a>
                    </li>
                  ))}
                </ol>
              </nav>
            </div>
          </aside>
          <article className="kd-prose max-w-3xl lg:col-span-8 lg:col-start-5 [&_h2]:scroll-mt-24">
            {children}
            <h2 id="lien-he">Liên hệ</h2>
            <p>Mọi câu hỏi về trang này, hoặc yêu cầu xem, sửa, xoá dữ liệu của bạn, vui lòng gửi cho chúng tôi qua:</p>
            <ul>
              {contact.email && (
                <li>
                  Email: <a href={`mailto:${contact.email}`}>{contact.email}</a>
                </li>
              )}
              {contact.phone && <li>Điện thoại: {contact.phone}</li>}
              {contact.address && <li>Địa chỉ: {contact.address}</li>}
              <li>
                Hoặc biểu mẫu tại trang <Link href="/contact">Liên hệ</Link>.
              </li>
            </ul>
          </article>
        </Container>
      </Section>
    </>
  );
}
