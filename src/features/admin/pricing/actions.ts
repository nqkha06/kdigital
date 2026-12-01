"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { db } from "@/server/db";
import { auditContent, authorizeAction, formObject, invalid, isDenied, refreshContent, uniqueError, zf, type CrudState } from "../content/server";

const schema = z.object({
  id: z.string().optional(),
  key: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Mã chỉ gồm chữ thường không dấu, số, gạch ngang.")
    .max(40),
  group: z.enum(["WEBSITE", "TRAFFIC"]),
  name: zf.text(80, "Tên gói"),
  audience: zf.text(200, "Đối tượng"),
  priceFrom: zf.optionalPrice,
  priceSuffix: zf.optionalText(20),
  features: zf.lines(12, 120),
  highlighted: zf.checkbox,
  sortOrder: zf.int(0, 999),
  isPublished: zf.checkbox,
});

export async function savePricingPackage(_prev: CrudState, formData: FormData): Promise<CrudState> {
  const user = await authorizeAction("content.manage");
  if (isDenied(user)) return user.denied;
  const parsed = schema.safeParse(formObject(formData));
  if (!parsed.success) return invalid(parsed.error);
  const { id, key, ...data } = parsed.data;
  try {
    // Mã gói được lưu kèm các yêu cầu báo giá cũ nên không cho đổi sau khi tạo.
    const row = id ? await db.pricingPackage.update({ where: { id }, data }) : await db.pricingPackage.create({ data: { ...data, key } });
    await auditContent(user, id ? "updated" : "created", "PricingPackage", row.id, { key: row.key, priceFrom: data.priceFrom });
  } catch (error) {
    return uniqueError(error, "key", "Mã gói này đã tồn tại.") ?? { ok: false, message: "Không lưu được. Vui lòng thử lại." };
  }
  refreshContent("pricing");
  revalidatePath("/admin/pricing");
  return { ok: true, message: "Đã lưu gói giá." };
}

export async function deletePricingPackage(_prev: CrudState, formData: FormData): Promise<CrudState> {
  const user = await authorizeAction("content.manage");
  if (isDenied(user)) return user.denied;
  const id = String(formData.get("id") ?? "");
  const row = await db.pricingPackage.delete({ where: { id } }).catch(() => null);
  if (!row) return { ok: false, message: "Không tìm thấy gói giá." };
  await auditContent(user, "deleted", "PricingPackage", id, { key: row.key });
  refreshContent("pricing");
  revalidatePath("/admin/pricing");
  return { ok: true };
}
