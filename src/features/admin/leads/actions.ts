"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { audit } from "@/server/audit";
import { can, getCurrentUser } from "@/server/auth";
import type { Permission } from "@/server/auth/permissions";
import { db } from "@/server/db";
import { getRequestMeta } from "@/server/request-meta";
import { LEAD_STATUSES } from "./labels";

export type ActionState = { ok?: boolean; error?: string } | undefined;

const kindSchema = z.enum(["quote", "traffic"]);
type Kind = z.infer<typeof kindSchema>;

const basePath = (kind: Kind) => (kind === "quote" ? "/admin/leads" : "/admin/traffic");
const permission = (kind: Kind): Permission => (kind === "quote" ? "leads.manage" : "traffic.manage");
const entityType = (kind: Kind) => (kind === "quote" ? "QuoteRequest" : "TrafficInquiry");

/** Xác thực + phân quyền trong chính action (không tin vào việc UI đã ẩn nút). */
async function authorize(kind: Kind) {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  if (!can(user.role, permission(kind))) return null;
  return user;
}

const statusSchema = z.object({
  kind: kindSchema,
  id: z.string().min(1).max(40),
  status: z.enum(LEAD_STATUSES),
});

export async function updateLeadStatus(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = statusSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "Dữ liệu không hợp lệ." };
  const { kind, id, status } = parsed.data;
  const user = await authorize(kind);
  if (!user) return { error: "Bạn không có quyền thực hiện thao tác này." };

  const current =
    kind === "quote"
      ? await db.quoteRequest.findUnique({ where: { id }, select: { status: true } })
      : await db.trafficInquiry.findUnique({ where: { id }, select: { status: true } });
  if (!current) return { error: "Không tìm thấy yêu cầu." };
  if (current.status === status) return { ok: true };

  if (kind === "quote") await db.quoteRequest.update({ where: { id }, data: { status } });
  else await db.trafficInquiry.update({ where: { id }, data: { status } });

  const { ipHash } = await getRequestMeta();
  await audit({
    actorId: user.id,
    action: "lead.status_changed",
    entityType: entityType(kind),
    entityId: id,
    metadata: { from: current.status, to: status },
    ipHash,
  });
  revalidatePath(`${basePath(kind)}/${id}`);
  return { ok: true };
}

const noteSchema = z.object({
  kind: kindSchema,
  id: z.string().min(1).max(40),
  body: z.string().trim().min(1, "Ghi chú không được để trống.").max(5000, "Ghi chú tối đa 5.000 ký tự."),
});

export async function addLeadNote(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = noteSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ." };
  const { kind, id, body } = parsed.data;
  const user = await authorize(kind);
  if (!user) return { error: "Bạn không có quyền thực hiện thao tác này." };

  const exists =
    kind === "quote"
      ? await db.quoteRequest.count({ where: { id } })
      : await db.trafficInquiry.count({ where: { id } });
  if (!exists) return { error: "Không tìm thấy yêu cầu." };

  await db.leadNote.create({
    data: { body, authorId: user.id, ...(kind === "quote" ? { quoteRequestId: id } : { trafficInquiryId: id }) },
  });
  revalidatePath(`${basePath(kind)}/${id}`);
  return { ok: true };
}

const deleteSchema = z.object({ kind: kindSchema, id: z.string().min(1).max(40) });

/** Xoá vĩnh viễn — chỉ ADMIN. Ghi nhật ký kèm thông tin cơ bản để truy vết. */
export async function deleteLead(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = deleteSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: "Dữ liệu không hợp lệ." };
  const { kind, id } = parsed.data;
  const user = await authorize(kind);
  if (!user || user.role !== "ADMIN") return { error: "Chỉ quản trị viên được xoá yêu cầu." };

  const snapshot =
    kind === "quote"
      ? await db.quoteRequest.findUnique({ where: { id }, select: { email: true, createdAt: true, type: true } })
      : await db.trafficInquiry.findUnique({ where: { id }, select: { email: true, createdAt: true, websiteUrl: true } });
  if (!snapshot) return { error: "Không tìm thấy yêu cầu." };

  if (kind === "quote") await db.quoteRequest.delete({ where: { id } });
  else await db.trafficInquiry.delete({ where: { id } });

  const { ipHash } = await getRequestMeta();
  await audit({ actorId: user.id, action: "lead.deleted", entityType: entityType(kind), entityId: id, metadata: { ...snapshot }, ipHash });
  redirect(basePath(kind));
}
