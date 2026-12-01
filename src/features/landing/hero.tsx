import Link from "next/link";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";

import { nepWear, oakHome } from "@/content/upcoming-templates";
import { BrowserFrame, LpContainer, Shot } from "./primitives";

export function Hero() {
  return (
    <section aria-labelledby="hero-title" className="border-b border-border bg-[#f7f7f4] dark:bg-background">
      <LpContainer className="min-w-0 pt-10 pb-10 sm:pt-14 sm:pb-12 lg:pt-12 lg:pb-14">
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
          <div className="relative z-10 max-w-[270px] px-7 pt-8 sm:max-w-[330px] sm:px-10 sm:pt-10 lg:max-w-[430px] lg:px-14 lg:pt-12">
            <p className="text-[11px] font-medium uppercase tracking-[0.18em] text-white/75 sm:text-xs">Mẫu website nổi bật</p>
            <p className="mt-8 font-display text-[clamp(2.3rem,4vw,3.6rem)] font-medium leading-[1.08] tracking-[-0.045em] sm:mt-10 lg:mt-12">
              Khám phá Nếp Wear.
            </p>
            <p className="mt-5 text-sm leading-relaxed text-white/80 sm:text-base">Một cách thể hiện thương hiệu thời trang trên website bán hàng.</p>
          </div>

          <Link
            href={`/templates/${nepWear.slug}`}
            aria-label="Xem mẫu website Nếp Wear"
            className="absolute top-[310px] left-[5%] z-0 w-[114%] -rotate-[5deg] transition-transform hover:-rotate-[3deg] focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-white sm:top-[310px] sm:left-[27%] sm:w-[90%] lg:top-[90px] lg:left-[42%] lg:w-[66%]"
          >
            <BrowserFrame address="Nếp Wear · Website mẫu" className="border-white/20 shadow-[0_16px_45px_rgba(8,15,32,0.22)]">
              <Shot src={nepWear.screenshots.homeDesktop} alt="Giao diện mẫu website thời trang Nếp Wear" sizes="(min-width: 1024px) 850px, (min-width: 640px) 90vw, 114vw" aspect="aspect-[16/10]" priority scrollable={false} />
            </BrowserFrame>
          </Link>

          <Link
            href={`/templates/${oakHome.slug}`}
            aria-label="Xem trang sản phẩm mẫu Oak & Home"
            className="absolute top-[390px] left-[55%] z-20 w-[74%] rotate-[7deg] transition-transform hover:rotate-[5deg] focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-white sm:top-[390px] sm:left-[62%] sm:w-[52%] lg:top-[295px] lg:left-[75%] lg:w-[37%]"
          >
            <BrowserFrame address="Oak & Home · Sản phẩm" className="border-white/20 shadow-[0_16px_45px_rgba(8,15,32,0.22)]">
              <Shot src={oakHome.screenshots.productDesktop} alt="Giao diện chi tiết sản phẩm Oak & Home" sizes="(min-width: 1024px) 480px, (min-width: 640px) 52vw, 74vw" aspect="aspect-[16/10]" scrollable={false} />
            </BrowserFrame>
          </Link>
        </div>

        <div className="mt-5 flex flex-wrap items-start justify-between gap-x-8 gap-y-3 text-sm leading-relaxed text-muted-foreground">
          <p>Chọn một hướng thiết kế phù hợp, rồi điều chỉnh theo thương hiệu của bạn.</p>
          <Link href="/templates" className="inline-flex shrink-0 items-center gap-1 font-medium text-heading underline underline-offset-8 hover:text-primary">
            Xem tất cả website mẫu <ArrowUpRight className="size-4" aria-hidden />
          </Link>
        </div>
      </LpContainer>
    </section>
  );
}
