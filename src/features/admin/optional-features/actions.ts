"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/server/db";
import { auditContent, authorizeAction, formObject, invalid, isDenied, refreshContent, uniqueError, zf, type CrudState } from "../content/server";

const schema = z.object({
  id: z.string().optional(),
  key: zf.slug.pipe(z.string().max(40)),
  name: zf.text(120, "Tên tính năng"),
  description: zf.text(300, "Mô tả"),
  priceType: z.enum(["FIXED", "FROM", "QUOTE"]),
  price: zf.optionalPrice,
  priceStatus: z.enum(["PROPOSED", "APPROVED"]),
  sortOrder: zf.int(0, 999),
  isActive: zf.checkbox,
}).superRefine((value, ctx) => {
  if (value.priceType !== "QUOTE" && value.price === null) ctx.addIssue({ code: "custom", path: ["price"], message: "Vui lòng nhập giá cho tính năng này." });
});

export async function saveOptionalFeature(_prev: CrudState, formData: FormData): Promise<CrudState> {
  const user = await authorizeAction("content.manage");
  if (isDenied(user)) return user.denied;
  const parsed = schema.safeParse(formObject(formData));
  if (!parsed.success) return invalid(parsed.error);
  const { id, ...data } = parsed.data;
  let savedId: string;
  try {
    const row = id
      ? await db.optionalFeature.update({ where: { id }, data: { ...data, price: data.priceType === "QUOTE" ? null : data.price } })
      : await db.optionalFeature.create({ data: { ...data, price: data.priceType === "QUOTE" ? null : data.price } });
    savedId = row.id;
  } catch (error) {
    return uniqueError(error, "key", "Mã tính năng đã được dùng.") ?? { ok: false, message: "Không lưu được tính năng." };
  }
  await auditContent(user, id ? "updated" : "created", "OptionalFeature", savedId!, { key: data.key });
  refreshContent("pricing");
  if (!id) redirect(`/admin/optional-features/${savedId}`);
  return { ok: true, message: "Đã lưu tính năng bổ sung." };
}
