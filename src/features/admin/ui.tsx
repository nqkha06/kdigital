import Link from "next/link";
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, Inbox } from "lucide-react";

import { cn } from "@/lib/utils";

/* Thành phần giao diện dùng chung trong Admin (server components). */

export function AdminPageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4 border-b border-border pb-6 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-semibold tracking-[-0.02em]">{title}</h1>
        {description && <p className="mt-1.5 text-sm text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Panel({ title, actions, className, children }: { title?: string; actions?: React.ReactNode; className?: string; children: React.ReactNode }) {
  return (
    <section className={cn("rounded-lg border border-border bg-surface", className)}>
      {(title || actions) && (
        <div className="flex items-center justify-between gap-4 border-b border-border px-5 py-3.5">
          {title && <h2 className="text-sm font-semibold text-heading">{title}</h2>}
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

export function EmptyState({ title, body, action }: { title: string; body?: string; action?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-3 px-6 py-14 text-center">
      <Inbox className="size-8 text-muted-foreground" aria-hidden />
      <p className="font-medium text-heading">{title}</p>
      {body && <p className="max-w-sm text-sm text-muted-foreground">{body}</p>}
      {action}
    </div>
  );
}

/** Tiêu đề cột có thể sắp xếp — tạo link giữ nguyên các tham số lọc. */
export function SortHeader({
  label,
  column,
  sort,
  dir,
  buildHref,
  className,
}: {
  label: string;
  column: string;
  sort: string;
  dir: "asc" | "desc";
  buildHref: (patch: Record<string, string | undefined>) => string;
  className?: string;
}) {
  const active = sort === column;
  const nextDir = active && dir === "desc" ? "asc" : "desc";
  const Icon = !active ? ArrowUpDown : dir === "asc" ? ArrowUp : ArrowDown;
  return (
    <th scope="col" aria-sort={active ? (dir === "asc" ? "ascending" : "descending") : "none"} className={cn("px-4 py-3 text-left font-medium", className)}>
      <Link href={buildHref({ sort: column, dir: nextDir, page: undefined })} className="inline-flex items-center gap-1.5 hover:text-heading">
        {label}
        <Icon className={cn("size-3.5", !active && "opacity-40")} aria-hidden />
      </Link>
    </th>
  );
}

export function Pagination({
  page,
  pageCount,
  total,
  buildHref,
}: {
  page: number;
  pageCount: number;
  total: number;
  buildHref: (patch: Record<string, string | undefined>) => string;
}) {
  if (total === 0) return null;
  return (
    <nav aria-label="Phân trang" className="flex items-center justify-between gap-4 border-t border-border px-4 py-3 text-sm text-muted-foreground">
      <p>
        Trang {page}/{pageCount}, {total} kết quả
      </p>
      <div className="flex gap-1">
        <PageLink href={page > 1 ? buildHref({ page: String(page - 1) }) : null} label="Trang trước">
          <ChevronLeft className="size-4" aria-hidden />
        </PageLink>
        <PageLink href={page < pageCount ? buildHref({ page: String(page + 1) }) : null} label="Trang sau">
          <ChevronRight className="size-4" aria-hidden />
        </PageLink>
      </div>
    </nav>
  );
}

function PageLink({ href, label, children }: { href: string | null; label: string; children: React.ReactNode }) {
  const cls = "inline-flex size-9 items-center justify-center rounded-md border border-border";
  if (!href)
    return (
      <span aria-disabled className={cn(cls, "opacity-40")} aria-label={label}>
        {children}
      </span>
    );
  return (
    <Link href={href} aria-label={label} className={cn(cls, "bg-surface text-heading hover:bg-surface-2")}>
      {children}
    </Link>
  );
}

/** Dựng URL danh sách giữ các tham số hiện có. */
export function hrefBuilder(basePath: string, current: Record<string, string | undefined>) {
  return (patch: Record<string, string | undefined>) => {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...current, ...patch })) if (v) params.set(k, v);
    const qs = params.toString();
    return qs ? `${basePath}?${qs}` : basePath;
  };
}

/** Định dạng ngày giờ theo múi giờ Việt Nam (cố định, tránh lệch giữa server và client). */
export function formatDateTime(date: Date) {
  return new Intl.DateTimeFormat("vi-VN", {
    timeZone: "Asia/Ho_Chi_Minh",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function DetailList({ items }: { items: { label: string; value: React.ReactNode }[] }) {
  return (
    <dl className="grid gap-x-6 gap-y-4 p-5 sm:grid-cols-2">
      {items.map((i) => (
        <div key={i.label}>
          <dt className="text-[0.8125rem] text-muted-foreground">{i.label}</dt>
          <dd className="mt-0.5 break-words text-sm text-heading">{i.value ?? "—"}</dd>
        </div>
      ))}
    </dl>
  );
}
