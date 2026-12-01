import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/server/auth";
import { db } from "@/server/db";
import { NewButton } from "@/features/admin/content/list-kit";
import { AdminPageHeader, EmptyState, Panel } from "@/features/admin/ui";

export const metadata: Metadata = { title: "Câu hỏi thường gặp" };

export default async function AdminFaqPage() {
  await requireUser("content.manage");
  const rows = await db.faqEntry.findMany({ orderBy: [{ sortOrder: "asc" }, { question: "asc" }] });
  return <div className="flex flex-col gap-6">
    <AdminPageHeader title="Câu hỏi thường gặp" description="Nội dung FAQ trang chủ và dữ liệu có cấu trúc." actions={<NewButton href="/admin/faq/new" label="Thêm câu hỏi" />} />
    <Panel>{rows.length ? <div className="divide-y divide-border">{rows.map((row) => <Link key={row.id} href={`/admin/faq/${row.id}`} className="flex items-center justify-between gap-4 p-4 hover:bg-surface-2/50"><span className="font-medium text-heading">{row.question}</span><span className="shrink-0 text-sm text-muted-foreground">{row.isPublished ? "Hiển thị" : "Bản nháp"}</span></Link>)}</div> : <EmptyState title="Chưa có câu hỏi" />}</Panel>
  </div>;
}
