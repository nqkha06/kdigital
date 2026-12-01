import "server-only";

import type { EditorialSession, Prisma } from "@/generated/prisma/client";
import { db } from "@/server/db";
import { briefSchema, type Brief } from "@/lib/editorial/brief";
import { emptyDoc, isDoc, type Doc } from "@/lib/editorial/doc";
import type { MediaData, ResearchData, ReviewData, SeoSuggestions } from "@/lib/editorial/types";
import { AiError } from "./errors";

/** Đọc phiên kèm parse các cột JSON (phía server). */
export async function loadSession(id: string) {
  const row = await db.editorialSession.findUnique({ where: { id } });
  if (!row) throw new AiError("INPUT_INVALID", { message: "Không tìm thấy phiên biên tập." });
  return parseSession(row);
}

export function parseSession(row: EditorialSession) {
  const brief: Brief = briefSchema.safeParse(row.brief).success ? briefSchema.parse(row.brief) : briefSchema.parse({});
  const content: Doc = isDoc(row.content) ? row.content : emptyDoc();
  return {
    row,
    brief,
    content,
    research: (row.research ?? null) as (ResearchData & { texts?: Record<string, string> }) | null,
    review: (row.review ?? null) as ReviewData | null,
    seo: (row.seo ?? null) as SeoSuggestions | null,
    media: (row.media ?? null) as MediaData | null,
  };
}

/**
 * Cập nhật các cột do worker sở hữu (research/review/seo/media) trong transaction có khoá hàng,
 * để hai job ghi cùng lúc (vd hai ảnh) không làm mất dữ liệu của nhau.
 * Không bao giờ ghi content/title/meta/outline — đó là dữ liệu người dùng.
 */
export async function updateWorkerColumns(
  sessionId: string,
  fn: (current: Pick<EditorialSession, "research" | "review" | "seo" | "media">) => Partial<Record<"research" | "review" | "seo" | "media", unknown>>,
) {
  await db.$transaction(async (tx) => {
    const rows = await tx.$queryRaw<{ id: string }[]>`SELECT "id" FROM "EditorialSession" WHERE "id" = ${sessionId} FOR UPDATE`;
    if (!rows.length) throw new AiError("INPUT_INVALID", { message: "Phiên biên tập đã bị xoá." });
    const current = await tx.editorialSession.findUniqueOrThrow({ where: { id: sessionId }, select: { research: true, review: true, seo: true, media: true } });
    const patch = fn(current);
    const data: Prisma.EditorialSessionUpdateInput = {};
    for (const [k, v] of Object.entries(patch)) (data as Record<string, unknown>)[k] = v as Prisma.InputJsonValue;
    await tx.editorialSession.update({ where: { id: sessionId }, data });
  });
}
