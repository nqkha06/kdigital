import Link from "next/link";
import { Plus, Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/form-controls";
import { cn } from "@/lib/utils";

/* Thành phần danh sách dùng chung cho module nội dung (server components). */

export function SearchBar({ action, q, placeholder = "Tìm kiếm…", children }: { action: string; q?: string; placeholder?: string; children?: React.ReactNode }) {
  return (
    <form action={action} method="get" role="search" className="flex flex-col gap-3 border-b border-border p-4 md:flex-row md:items-center">
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <label htmlFor="q" className="sr-only">
          Tìm kiếm
        </label>
        <Input id="q" name="q" type="search" defaultValue={q} placeholder={placeholder} className="pl-10" />
      </div>
      {children}
      <Button type="submit" variant="secondary">
        Lọc
      </Button>
    </form>
  );
}

export function NewButton({ href, label }: { href: string; label: string }) {
  return (
    <Button asChild size="sm">
      <Link href={href}>
        <Plus aria-hidden />
        {label}
      </Link>
    </Button>
  );
}

export function PublishPill({ published, labels = ["Đang hiển thị", "Đang ẩn"] }: { published: boolean; labels?: [string, string] }) {
  return (
    <span
      className={cn(
        "inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium",
        published ? "bg-success/12 text-success" : "bg-surface-2 text-muted-foreground",
      )}
    >
      {published ? labels[0] : labels[1]}
    </span>
  );
}

export function Th({ children, className }: { children?: React.ReactNode; className?: string }) {
  return (
    <th scope="col" className={cn("px-4 py-3 text-left font-medium", className)}>
      {children}
    </th>
  );
}
