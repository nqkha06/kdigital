import type { Metadata } from "next";
import Link from "next/link";

import { Select } from "@/components/ui/form-controls";
import { Button } from "@/components/ui/button";
import type { Prisma } from "@/generated/prisma/client";
import { requireUser } from "@/server/auth";
import { db } from "@/server/db";
import { PAGE_SIZE, parseListParams, pickEnum } from "@/features/admin/list-params";
import { AdminPageHeader, EmptyState, Pagination, Panel, formatDateTime, hrefBuilder } from "@/features/admin/ui";

export const metadata: Metadata = { title: "Nhật ký thao tác" };

const ENTITY_TYPES = ["User", "QuoteRequest", "TrafficInquiry", "Service", "Template", "TemplateCategory", "Project", "BlogPost", "BlogCategory", "PricingPackage", "MediaAsset", "SiteSetting"] as const;
const entityLabels: Record<string, string> = {
  User: "Người dùng",
  QuoteRequest: "Lead / báo giá",
  TrafficInquiry: "Traffic",
  Service: "Dịch vụ",
  Template: "Website mẫu",
  TemplateCategory: "Danh mục mẫu",
  Project: "Dự án",
  BlogPost: "Bài viết",
  BlogCategory: "Danh mục bài viết",
  PricingPackage: "Gói giá",
  MediaAsset: "Media",
  SiteSetting: "Cài đặt",
};
const actionLabels: Record<string, string> = {
  "auth.login": "Đăng nhập",
  "auth.logout": "Đăng xuất",
  "auth.login_failed": "Đăng nhập sai mật khẩu",
  "lead.status_changed": "Đổi trạng thái lead",
  "lead.deleted": "Xoá lead",
  "user.created": "Tạo người dùng",
  "user.updated": "Cập nhật người dùng",
  "user.password_changed": "Đổi mật khẩu",
  "content.created": "Tạo",
  "content.updated": "Cập nhật",
  "content.deleted": "Xoá",
};

function entityHref(type: string, id: string | null) {
  if (!id) return null;
  if (type === "QuoteRequest") return `/admin/leads/${id}`;
  if (type === "TrafficInquiry") return `/admin/traffic/${id}`;
  if (type === "Service") return `/admin/services/${id}`;
  if (type === "Template") return `/admin/templates/${id}`;
  if (type === "Project") return `/admin/projects/${id}`;
  if (type === "BlogPost") return `/admin/blog/${id}`;
  return null;
}

export default async function AuditLogPage({ searchParams }: PageProps<"/admin/audit-log">) {
  await requireUser("audit.view");
  const raw = await searchParams;
  const { page, skip, take } = parseListParams(raw, ["createdAt"] as const, "createdAt");
  const entity = pickEnum(raw.entity, ENTITY_TYPES);
  const where: Prisma.AuditLogWhereInput = entity ? { entityType: entity } : {};

  const [total, rows] = await Promise.all([
    db.auditLog.count({ where }),
    db.auditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip,
      take,
      select: { id: true, action: true, entityType: true, entityId: true, metadata: true, createdAt: true, actor: { select: { name: true, email: true } } },
    }),
  ]);
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const href = hrefBuilder("/admin/audit-log", { entity, page: String(page) });

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader title="Nhật ký thao tác" description="Đăng nhập, thay đổi người dùng và xử lý lead. Không ghi nội dung nhạy cảm như mật khẩu." />
      <Panel>
        <form method="get" action="/admin/audit-log" className="flex gap-3 border-b border-border p-4">
          <label htmlFor="entity" className="sr-only">
            Đối tượng
          </label>
          <Select id="entity" name="entity" defaultValue={entity ?? ""} className="max-w-xs">
            <option value="">Mọi đối tượng</option>
            {ENTITY_TYPES.map((e) => (
              <option key={e} value={e}>
                {entityLabels[e]}
              </option>
            ))}
          </Select>
          <Button type="submit" variant="secondary">
            Lọc
          </Button>
        </form>
        {rows.length === 0 ? (
          <EmptyState title="Chưa có thao tác nào" />
        ) : (
          <ul className="divide-y divide-border">
            {rows.map((r) => {
              const link = entityHref(r.entityType, r.entityId);
              return (
                <li key={r.id} className="flex flex-col gap-1 px-5 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="text-sm">
                    <span className="font-medium text-heading">{r.actor?.name ?? "Hệ thống"}</span>{" "}
                    <span className="text-foreground">
                      {actionLabels[r.action] ?? r.action}
                      {r.action.startsWith("content.") && ` ${entityLabels[r.entityType]?.toLowerCase() ?? r.entityType}`}
                    </span>
                    {link ? (
                      <Link href={link} className="ml-2 text-xs text-primary hover:underline underline-offset-4">
                        Xem {entityLabels[r.entityType]?.toLowerCase()}
                      </Link>
                    ) : (
                      <span className="ml-2 text-xs text-muted-foreground">{entityLabels[r.entityType] ?? r.entityType}</span>
                    )}
                    {r.metadata != null && Object.keys(r.metadata as object).length > 0 && (
                      <p className="mt-0.5 max-w-xl truncate text-xs text-muted-foreground">{summarize(r.metadata as Record<string, unknown>)}</p>
                    )}
                  </div>
                  <time className="shrink-0 text-xs text-muted-foreground tabular-nums">{formatDateTime(r.createdAt)}</time>
                </li>
              );
            })}
          </ul>
        )}
        <Pagination page={Math.min(page, pageCount)} pageCount={pageCount} total={total} buildHref={href} />
      </Panel>
    </div>
  );
}

function summarize(meta: Record<string, unknown>) {
  return Object.entries(meta)
    .map(([k, v]) => {
      if (v && typeof v === "object" && "from" in v && "to" in v) return `${k}: ${String((v as { from: unknown }).from)} → ${String((v as { to: unknown }).to)}`;
      if (v instanceof Date || typeof v !== "object") return `${k}: ${String(v)}`;
      return `${k}: ${JSON.stringify(v)}`;
    })
    .join(", ");
}
