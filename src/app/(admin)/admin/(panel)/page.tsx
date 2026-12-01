import type { Metadata } from "next";
import Link from "next/link";

import { db } from "@/server/db";
import { can, requireUser } from "@/server/auth";
import { AdminPageHeader, EmptyState, Panel, formatDateTime } from "@/features/admin/ui";
import { LEAD_STATUSES, statusLabels, typeLabels } from "@/features/admin/leads/labels";
import { StatusPill } from "@/features/admin/leads/status-pill";

export const metadata: Metadata = { title: "Tổng quan" };

const DAY = 24 * 60 * 60 * 1000;

export default async function AdminOverviewPage() {
  const user = await requireUser("dashboard.view");
  const showLeads = can(user.role, "leads.view");
  const showTraffic = can(user.role, "traffic.view");
  const showContent = can(user.role, "content.manage");

  return (
    <div className="flex flex-col gap-8">
      <AdminPageHeader title={`Xin chào, ${user.name}`} description="Tình hình yêu cầu từ website, cập nhật theo thời gian thực." />
      {showLeads && <LeadStats />}
      {showTraffic && <TrafficStats />}
      {showContent && <ContentStats />}
      {!showLeads && !showTraffic && !showContent && (
        <Panel>
          <EmptyState title="Chưa có mục nào cho vai trò của bạn" />
        </Panel>
      )}
    </div>
  );
}

/** Mốc thời gian "N ngày trước" — tách khỏi render để giữ component thuần. */
function daysAgo(days: number) {
  return new Date(Date.now() - days * DAY);
}

async function LeadStats() {
  const [byStatus, last7, last30, recent] = await Promise.all([
    db.quoteRequest.groupBy({ by: ["status"], _count: { _all: true } }),
    db.quoteRequest.count({ where: { createdAt: { gte: daysAgo(7) }, status: { not: "SPAM" } } }),
    db.quoteRequest.count({ where: { createdAt: { gte: daysAgo(30) }, status: { not: "SPAM" } } }),
    db.quoteRequest.findMany({
      orderBy: { createdAt: "desc" },
      take: 6,
      where: { status: { not: "SPAM" } },
      select: { id: true, fullName: true, type: true, status: true, createdAt: true },
    }),
  ]);
  const counts = Object.fromEntries(byStatus.map((s) => [s.status, s._count._all]));

  return (
    <section aria-labelledby="leads-stats" className="flex flex-col gap-4">
      <div className="flex items-baseline justify-between">
        <h2 id="leads-stats" className="text-lg font-semibold">
          Báo giá & liên hệ
        </h2>
        <Link href="/admin/leads" className="text-sm font-medium text-primary hover:underline underline-offset-4">
          Xem tất cả
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Stat label="7 ngày qua" value={last7} />
        <Stat label="30 ngày qua" value={last30} />
      </div>

      <StatusBreakdown counts={counts} href="/admin/leads" />

      <Panel title="Yêu cầu mới nhất">
        {recent.length === 0 ? (
          <EmptyState title="Chưa có yêu cầu nào" body="Yêu cầu gửi từ trang Báo giá và Liên hệ sẽ hiện ở đây." />
        ) : (
          <ul className="divide-y divide-border">
            {recent.map((l) => (
              <li key={l.id}>
                <Link href={`/admin/leads/${l.id}`} className="flex items-center justify-between gap-4 px-5 py-3 hover:bg-surface-2/60">
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium text-heading">{l.fullName}</span>
                    <span className="text-xs text-muted-foreground">
                      {typeLabels[l.type]}, {formatDateTime(l.createdAt)}
                    </span>
                  </span>
                  <StatusPill status={l.status} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </section>
  );
}

async function TrafficStats() {
  const byStatus = await db.trafficInquiry.groupBy({ by: ["status"], _count: { _all: true } });
  const counts = Object.fromEntries(byStatus.map((s) => [s.status, s._count._all]));
  return (
    <section aria-labelledby="traffic-stats" className="flex flex-col gap-4">
      <div className="flex items-baseline justify-between">
        <h2 id="traffic-stats" className="text-lg font-semibold">
          Traffic User
        </h2>
        <Link href="/admin/traffic" className="text-sm font-medium text-primary hover:underline underline-offset-4">
          Xem tất cả
        </Link>
      </div>
      <StatusBreakdown counts={counts} href="/admin/traffic" />
    </section>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg border border-border bg-surface p-5">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 text-3xl font-semibold tracking-[-0.03em] text-heading tabular-nums">{value}</p>
      <p className="mt-1 text-xs text-muted-foreground">yêu cầu (không tính spam)</p>
    </div>
  );
}

function StatusBreakdown({ counts, href }: { counts: Record<string, number>; href: string }) {
  return (
    <ul className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-3 lg:grid-cols-6">
      {LEAD_STATUSES.map((s) => (
        <li key={s} className="bg-surface">
          <Link href={`${href}?status=${s}`} className="block p-4 hover:bg-surface-2/60">
            <span className="text-xs text-muted-foreground">{statusLabels[s]}</span>
            <span className="mt-1 block text-2xl font-semibold text-heading tabular-nums">{counts[s] ?? 0}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

async function ContentStats() {
  const [services, templates, projects, published, drafts, media] = await Promise.all([
    db.service.count({ where: { isPublished: true } }),
    db.template.count({ where: { isPublished: true } }),
    db.project.count({ where: { isPublished: true } }),
    db.blogPost.count({ where: { status: "PUBLISHED" } }),
    db.blogPost.count({ where: { status: "DRAFT" } }),
    db.mediaAsset.count(),
  ]);
  const items = [
    { label: "Dịch vụ đang hiển thị", value: services, href: "/admin/services" },
    { label: "Website mẫu", value: templates, href: "/admin/templates" },
    { label: "Dự án công khai", value: projects, href: "/admin/projects" },
    { label: "Bài viết đã xuất bản", value: published, href: "/admin/blog?status=PUBLISHED" },
    { label: "Bản nháp", value: drafts, href: "/admin/blog?status=DRAFT" },
    { label: "Ảnh trong thư viện", value: media, href: "/admin/media" },
  ];
  return (
    <section aria-labelledby="content-stats" className="flex flex-col gap-4">
      <h2 id="content-stats" className="text-lg font-semibold">
        Nội dung
      </h2>
      <ul className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-border bg-border sm:grid-cols-3 lg:grid-cols-6">
        {items.map((i) => (
          <li key={i.label} className="bg-surface">
            <Link href={i.href} className="block p-4 hover:bg-surface-2/60">
              <span className="text-xs text-muted-foreground">{i.label}</span>
              <span className="mt-1 block text-2xl font-semibold text-heading tabular-nums">{i.value}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
