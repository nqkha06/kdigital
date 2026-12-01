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
  "relative inline-flex h-10 items-center gap-1 rounded-md px-3 text-[0.9375rem] font-medium text-foreground transition-colors hover:bg-surface-2 hover:text-heading data-[active=true]:text-heading data-[active=true]:after:absolute data-[active=true]:after:inset-x-3 data-[active=true]:after:-bottom-[13px] data-[active=true]:after:h-0.5 data-[active=true]:after:bg-heading";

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
    <NavigationMenu.Root className="relative hidden lg:block" aria-label="Điều hướng chính">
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
              <NavigationMenu.Content className="absolute top-full left-0 z-50 w-[720px] pt-3 outline-none data-[motion]:animate-[menu-in_180ms_ease-out]">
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
    <div className="grid w-full grid-cols-[minmax(0,1fr)_220px] overflow-hidden rounded-lg border border-border bg-surface shadow-lift">
      <ul className="grid min-w-0 grid-cols-2 gap-px bg-border p-0">
        {services.map((s) => (
          <li key={s.href} className="bg-surface">
            <NavigationMenu.Link asChild>
              <Link href={s.href} className="group flex h-full gap-3 p-4 transition-colors hover:bg-surface-2 focus-visible:bg-surface-2">
                <ServiceIcon name={s.icon} className={cn("mt-0.5 size-[18px] shrink-0", tones[s.tone].fg)} />
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-heading">{s.label}</span>
                  <span className="mt-1 block text-[0.8125rem] leading-snug text-muted-foreground">{s.description}</span>
                </span>
              </Link>
            </NavigationMenu.Link>
          </li>
        ))}
        {services.length % 2 === 1 && <li className="bg-surface" aria-hidden />}
      </ul>
      <div className="flex flex-col justify-between gap-6 border-l border-border bg-background p-5">
        <div>
          <p className="text-sm font-semibold text-heading">Chưa chọn được dịch vụ?</p>
          <p className="mt-1.5 text-[0.8125rem] leading-relaxed text-muted-foreground">Gửi mô tả ngắn, KDigital đề xuất phạm vi và chi phí.</p>
          <NavigationMenu.Link asChild>
            <Link href="/quote" className="mt-3 inline-block text-sm font-semibold text-primary underline-offset-4 hover:underline">Nhận báo giá</Link>
          </NavigationMenu.Link>
        </div>
        <div className="flex flex-col gap-2 border-t border-border pt-4 text-sm">
          <NavigationMenu.Link asChild>
            <Link href="/services" className="inline-flex items-center justify-between font-medium text-heading hover:text-primary">Tất cả dịch vụ <ArrowUpRight className="size-4" aria-hidden /></Link>
          </NavigationMenu.Link>
          <NavigationMenu.Link asChild>
            <Link href="/traffic" className="inline-flex items-center justify-between font-medium text-heading hover:text-primary">Traffic User <ArrowUpRight className="size-4" aria-hidden /></Link>
          </NavigationMenu.Link>
        </div>
      </div>
    </div>
  );
}
