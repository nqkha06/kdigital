import Link from "next/link";
import { ArrowRight, Mail, MessageCircle, Phone } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { getSettings } from "@/server/content/settings";
import { LpContainer, LpHeading } from "./primitives";

export async function FinalCta() {
  const { contact } = await getSettings();
  const contactMethods = [
    contact.phone && { label: "Hotline", value: contact.phone, href: `tel:${contact.phone.replace(/\s/g, "")}`, icon: Phone },
    contact.zalo && { label: "Zalo", value: contact.zalo, href: `https://zalo.me/${contact.zalo.replace(/\D/g, "")}`, icon: MessageCircle },
    contact.email && { label: "Email", value: contact.email, href: `mailto:${contact.email}`, icon: Mail },
  ].filter((method): method is { label: string; value: string; href: string; icon: typeof Phone } => Boolean(method));
  const showContactColumn = contactMethods.length > 1;

  return (
    <section aria-labelledby="cta-title" className="border-t border-border bg-surface py-20 sm:py-28">
      <LpContainer>
        <div className={cn(
          "grid gap-10 rounded-[24px] border border-white/10 bg-navy px-6 py-9 text-white sm:px-10 sm:py-12 lg:px-14 lg:py-16",
          showContactColumn && "lg:grid-cols-[minmax(0,1fr)_minmax(260px,0.42fr)] lg:gap-16",
        )}>
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#b5c3ff]">Bắt đầu cùng KDigital</p>
            <LpHeading id="cta-title" className="mt-4 max-w-[16ch] text-[clamp(2.3rem,4vw,4rem)] text-white">Kể chúng tôi nghe ý tưởng của bạn.</LpHeading>
            <p className="mt-5 max-w-[58ch] leading-relaxed text-white/75">
              Chọn một website mẫu bạn thích hoặc chia sẻ điều bạn đang cần. KDigital sẽ cùng bạn xác định hướng thiết kế và phạm vi phù hợp.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <Button asChild size="lg" className="h-12 w-full rounded-full px-6 sm:w-auto">
                <Link href="/quote">Nhận báo giá <ArrowRight aria-hidden /></Link>
              </Button>
              <Button asChild size="lg" variant="inverse-outline" className="h-12 w-full rounded-full px-6 sm:w-auto">
                <Link href="/contact">Liên hệ tư vấn</Link>
              </Button>
            </div>
          </div>

          {contactMethods.length > 0 && (
            <div className={cn(
              "min-w-0 border-t border-white/15 pt-7",
              showContactColumn ? "lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0" : "lg:flex lg:items-center lg:gap-8 lg:pt-6",
            )}>
              <p className="text-sm font-semibold text-white">Liên hệ trực tiếp</p>
              <ul className={cn("mt-4 flex flex-col gap-4", !showContactColumn && "lg:mt-0 lg:flex-row")}>
                {contactMethods.map((method) => {
                  const Icon = method.icon;
                  return (
                    <li key={method.label}>
                      <a href={method.href} className="group inline-flex max-w-full items-start gap-3 text-sm text-white/80 hover:text-white">
                        <Icon className="mt-0.5 size-4 shrink-0 text-[#b5c3ff]" aria-hidden />
                        <span className="min-w-0">
                          <span className="block text-xs text-white/55">{method.label}</span>
                          <span className="mt-0.5 block break-all font-medium group-hover:underline">{method.value}</span>
                        </span>
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
        </div>
      </LpContainer>
    </section>
  );
}
