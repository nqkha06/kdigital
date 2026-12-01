"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { Container } from "@/components/ui/section";
import { trafficNav } from "@/content/traffic";
import { cn } from "@/lib/utils";

/** Thanh điều hướng phụ của khu vực Traffic User. */
export function TrafficSubnav() {
  return (
    <React.Suspense fallback={<TrafficSubnavInner pathname={null} />}>
      <TrafficSubnavWithPath />
    </React.Suspense>
  );
}

function TrafficSubnavWithPath() {
  return <TrafficSubnavInner pathname={usePathname()} />;
}

function TrafficSubnavInner({ pathname }: { pathname: string | null }) {
  return (
    <div className="border-b border-border bg-surface">
      <Container className="flex items-center gap-6 overflow-x-auto">
        <span className="hidden shrink-0 text-sm font-semibold text-heading sm:inline">Traffic User</span>
        <nav aria-label="Traffic User" className="flex gap-1">
          {trafficNav.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative shrink-0 whitespace-nowrap px-3 py-3.5 text-sm transition-colors",
                  active
                    ? "font-medium text-heading after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:bg-primary"
                    : "text-muted-foreground hover:text-heading",
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
        <Link href="/traffic#dang-ky" className="ml-auto hidden shrink-0 text-sm font-medium text-primary hover:underline underline-offset-4 md:inline">
          Đăng ký tư vấn
        </Link>
      </Container>
    </div>
  );
}
