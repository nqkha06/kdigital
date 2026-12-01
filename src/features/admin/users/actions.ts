"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { audit } from "@/server/audit";
import { can, getCurrentUser } from "@/server/auth";
import { hashPassword, verifyPassword } from "@/server/auth/password";
import { destroyUserSessions } from "@/server/auth/session";
import { db } from "@/server/db";
import { getRequestMeta } from "@/server/request-meta";

export type UserActionState = { ok?: boolean; error?: string; fieldErrors?: Record<string, string[] | undefined> } | undefined;

const ROLES = ["ADMIN", "EDITOR", "SALES"] as const;
const password = z
  .string()
  .min(10, "Mật khẩu tối thiểu 10 ký tự.")
  .max(200)
  .refine((v) => /[a-zA-Z]/.test(v) && /\d/.test(v), "Mật khẩu cần có cả chữ và số.");

async function authorizeAdmin() {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  return can(user.role, "users.manage") ? user : null;
}

const invalid = (error: z.ZodError): UserActionState => ({
  error: "Vui lòng kiểm tra lại thông tin.",
  fieldErrors: z.flattenError(error).fieldErrors as Record<string, string[] | undefined>,
});

/* ------------------------------------------------------------ Tạo user */

const createSchema = z.object({
  name: z.string().trim().min(2, "Vui lòng nhập tên.").max(120),
  email: z.email("Email chưa đúng định dạng.").trim().toLowerCase(),
  role: z.enum(ROLES),
  password,
});

export async function createUser(_prev: UserActionState, formData: FormData): Promise<UserActionState> {
  const actor = await authorizeAdmin();
  if (!actor) return { error: "Bạn không có quyền quản lý người dùng." };
  const parsed = createSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return invalid(parsed.error);
  const { name, email, role } = parsed.data;

  if (await db.user.findUnique({ where: { email }, select: { id: true } })) {
    return { error: "Email này đã có tài khoản.", fieldErrors: { email: ["Email này đã có tài khoản."] } };
  }

  const created = await db.user.create({
    data: { name, email, role, passwordHash: await hashPassword(parsed.data.password) },
    select: { id: true },
  });
  const { ipHash } = await getRequestMeta();
  await audit({ actorId: actor.id, action: "user.created", entityType: "User", entityId: created.id, metadata: { email, role }, ipHash });
  revalidatePath("/admin/users");
  return { ok: true };
}

/* ------------------------------------------------------- Sửa user */

const updateSchema = z.object({
  id: z.string().min(1).max(40),
  name: z.string().trim().min(2, "Vui lòng nhập tên.").max(120),
  role: z.enum(ROLES),
  isActive: z.enum(["true", "false"]).transform((v) => v === "true"),
  newPassword: z.union([z.literal(""), password]).optional(),
});

export async function updateUser(_prev: UserActionState, formData: FormData): Promise<UserActionState> {
  const actor = await authorizeAdmin();
  if (!actor) return { error: "Bạn không có quyền quản lý người dùng." };
  const parsed = updateSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return invalid(parsed.error);
  const { id, name, role, isActive, newPassword } = parsed.data;

  const target = await db.user.findUnique({ where: { id }, select: { id: true, role: true, isActive: true, name: true } });
  if (!target) return { error: "Không tìm thấy người dùng." };

  if (id === actor.id && (role !== target.role || !isActive)) {
    return { error: "Bạn không thể tự đổi vai trò hoặc khoá tài khoản của chính mình." };
  }
  // Luôn giữ ít nhất một quản trị viên đang hoạt động.
  const losesAdmin = target.role === "ADMIN" && target.isActive && (role !== "ADMIN" || !isActive);
  if (losesAdmin) {
    const activeAdmins = await db.user.count({ where: { role: "ADMIN", isActive: true } });
    if (activeAdmins <= 1) return { error: "Cần giữ ít nhất một quản trị viên đang hoạt động." };
  }

  await db.user.update({
    where: { id },
    data: { name, role, isActive, ...(newPassword ? { passwordHash: await hashPassword(newPassword) } : {}) },
  });
  // Khoá tài khoản, đổi quyền hoặc đặt lại mật khẩu → đăng xuất mọi phiên của người đó.
  if (!isActive || newPassword || role !== target.role) await destroyUserSessions(id);

  const { ipHash } = await getRequestMeta();
  await audit({
    actorId: actor.id,
    action: "user.updated",
    entityType: "User",
    entityId: id,
    metadata: {
      ...(role !== target.role ? { role: { from: target.role, to: role } } : {}),
      ...(isActive !== target.isActive ? { isActive } : {}),
      ...(name !== target.name ? { name } : {}),
      ...(newPassword ? { passwordReset: true } : {}),
    },
    ipHash,
  });
  revalidatePath("/admin/users");
  return { ok: true };
}

/* ------------------------------------------------ Đổi mật khẩu của tôi */

const changeSchema = z
  .object({ currentPassword: z.string().min(1, "Vui lòng nhập mật khẩu hiện tại."), newPassword: password, confirm: z.string() })
  .refine((v) => v.newPassword === v.confirm, { path: ["confirm"], message: "Mật khẩu nhập lại không khớp." });

export async function changeOwnPassword(_prev: UserActionState, formData: FormData): Promise<UserActionState> {
  const actor = await getCurrentUser();
  if (!actor) redirect("/admin/login");
  const parsed = changeSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return invalid(parsed.error);

  const record = await db.user.findUnique({ where: { id: actor.id }, select: { passwordHash: true } });
  if (!record || !(await verifyPassword(parsed.data.currentPassword, record.passwordHash))) {
    return { error: "Mật khẩu hiện tại không đúng.", fieldErrors: { currentPassword: ["Mật khẩu hiện tại không đúng."] } };
  }

  await db.user.update({ where: { id: actor.id }, data: { passwordHash: await hashPassword(parsed.data.newPassword) } });
  // Giữ phiên hiện tại, đăng xuất các thiết bị khác.
  await destroyUserSessions(actor.id, actor.sessionId);
  const { ipHash } = await getRequestMeta();
  await audit({ actorId: actor.id, action: "user.password_changed", entityType: "User", entityId: actor.id, ipHash });
  return { ok: true };
}
