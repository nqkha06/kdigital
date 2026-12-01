"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { NavigationMenu } from "radix-ui";
import { ArrowUpRight, ChevronDown } from "lucide-react";

import { buildMainNav, isNavGroup, type ServiceNavItem } from "@/config/navigation";
import { ServiceIcon } from "@/lib/service-icons";
import { cn } from "@/lib/utils";
import { tones } from "@/lib/tones";

const linkBase =
  "inline-flex h-10 items-center gap-1 rounded-full px-3.5 text-[0.9375rem] font-medium text-foreground transition-colors hover:text-heading hover:bg-surface-2 data-[active=true]:text-heading";

/**
 * usePathname() là dữ liệu runtime với các route động (Cache Components), nên phần đọc pathname
 * được bọc trong Suspense; fallback hiển thị menu đầy đủ nhưng chưa đánh dấu mục đang mở.
 */
export function DesktopNav({ services }: { services: ServiceNavItem[] }) {
  return (
    <React.Suspense fallback={<DesktopNavInner pathname={null} services={services} />}>
      <DesktopNavWithPath services={services} />
    </React.Suspense>
  );
}

function DesktopNavWithPath({ services }: { services: ServiceNavItem[] }) {
  return <DesktopNavInner pathname={usePathname()} services={services} />;
}

function DesktopNavInner({ pathname, services }: { pathname: string | null; services: ServiceNavItem[] }) {
  const mainNav = buildMainNav(services);
  const isActive = (href: string) => !!pathname && (pathname === href || pathname.startsWith(`${href}/`));

  return (
    <NavigationMenu.Root className="relative hidden xl:block" aria-label="Điều hướng chính">
      <NavigationMenu.List className="flex items-center gap-0.5">
        {mainNav.map((entry) =>
          isNavGroup(entry) ? (
            <NavigationMenu.Item key={entry.href}>
              <NavigationMenu.Trigger
                data-active={isActive(entry.href)}
                className={cn(linkBase, "group data-[state=open]:bg-surface-2 data-[state=open]:text-heading")}
              >
                {entry.label}
                <ChevronDown
                  aria-hidden
                  className="size-3.5 text-muted-foreground transition-transform duration-200 group-data-[state=open]:rotate-180"
                />
              </NavigationMenu.Trigger>
              <NavigationMenu.Content className="absolute top-full left-1/2 z-50 w-[760px] -translate-x-1/2 pt-3 outline-none data-[motion]:animate-[menu-in_180ms_ease-out]">
                <ServicesMegaMenu services={services} />
              </NavigationMenu.Content>
            </NavigationMenu.Item>
          ) : (
            <NavigationMenu.Item key={entry.href}>
              <NavigationMenu.Link asChild active={isActive(entry.href)}>
                <Link href={entry.href} data-active={isActive(entry.href)} className={linkBase}>
                  {entry.label}
                </Link>
              </NavigationMenu.Link>
            </NavigationMenu.Item>
          ),
        )}
      </NavigationMenu.List>

    </NavigationMenu.Root>
  );
}

function ServicesMegaMenu({ services }: { services: ServiceNavItem[] }) {
  return (
    <div className="grid w-full grid-cols-[minmax(0,1fr)_240px] overflow-hidden rounded-lg border border-border bg-surface shadow-lift">
      <ul className="grid min-w-0 grid-cols-2 gap-1 p-3">
        {services.map((s) => (
          <li key={s.href}>
            <NavigationMenu.Link asChild>
              <Link
                href={s.href}
                className="group flex gap-3 rounded-md p-3 transition-colors hover:bg-surface-2 focus-visible:bg-surface-2"
              >
                <span className={cn("mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-md", tones[s.tone].soft, tones[s.tone].fg)}>
                  <ServiceIcon name={s.icon} className="size-[18px]" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-medium text-heading">{s.label}</span>
                  <span className="mt-0.5 block text-[0.8125rem] leading-snug text-muted-foreground">{s.description}</span>
                </span>
              </Link>
            </NavigationMenu.Link>
          </li>
        ))}
        <li>
          <NavigationMenu.Link asChild>
            <Link
              href="/services"
              className="flex h-full items-center rounded-md p-3 text-sm font-medium text-primary hover:bg-primary-soft"
            >
              Xem tất cả dịch vụ
            </Link>
          </NavigationMenu.Link>
        </li>
      </ul>

      <div className="flex flex-col justify-between gap-6 border-l border-border bg-background p-5">
        <div>
          <p className="text-sm font-medium text-heading">Chưa rõ hướng nào phù hợp?</p>
          <p className="mt-1.5 text-[0.8125rem] leading-relaxed text-muted-foreground">
            Mô tả ngắn nhu cầu, chúng tôi gợi ý phạm vi và chi phí phù hợp.
          </p>
          <NavigationMenu.Link asChild>
            <Link href="/quote" className="mt-3 inline-block text-sm font-medium text-primary hover:underline underline-offset-4">
              Nhận báo giá
            </Link>
          </NavigationMenu.Link>
        </div>
        <NavigationMenu.Link asChild>
          <Link
            href="/traffic"
            className="group flex items-start justify-between gap-3 rounded-md border border-border bg-surface p-3 hover:border-border-strong"
          >
            <span>
              <span className="block text-sm font-medium text-heading">Traffic User</span>
              <span className="mt-0.5 block text-[0.8125rem] leading-snug text-muted-foreground">
                Dịch vụ bổ trợ: phân phối & theo dõi lượt truy cập
              </span>
            </span>
            <ArrowUpRight className="mt-0.5 size-4 shrink-0 text-muted-foreground group-hover:text-heading" aria-hidden />
          </Link>
        </NavigationMenu.Link>
      </div>
    </div>
  );
}
