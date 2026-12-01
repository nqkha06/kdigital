import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { requireUser } from "@/server/auth";
import { db } from "@/server/db";
import { AdminPageHeader } from "@/features/admin/ui";
import { FaqForm, type FaqValues } from "@/features/admin/faq/faq-form";

export const metadata: Metadata = { title: "Sửa câu hỏi thường gặp" };

export default async function AdminFaqEditPage({ params }: PageProps<"/admin/faq/[id]">) {
  await requireUser("content.manage");
  const { id } = await params;
  const row = id === "new" ? null : await db.faqEntry.findUnique({ where: { id } });
  if (id !== "new" && !row) notFound();
  const values: FaqValues = row ? { id: row.id, key: row.key, question: row.question, answer: row.answer, sortOrder: row.sortOrder, isPublished: row.isPublished } : { key: "", question: "", answer: "", sortOrder: 0, isPublished: false };
  return <div className="flex flex-col gap-6">
    <Link href="/admin/faq" className="inline-flex items-center gap-1 self-start text-sm text-muted-foreground hover:text-heading"><ChevronLeft className="size-4" aria-hidden />Câu hỏi thường gặp</Link>
    <AdminPageHeader title={row?.question ?? "Thêm câu hỏi"} />
    <FaqForm values={values} />
  </div>;
}
