import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, Mail, Phone } from "lucide-react";

import { Button } from "@/components/ui/button";
import { can, requireUser } from "@/server/auth";
import { db } from "@/server/db";
import {
  labelBudget,
  labelFeature,
  labelPackage,
  labelTimeline,
  labelWebsiteType,
  statusLabels,
  typeLabels,
} from "@/features/admin/leads/labels";
import { DeleteLeadButton, NoteForm, StatusForm } from "@/features/admin/leads/lead-controls";
import { LeadHistory, LeadNotes } from "@/features/admin/leads/lead-notes";
import { StatusPill } from "@/features/admin/leads/status-pill";
import { AdminPageHeader, DetailList, Panel, formatDateTime } from "@/features/admin/ui";
import type { LeadStatus } from "@/generated/prisma/enums";

export const metadata: Metadata = { title: "Chi tiết yêu cầu" };

export default async function LeadDetailPage({ params }: PageProps<"/admin/leads/[id]">) {
  const user = await requireUser("leads.view");
  const { id } = await params;

  const lead = await db.quoteRequest.findUnique({
    where: { id },
    include: {
      notes: { orderBy: { createdAt: "desc" }, include: { author: { select: { name: true } } } },
      template: { select: { name: true, slug: true } },
    },
  });
  if (!lead) notFound();

  const history = await db.auditLog.findMany({
    where: { entityType: "QuoteRequest", entityId: id },
    orderBy: { createdAt: "desc" },
    take: 20,
    select: { id: true, action: true, createdAt: true, metadata: true, actor: { select: { name: true } } },
  });

  const canManage = can(user.role, "leads.manage");
  const estimate = lead.estimate as { weeks?: [number, number]; minimum?: number; requiresConsultation?: boolean } | null;
  const featureRows = lead.features.length ? await db.optionalFeature.findMany({ where: { key: { in: lead.features } }, select: { key: true, name: true } }) : [];

  return (
    <div className="flex flex-col gap-6">
      <Link href="/admin/leads" className="inline-flex items-center gap-1 self-start text-sm text-muted-foreground hover:text-heading">
        <ChevronLeft className="size-4" aria-hidden />
        Danh sách leads
      </Link>
      <AdminPageHeader
        title={lead.fullName}
        description={`${typeLabels[lead.type]}, gửi lúc ${formatDateTime(lead.createdAt)}`}
        actions={
          <>
            <Button asChild variant="secondary" size="sm">
              <a href={`mailto:${lead.email}`}>
                <Mail aria-hidden />
                Gửi email
              </a>
            </Button>
            {lead.phone && (
              <Button asChild variant="secondary" size="sm">
                <a href={`tel:${lead.phone.replace(/\s/g, "")}`}>
                  <Phone aria-hidden />
                  Gọi
                </a>
              </Button>
            )}
            {user.role === "ADMIN" && <DeleteLeadButton kind="quote" id={lead.id} label={lead.fullName} />}
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          <Panel title="Thông tin liên hệ">
            <DetailList
              items={[
                { label: "Email", value: lead.email },
                { label: "Điện thoại", value: lead.phone },
                { label: "Công ty", value: lead.company },
                { label: "Trang gửi", value: lead.sourcePath },
              ]}
            />
          </Panel>

          {lead.type === "QUOTE" && (
            <Panel title="Nhu cầu">
              <DetailList
                items={[
                  { label: "Loại website", value: lead.websiteType === "template" ? "Website theo mẫu" : lead.websiteType === "custom" ? "Thiết kế theo yêu cầu" : labelWebsiteType(lead.websiteType) },
                  { label: "Mẫu đã chọn", value: lead.template?.name },
                  { label: "Thời gian", value: labelTimeline(lead.timeline) },
                  { label: "Ngân sách", value: labelBudget(lead.budget) },
                  { label: "Gói / mẫu quan tâm", value: labelPackage(lead.packageId) },
                  { label: "Chức năng thêm", value: lead.features.length ? lead.features.map((f) => featureRows.find((row) => row.key === f)?.name ?? labelFeature(f)).join(", ") : null },
                  {
                    label: "Ước tính lúc gửi",
                    value: estimate?.minimum !== undefined ? `Từ ${estimate.minimum.toLocaleString("vi-VN")} đ${estimate.requiresConsultation ? " + hạng mục báo riêng" : ""}` : estimate?.weeks ? `${estimate.weeks[0]}–${estimate.weeks[1]} tuần` : null,
                  },
                ]}
              />
            </Panel>
          )}

          <Panel title="Nội dung khách gửi">
            <p className="whitespace-pre-line p-5 text-sm leading-relaxed text-foreground">{lead.message || "Không có nội dung."}</p>
          </Panel>

          <Panel title={`Ghi chú chăm sóc (${lead.notes.length})`}>
            {canManage && <NoteForm kind="quote" id={lead.id} />}
            <LeadNotes notes={lead.notes} />
          </Panel>
        </div>

        <div className="flex flex-col gap-6">
          <Panel>
            <div className="flex flex-col gap-3 p-5">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Hiện tại</span>
                <StatusPill status={lead.status} />
              </div>
              <StatusForm kind="quote" id={lead.id} status={lead.status} disabled={!canManage} />
            </div>
          </Panel>
          <Panel title="Lịch sử">
            <LeadHistory entries={history} formatStatus={(s) => statusLabels[s as LeadStatus] ?? s} />
          </Panel>
        </div>
      </div>
    </div>
  );
}
