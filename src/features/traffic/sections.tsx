import { Hl } from "@/components/ui/highlight";
import Link from "next/link";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Container, Section, SectionHeader } from "@/components/ui/section";
import {
  measurementPoints,
  trafficDistribution,
  trafficSteps,
  trafficUseCases,
} from "@/content/traffic";
import { TrafficForm } from "@/features/leads/traffic-form";
import { PricingCards } from "@/components/marketing/pricing-cards";
import { getPricingPackages } from "@/server/content/queries";
import { cn } from "@/lib/utils";
import { toneCycle, tones } from "@/lib/tones";

/** Biểu đồ minh hoạ cấu hình phân bổ theo giờ — không phải số liệu thực tế. */
const hourly = [2, 1, 1, 1, 1, 2, 4, 6, 8, 9, 9, 8, 7, 8, 9, 9, 8, 7, 8, 10, 10, 9, 6, 4];

export function TrafficHero() {
  return (
    <section className="bg-navy text-navy-foreground">
      <Container className="grid gap-14 py-16 sm:py-24 lg:grid-cols-12 lg:items-center">
        <div className="lg:col-span-6">
          <Badge className="bg-white/10 text-navy-foreground">Dịch vụ bổ trợ của KDigital</Badge>
          <h1 className="mt-5 text-[clamp(2.25rem,1.6rem+2.6vw,3.5rem)] font-semibold leading-[1.06] tracking-[-0.035em] text-white">
            Phân phối lượt truy cập <Hl onDark>có kiểm soát</Hl> cho website của bạn
          </h1>
          <p className="mt-6 max-w-[54ch] text-lede text-navy-foreground/75">
            Traffic User giúp kiểm tra website trước ngày ra mắt, xác nhận cấu hình đo lường và hỗ trợ giai đoạn đầu
            của chiến dịch. Bạn chọn trang đích, khung giờ, khu vực — chúng tôi phân phối và báo cáo minh bạch.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Button asChild size="lg" variant="inverse">
              <Link href="#dang-ky">Đăng ký tư vấn</Link>
            </Button>
            <Button asChild size="lg" variant="inverse-outline">
              <Link href="/traffic/how-it-works">Xem cách hoạt động</Link>
            </Button>
          </div>
        </div>

        <figure className="rounded-xl border border-white/10 bg-white/[0.03] p-6 lg:col-span-6">
          <figcaption className="flex items-baseline justify-between gap-4 text-sm">
            <span className="font-medium text-white">Phân bổ theo khung giờ</span>
            <span className="text-navy-foreground/60">Ví dụ cấu hình</span>
          </figcaption>
          <div className="mt-6 flex h-40 items-end gap-[3px]" aria-hidden>
            {hourly.map((v, i) => (
              <span
                key={i}
                className={cn("flex-1 rounded-t-[3px]", v >= 9 ? "bg-primary" : "bg-white/25")}
                style={{ height: `${v * 10}%` }}
              />
            ))}
          </div>
          <div className="mt-2 flex justify-between text-[0.6875rem] text-navy-foreground/50 tabular-nums" aria-hidden>
            <span>0h</span>
            <span>6h</span>
            <span>12h</span>
            <span>18h</span>
            <span>23h</span>
          </div>
          <p className="sr-only">
            Biểu đồ minh hoạ: lượt truy cập được phân bổ thấp vào ban đêm, tăng dần trong giờ hành chính và cao nhất vào
            buổi tối.
          </p>
          <dl className="mt-6 grid grid-cols-3 gap-4 border-t border-white/10 pt-5 text-sm">
            <div>
              <dt className="text-navy-foreground/60">Trang đích</dt>
              <dd className="mt-1 font-medium text-white">3 URL</dd>
            </div>
            <div>
              <dt className="text-navy-foreground/60">Thiết bị</dt>
              <dd className="mt-1 font-medium text-white">70% di động</dd>
            </div>
            <div>
              <dt className="text-navy-foreground/60">Khu vực</dt>
              <dd className="mt-1 font-medium text-white">Toàn quốc</dd>
            </div>
          </dl>
        </figure>
      </Container>
    </section>
  );
}

export function TrafficUseCases() {
  return (
    <Section aria-labelledby="usecases-title">
      <Container>
        <SectionHeader
          id="usecases-title"
          title={<>Khi nào nên dùng <Hl>Traffic User</Hl></>}
          lede="Dịch vụ phục vụ mục đích kiểm tra và hỗ trợ chiến dịch, không thay thế cho SEO hay quảng cáo trả phí."
        />
        <ul className="mt-14 grid gap-6 md:grid-cols-3">
          {trafficUseCases.map((u, i) => (
            <li key={u.title} className="relative overflow-hidden rounded-xl border border-border bg-surface p-7">
              <span aria-hidden className={cn("absolute inset-x-0 top-0 h-1", tones[toneCycle[(i + 1) % toneCycle.length]].bar)} />
              <h3 className="text-lg font-semibold">{u.title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{u.body}</p>
            </li>
          ))}
        </ul>
      </Container>
    </Section>
  );
}

export function TrafficDistribution() {
  return (
    <Section tone="surface" aria-labelledby="distribution-title">
      <Container>
        <SectionHeader
          id="distribution-title"
          title={<>Bạn kiểm soát cách lượt truy cập <Hl>được phân phối</Hl></>}
          lede="Mỗi chiến dịch có cấu hình riêng, được thống nhất trước khi chạy và có thể điều chỉnh trong tháng."
        />
        <ul className="mt-14 grid gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
          {trafficDistribution.map((d) => (
            <li key={d.title} className="bg-background p-7">
              <h3 className="font-semibold">{d.title}</h3>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{d.body}</p>
            </li>
          ))}
        </ul>
      </Container>
    </Section>
  );
}

export function TrafficSteps() {
  return (
    <Section aria-labelledby="steps-title">
      <Container>
        <SectionHeader id="steps-title" title={<>Quy trình <Hl>đăng ký chiến dịch</Hl></>} />
        <ol className="mt-14 grid gap-8 md:grid-cols-4">
          {trafficSteps.map((s, i) => (
            <li key={s.title} className="relative pt-5">
              <span aria-hidden className={cn("absolute inset-x-0 top-0 h-1 rounded-full", tones[toneCycle[i % toneCycle.length]].bar)} />
              <span className={cn("text-sm font-semibold tabular-nums", tones[toneCycle[i % toneCycle.length]].fg)}>Bước {i + 1}</span>
              <h3 className="mt-2 font-semibold">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.body}</p>
            </li>
          ))}
        </ol>
      </Container>
    </Section>
  );
}

export function TrafficMeasurement() {
  return (
    <Section tone="surface" aria-labelledby="measure-title">
      <Container>
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h2 id="measure-title" className="text-h2 font-semibold">
              Đo lường thế nào
            </h2>
            <p className="mt-5 leading-relaxed text-muted-foreground">
              Chúng tôi báo cáo đúng những gì hệ thống đã phân phối, và khuyến khích bạn đối chiếu bằng công cụ của mình.
            </p>
          </div>
          <ul className="border-t border-border lg:col-span-7 lg:col-start-6">
            {measurementPoints.map((m) => (
              <li key={m.title} className="border-b border-border py-6">
                <h3 className="font-semibold">{m.title}</h3>
                <p className="mt-2 leading-relaxed text-muted-foreground">{m.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </Container>
    </Section>
  );
}

export async function TrafficPackages({ withHeader = true }: { withHeader?: boolean }) {
  const packages = await getPricingPackages("TRAFFIC");
  return (
    <Section aria-labelledby={withHeader ? "tpackages-title" : undefined}>
      <Container>
        {withHeader && (
          <SectionHeader
            id="tpackages-title"
            title={<>Gói <Hl>dịch vụ</Hl></>}
            lede="Giá phụ thuộc khối lượng và mức độ cấu hình. Chúng tôi báo giá sau khi rà soát website của bạn."
            action={
              <Link href="/traffic/pricing" className="text-sm font-medium text-primary underline-offset-4 hover:underline">
                Chi tiết bảng giá
              </Link>
            }
          />
        )}
        <PricingCards
          packages={packages}
          ctaHref={(key) => `/traffic/pricing?package=${key}#dang-ky`}
          ctaLabel="Chọn gói này"
          emptyPriceLabel="Báo giá sau khi rà soát"
          className={withHeader ? "mt-14" : undefined}
        />
      </Container>
    </Section>
  );
}

export async function TrafficSignup({ defaultPackage }: { defaultPackage?: string }) {
  const packages = await getPricingPackages("TRAFFIC");
  return (
    <section id="dang-ky" aria-labelledby="signup-title" className="scroll-mt-20 border-t border-border bg-surface py-20 sm:py-28">
      <Container className="grid gap-12 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <h2 id="signup-title" className="text-h2 font-semibold">
            Đăng ký tư vấn Traffic User
          </h2>
          <p className="mt-5 leading-relaxed text-muted-foreground">
            Gửi thông tin website và mục tiêu. Chúng tôi rà soát và liên hệ trong vòng 1 ngày làm việc để thống nhất cấu
            hình trước khi báo giá.
          </p>
          <p className="mt-6 text-[0.8125rem] leading-relaxed text-muted-foreground">
            Chúng tôi từ chối website có nội dung vi phạm pháp luật, cờ bạc, lừa đảo hoặc nội dung người lớn.
          </p>
        </div>
        <div className="lg:col-span-7 lg:col-start-6">
          <TrafficForm defaultPackage={defaultPackage} packages={packages.map((p) => ({ key: p.key, name: p.name }))} />
        </div>
      </Container>
    </section>
  );
}
