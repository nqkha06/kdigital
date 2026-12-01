import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";

import { cn } from "@/lib/utils";
import { getFeaturedTemplates, type TemplateImageView } from "@/server/content/templates";

/**
 * Hero trang chủ — giữ nguyên thiết kế đã duyệt (nền xanh, hai ảnh chụp nghiêng).
 * Thông điệp chung, không gắn với mẫu nào; hai ảnh là ảnh đại diện của hai mẫu nổi bật đầu tiên
 * (đánh dấu "Nổi bật" và thứ tự trong Admin › Website mẫu). Đổi mẫu trưng bày không cần sửa code.
 */
export async function Hero() {
  const [primary, secondary] = await getFeaturedTemplates(2);
  const primaryShot = primary?.cover ?? null;
  const secondaryShot = secondary?.cover ?? null;

  return (
    <section aria-labelledby="hero-title" className="border-b border-border bg-[#f7f7f4] dark:bg-background">
      <div className="mx-auto w-full max-w-[1280px] px-5 sm:px-8 min-w-0 pt-10 pb-10 sm:pt-14 sm:pb-12 lg:pt-12 lg:pb-14">
        <p className="flex items-center gap-3 text-[11px] font-semibold uppercase tracking-[0.19em] text-heading sm:text-xs">
          <span className="size-2.5 shrink-0 rounded-full bg-primary" aria-hidden />
          KDigital · Thiết kế website
        </p>

        <div className="mt-8 grid min-w-0 gap-7 lg:mt-10 lg:grid-cols-[minmax(0,1.7fr)_minmax(280px,0.7fr)] lg:items-start lg:gap-12">
          <h1
            id="hero-title"
            className="min-w-0 font-display text-[clamp(2.75rem,5.6vw,5.75rem)] font-semibold leading-[0.99] tracking-[-0.055em] text-heading"
          >
            <span className="block">Website</span>{" "}
            <span className="block">chuyên nghiệp.</span>{" "}
            <span className="block text-primary">Dấu ấn riêng.</span>
          </h1>

          <div className="max-w-[34rem] pb-1 lg:max-w-none lg:pb-2">
            <p className="text-base leading-[1.75] text-muted-foreground sm:text-lg">
              Từ mẫu website sẵn có đến thiết kế riêng, KDigital giúp bạn tạo một không gian trực tuyến phù hợp với thương hiệu và khách hàng của mình.
            </p>
            <div className="mt-6 flex flex-wrap items-center gap-x-8 gap-y-5">
              <Link
                href="/templates"
                className="inline-flex min-h-14 items-center justify-center gap-7 rounded-full bg-primary px-7 text-base font-semibold text-primary-foreground transition-colors hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
              >
                Khám phá website mẫu <ArrowDownRight className="size-5" aria-hidden />
              </Link>
              <Link href="/quote" className="text-[15px] font-medium text-heading underline underline-offset-8 transition-colors hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary">
                Nhận báo giá
              </Link>
            </div>
          </div>
        </div>

        <div className="relative mt-10 h-[500px] overflow-hidden rounded-[18px] bg-[#2447f5] text-white sm:mt-12 sm:h-[520px] lg:mt-8 lg:h-[465px]">
          <div className="relative z-10 max-w-[270px] px-7 pt-8 sm:max-w-[330px] sm:px-10 sm:pt-10 lg:max-w-[470px] lg:px-14 lg:pt-12">
            <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-white/75 sm:text-xs">Website dành cho bạn</p>
            <p className="mt-8 font-display text-[clamp(2.3rem,4vw,3.6rem)] font-medium leading-[1.08] tracking-[-0.045em] sm:mt-10 lg:mt-12">
              Khởi đầu cho <span className="whitespace-nowrap">thương hiệu</span> <span className="whitespace-nowrap">của bạn.</span>
            </p>
            <p className="mt-5 text-sm leading-relaxed text-white/80 sm:text-base">Lựa chọn thiết kế phù hợp và đưa doanh nghiệp của bạn lên môi trường số.</p>
          </div>

          {primary && primaryShot && (
            <Link
              href={`/templates/${primary.slug}`}
              aria-label={`Xem mẫu website ${primary.name}`}
              className="absolute top-[310px] left-[5%] z-0 w-[114%] -rotate-[5deg] transition-transform hover:-rotate-[3deg] focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-white sm:top-[310px] sm:left-[27%] sm:w-[90%] lg:top-[90px] lg:left-[42%] lg:w-[66%]"
            >
              <BrowserFrame address={`${primary.name} · Website mẫu`} className="border-white/20 shadow-[0_16px_45px_rgba(8,15,32,0.22)]">
                <Shot image={primaryShot} alt={primaryShot.alt} sizes="(min-width: 1024px) 850px, (min-width: 640px) 90vw, 114vw" priority />
              </BrowserFrame>
            </Link>
          )}

          {secondary && secondaryShot && (
            <Link
              href={`/templates/${secondary.slug}`}
              aria-label={`Xem mẫu website ${secondary.name}`}
              className="absolute top-[390px] left-[55%] z-20 w-[74%] rotate-[7deg] transition-transform hover:rotate-[5deg] focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-white sm:top-[390px] sm:left-[62%] sm:w-[52%] lg:top-[295px] lg:left-[75%] lg:w-[37%]"
            >
              <BrowserFrame address={`${secondary.name} · Website mẫu`} className="border-white/20 shadow-[0_16px_45px_rgba(8,15,32,0.22)]">
                <Shot image={secondaryShot} alt={secondaryShot.alt} sizes="(min-width: 1024px) 480px, (min-width: 640px) 52vw, 74vw" />
              </BrowserFrame>
            </Link>
          )}
        </div>

        <div className="mt-5 flex flex-wrap items-start justify-between gap-x-8 gap-y-3 text-sm leading-relaxed text-muted-foreground">
          <p>Chọn một hướng thiết kế phù hợp, rồi điều chỉnh theo thương hiệu của bạn.</p>
          <Link href="/templates" className="inline-flex shrink-0 items-center gap-1 font-medium text-heading underline underline-offset-8 hover:text-primary">
            Xem tất cả website mẫu <ArrowUpRight className="size-4" aria-hidden />
          </Link>
        </div>
      </div>
    </section>
  );
}

function BrowserFrame({ address, children, className }: { address: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn("overflow-hidden rounded-[14px] border bg-surface dark:border-white/10", className)}>
      <div className="flex h-8 items-center gap-3 border-b px-3 border-border dark:border-white/10">
        <span className="flex gap-1.5" aria-hidden>
          <span className="size-2 rounded-full bg-[#e5e7eb] dark:bg-white/20" />
          <span className="size-2 rounded-full bg-[#e5e7eb] dark:bg-white/20" />
        </span>
        <span className="mx-auto truncate rounded-md bg-surface-2 px-3 py-0.5 text-[11px] text-muted-foreground dark:bg-white/5">{address}</span>
        <span className="w-6" aria-hidden />
      </div>
      {children}
    </div>
  );
}

function Shot({ image, alt, sizes, priority = false }: { image: TemplateImageView; alt: string; sizes: string; priority?: boolean }) {
  return (
    <div className="relative overflow-hidden bg-surface-2 aspect-[16/10]" style={{ ["--lp-scroll-duration" as string]: "6s" }}>
      <Image src={image.url} alt={alt} fill sizes={sizes} priority={priority} className="object-cover object-top" />
    </div>
  );
}
