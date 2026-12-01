import { Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/form-controls";
import { LEAD_STATUSES, statusLabels } from "./labels";

/**
 * Bộ lọc dạng form GET — hoạt động cả khi chưa tải JavaScript.
 * `extra` cho phép thêm bộ lọc riêng (ví dụ loại yêu cầu).
 */
export function ListFilters({
  action,
  q,
  status,
  extra,
  sort,
  dir,
}: {
  action: string;
  q?: string;
  status?: string;
  extra?: React.ReactNode;
  sort?: string;
  dir?: string;
}) {
  return (
    <form action={action} method="get" role="search" className="flex flex-col gap-3 border-b border-border p-4 md:flex-row md:items-center">
      {sort && <input type="hidden" name="sort" value={sort} />}
      {dir && <input type="hidden" name="dir" value={dir} />}
      <div className="relative flex-1">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <label htmlFor="q" className="sr-only">
          Tìm kiếm
        </label>
        <Input id="q" name="q" type="search" defaultValue={q} placeholder="Tên, email, số điện thoại…" className="pl-10" />
      </div>
      <label htmlFor="status" className="sr-only">
        Trạng thái
      </label>
      <Select id="status" name="status" defaultValue={status ?? ""} className="md:w-48">
        <option value="">Mọi trạng thái</option>
        {LEAD_STATUSES.map((s) => (
          <option key={s} value={s}>
            {statusLabels[s]}
          </option>
        ))}
      </Select>
      {extra}
      <Button type="submit" variant="secondary">
        Lọc
      </Button>
    </form>
  );
}
