"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu } from "lucide-react";

import { buildMainNav, isNavGroup, type NavLink } from "@/config/navigation";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { cn } from "@/lib/utils";

export function MobileNav({ services }: { services: NavLink[] }) {
  return (
    <React.Suspense fallback={<MobileNavInner pathname={null} services={services} />}>
      <MobileNavWithPath services={services} />
    </React.Suspense>
  );
}

function MobileNavWithPath({ services }: { services: NavLink[] }) {
  return <MobileNavInner pathname={usePathname()} services={services} />;
}

function MobileNavInner({ pathname, services }: { pathname: string | null; services: NavLink[] }) {
  const mainNav = buildMainNav(services);
  const [open, setOpen] = React.useState(false);
  const [lastPath, setLastPath] = React.useState(pathname);

  // Đóng menu khi chuyển trang.
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <button
          type="button"
          aria-label="Mở menu"
          className="inline-flex size-10 items-center justify-center rounded-md text-heading hover:bg-surface-2 lg:hidden"
        >
          <Menu className="size-5" aria-hidden />
        </button>
      </SheetTrigger>
      <SheetContent className="overflow-y-auto">
        <div className="flex h-16 items-center border-b border-border px-5">
          <SheetTitle className="text-base font-semibold text-heading">Menu</SheetTitle>
          <SheetDescription className="sr-only">Điều hướng các trang của KDigital</SheetDescription>
        </div>

        <nav aria-label="Điều hướng di động" className="flex-1 px-5 py-2">
          <Accordion type="single" collapsible>
            {mainNav.map((entry) =>
              isNavGroup(entry) ? (
                <AccordionItem key={entry.href} value={entry.href}>
                  <AccordionTrigger className="py-4 text-base">{entry.label}</AccordionTrigger>
                  <AccordionContent className="pb-4 pr-0">
                    <ul className="flex flex-col gap-1">
                      {entry.items.map((item) => (
                        <li key={item.href}>
                          <Link
                            href={item.href}
                            className="block rounded-md px-3 py-2.5 text-[0.9375rem] text-foreground hover:bg-surface-2 hover:text-heading"
                          >
                            {item.label}
                          </Link>
                        </li>
                      ))}
                      <li>
                        <Link href="/traffic" className="block rounded-md px-3 py-2.5 text-[0.9375rem] text-foreground hover:bg-surface-2">
                          Traffic User
                        </Link>
                      </li>
                    </ul>
                  </AccordionContent>
                </AccordionItem>
              ) : (
                <Link
                  key={entry.href}
                  href={entry.href}
                  className={cn(
                    "block border-b border-border py-4 text-base font-medium text-heading",
                    pathname === entry.href && "text-primary",
                  )}
                >
                  {entry.label}
                </Link>
              ),
            )}
          </Accordion>
        </nav>

        <div className="flex items-center gap-3 border-t border-border p-5">
          <Button asChild className="flex-1">
            <Link href="/quote">Nhận báo giá</Link>
          </Button>
          <Button asChild variant="secondary" className="flex-1">
            <Link href="/contact">Liên hệ</Link>
          </Button>
          <ThemeToggle />
        </div>
      </SheetContent>
    </Sheet>
  );
}
