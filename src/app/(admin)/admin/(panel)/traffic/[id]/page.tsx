import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, ExternalLink, Mail } from "lucide-react";

import { Button } from "@/components/ui/button";
import { can, requireUser } from "@/server/auth";
import { db } from "@/server/db";
import { labelPackage, labelTrafficGoal, labelTrafficVolume, statusLabels } from "@/features/admin/leads/labels";
import { DeleteLeadButton, NoteForm, StatusForm } from "@/features/admin/leads/lead-controls";
import { LeadHistory, LeadNotes } from "@/features/admin/leads/lead-notes";
import { StatusPill } from "@/features/admin/leads/status-pill";
import { AdminPageHeader, DetailList, Panel, formatDateTime } from "@/features/admin/ui";
import type { LeadStatus } from "@/generated/prisma/enums";

export const metadata: Metadata = { title: "Chi tiết đăng ký Traffic" };

export default async function TrafficInquiryDetailPage({ params }: PageProps<"/admin/traffic/[id]">) {
  const user = await requireUser("traffic.view");
  const { id } = await params;

  const inquiry = await db.trafficInquiry.findUnique({
    where: { id },
    include: { notes: { orderBy: { createdAt: "desc" }, include: { author: { select: { name: true } } } } },
  });
  if (!inquiry) notFound();

  const history = await db.auditLog.findMany({
    where: { entityType: "TrafficInquiry", entityId: id },
    orderBy: { createdAt: "desc" },
    take: 20,
    select: { id: true, action: true, createdAt: true, metadata: true, actor: { select: { name: true } } },
  });
  const canManage = can(user.role, "traffic.manage");

  return (
    <div className="flex flex-col gap-6">
      <Link href="/admin/traffic" className="inline-flex items-center gap-1 self-start text-sm text-muted-foreground hover:text-heading">
        <ChevronLeft className="size-4" aria-hidden />
        Danh sách đăng ký Traffic
      </Link>
      <AdminPageHeader
        title={inquiry.fullName}
        description={`Đăng ký Traffic User, gửi lúc ${formatDateTime(inquiry.createdAt)}`}
        actions={
          <>
            <Button asChild variant="secondary" size="sm">
              <a href={`mailto:${inquiry.email}`}>
                <Mail aria-hidden />
                Gửi email
              </a>
            </Button>
            <Button asChild variant="secondary" size="sm">
              <a href={inquiry.websiteUrl} target="_blank" rel="noopener noreferrer nofollow">
                <ExternalLink aria-hidden />
                Mở website
              </a>
            </Button>
            {user.role === "ADMIN" && <DeleteLeadButton kind="traffic" id={inquiry.id} label={inquiry.fullName} />}
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="flex flex-col gap-6 lg:col-span-2">
          <Panel title="Thông tin">
            <DetailList
              items={[
                { label: "Email", value: inquiry.email },
                { label: "Điện thoại", value: inquiry.phone },
                { label: "Website", value: inquiry.websiteUrl },
                { label: "Mục tiêu", value: labelTrafficGoal(inquiry.goal) },
                { label: "Khối lượng dự kiến", value: labelTrafficVolume(inquiry.monthlyVolume) },
                { label: "Gói quan tâm", value: labelPackage(inquiry.packageId) },
              ]}
            />
          </Panel>
          <Panel title="Ghi chú của khách">
            <p className="whitespace-pre-line p-5 text-sm leading-relaxed text-foreground">{inquiry.message || "Không có nội dung."}</p>
          </Panel>
          <Panel title={`Ghi chú chăm sóc (${inquiry.notes.length})`}>
            {canManage && <NoteForm kind="traffic" id={inquiry.id} />}
            <LeadNotes notes={inquiry.notes} />
          </Panel>
        </div>
        <div className="flex flex-col gap-6">
          <Panel>
            <div className="flex flex-col gap-3 p-5">
              <div className="flex items-center justify-between">
                <span className="text-sm text-muted-foreground">Hiện tại</span>
                <StatusPill status={inquiry.status} />
              </div>
              <StatusForm kind="traffic" id={inquiry.id} status={inquiry.status} disabled={!canManage} />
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
