"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/server/db";
import { auditContent, authorizeAction, formObject, invalid, isDenied, refreshContent, uniqueError, zf, type CrudState } from "../content/server";

const schema = z.object({ id: z.string().optional(), key: zf.slug, question: zf.text(200, "Câu hỏi"), answer: zf.text(3000, "Câu trả lời"), sortOrder: zf.int(0, 999), isPublished: zf.checkbox });

export async function saveFaq(_prev: CrudState, formData: FormData): Promise<CrudState> {
  const user = await authorizeAction("content.manage");
  if (isDenied(user)) return user.denied;
  const parsed = schema.safeParse(formObject(formData));
  if (!parsed.success) return invalid(parsed.error);
  const { id, ...data } = parsed.data;
  let savedId: string;
  try {
    const row = id ? await db.faqEntry.update({ where: { id }, data }) : await db.faqEntry.create({ data });
    savedId = row.id;
  } catch (error) {
    return uniqueError(error, "key", "Mã câu hỏi đã được dùng.") ?? { ok: false, message: "Không lưu được câu hỏi." };
  }
  await auditContent(user, id ? "updated" : "created", "FaqEntry", savedId!, { key: data.key });
  refreshContent("faq");
  if (!id) redirect(`/admin/faq/${savedId}`);
  return { ok: true, message: "Đã lưu câu hỏi." };
}
