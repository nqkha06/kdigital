"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut, Menu, UserCircle, X } from "lucide-react";

import { Logo } from "@/components/layout/logo";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { logout } from "@/features/admin/auth/actions";
import { cn } from "@/lib/utils";

export interface SidebarGroup {
  title: string;
  items: { label: string; href: string; iconName: string; ready: boolean }[];
}

/**
 * Sidebar admin. Nhóm menu đã được lọc theo quyền ở server; icon truyền theo tên
 * để không phải serialize component qua ranh giới server/client.
 */
export function AdminSidebar({
  groups,
  icons,
  user,
}: {
  groups: SidebarGroup[];
  icons: Record<string, React.ReactNode>;
  user: { name: string; email: string; roleLabel: string };
}) {
  const pathname = usePathname();
  const [open, setOpen] = React.useState(false);
  const [lastPath, setLastPath] = React.useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpen(false);
  }

  const isActive = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(`${href}/`));

  const nav = (
    <nav aria-label="Quản trị" className="flex flex-1 flex-col gap-6 overflow-y-auto px-3 py-5">
      {groups.map((g) => (
        <div key={g.title}>
          <p className="px-3 text-xs font-medium text-muted-foreground">{g.title}</p>
          <ul className="mt-2 flex flex-col gap-0.5">
            {g.items.map((item) => (
              <li key={item.href}>
                {item.ready ? (
                  <Link
                    href={item.href}
                    aria-current={isActive(item.href) ? "page" : undefined}
                    className={cn(
                      "flex h-9 items-center gap-3 rounded-md px-3 text-sm transition-colors",
                      isActive(item.href) ? "bg-primary-soft font-medium text-primary" : "text-foreground hover:bg-surface-2 hover:text-heading",
                    )}
                  >
                    {icons[item.iconName]}
                    {item.label}
                  </Link>
                ) : (
                  <span
                    aria-disabled
                    title="Module này sẽ có ở đợt 3b"
                    className="flex h-9 cursor-not-allowed items-center gap-3 rounded-md px-3 text-sm text-muted-foreground/60"
                  >
                    {icons[item.iconName]}
                    <span className="flex-1">{item.label}</span>
                    <span className="rounded-full bg-surface-2 px-1.5 py-0.5 text-[0.625rem] font-medium">Sắp có</span>
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );

  const footer = (
    <div className="border-t border-border p-3">
      <Link href="/admin/account" className="flex items-center gap-3 rounded-md px-3 py-2 hover:bg-surface-2">
        <UserCircle className="size-8 shrink-0 text-muted-foreground" aria-hidden />
        <span className="min-w-0">
          <span className="block truncate text-sm font-medium text-heading">{user.name}</span>
          <span className="block truncate text-xs text-muted-foreground">{user.roleLabel}</span>
        </span>
      </Link>
      <div className="mt-2 flex items-center justify-between px-1">
        <form action={logout}>
          <button type="submit" className="inline-flex h-9 items-center gap-2 rounded-md px-2 text-sm text-muted-foreground hover:bg-surface-2 hover:text-heading">
            <LogOut className="size-4" aria-hidden />
            Đăng xuất
          </button>
        </form>
        <ThemeToggle />
      </div>
    </div>
  );

  return (
    <>
      {/* Thanh trên cho màn hình nhỏ */}
      <div className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-surface px-4 lg:hidden">
        <Logo />
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Mở menu quản trị"
          aria-expanded={open}
          className="inline-flex size-10 items-center justify-center rounded-md hover:bg-surface-2"
        >
          <Menu className="size-5" aria-hidden />
        </button>
      </div>

      {open && <div className="fixed inset-0 z-40 bg-navy/40 lg:hidden" onClick={() => setOpen(false)} aria-hidden />}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-border bg-surface transition-transform lg:sticky lg:top-0 lg:h-dvh lg:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full",
        )}
      >
        <div className="flex h-14 items-center justify-between border-b border-border px-5">
          <Logo />
          <button type="button" onClick={() => setOpen(false)} aria-label="Đóng menu" className="inline-flex size-9 items-center justify-center rounded-md hover:bg-surface-2 lg:hidden">
            <X className="size-4" aria-hidden />
          </button>
        </div>
        {nav}
        {footer}
      </aside>
    </>
  );
}
