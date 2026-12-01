import "server-only";

import { updateTag } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { audit } from "@/server/audit";
import { can, getCurrentUser, type CurrentUser } from "@/server/auth";
import type { Permission } from "@/server/auth/permissions";
import type { ContentTag } from "@/server/content/queries";
import { getRequestMeta } from "@/server/request-meta";

/** Kết quả trả về cho form CRUD (useActionState). */
export type CrudState =
  | { ok: true; message?: string }
  | { ok: false; message: string; fieldErrors?: Record<string, string[] | undefined> }
  | undefined;

/** Xác thực + kiểm tra quyền trong Server Action. Trả về user hoặc trạng thái lỗi. */
export async function authorizeAction(permission: Permission): Promise<CurrentUser | { denied: CrudState }> {
  const user = await getCurrentUser();
  if (!user) redirect("/admin/login");
  if (!can(user.role, permission)) return { denied: { ok: false, message: "Bạn không có quyền thực hiện thao tác này." } };
  return user;
}

export function isDenied(x: CurrentUser | { denied: CrudState }): x is { denied: CrudState } {
  return "denied" in x;
}

export function invalid(error: z.ZodError): CrudState {
  return {
    ok: false,
    message: "Vui lòng kiểm tra lại các trường được đánh dấu.",
    fieldErrors: z.flattenError(error).fieldErrors as Record<string, string[] | undefined>,
  };
}

/** Xoá cache nội dung công khai liên quan (trang cập nhật ngay ở request sau). */
export function refreshContent(...tags: (ContentTag | `${string}:${string}`)[]) {
  for (const tag of tags) updateTag(tag);
}

export async function auditContent(user: CurrentUser, action: "created" | "updated" | "deleted", entityType: string, entityId: string, metadata?: Record<string, unknown>) {
  const { ipHash } = await getRequestMeta();
  await audit({ actorId: user.id, action: `content.${action}`, entityType, entityId, metadata, ipHash });
}

/** Chuyển lỗi unique của Prisma (P2002) thành lỗi trường. */
export function uniqueError(error: unknown, field: string, message: string): CrudState | null {
  if (typeof error === "object" && error && "code" in error && (error as { code: string }).code === "P2002") {
    return { ok: false, message, fieldErrors: { [field]: [message] } };
  }
  return null;
}

/* ------------------------------------------------- Bộ chuyển đổi FormData */

/** FormData → object (giữ nguyên chuỗi; checkbox chưa tick thì không có key). */
export function formObject(formData: FormData) {
  const obj: Record<string, string> = {};
  for (const [k, v] of formData.entries()) if (typeof v === "string") obj[k] = v;
  return obj;
}

export const zf = {
  text: (max: number, label = "Trường này") => z.string().trim().min(1, `${label} không được để trống.`).max(max, `${label} tối đa ${max} ký tự.`),
  optionalText: (max: number) =>
    z
      .string()
      .trim()
      .max(max, `Tối đa ${max} ký tự.`)
      .optional()
      .transform((v) => (v ? v : null)),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(2, "Slug tối thiểu 2 ký tự.")
    .max(80)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug chỉ gồm chữ thường không dấu, số và dấu gạch ngang."),
  checkbox: z
    .string()
    .optional()
    .transform((v) => v === "on" || v === "true"),
  int: (min = 0, max = 100_000) =>
    z.coerce.number().int("Phải là số nguyên.").min(min).max(max),
  /** Số tiền VND hoặc để trống (null). Cho phép nhập "12.000.000". */
  optionalPrice: z
    .string()
    .optional()
    .transform((v) => (v ? v.replace(/[.,\s₫đ]/gi, "") : ""))
    .refine((v) => v === "" || /^\d{1,10}$/.test(v), "Giá phải là số (VND).")
    .transform((v) => (v === "" ? null : Number(v))),
  /** Mỗi dòng một mục. */
  lines: (maxItems = 30, maxLen = 200) =>
    z
      .string()
      .optional()
      .transform((v) =>
        (v ?? "")
          .split("\n")
          .map((l) => l.trim())
          .filter(Boolean),
      )
      .pipe(z.array(z.string().max(maxLen, `Mỗi dòng tối đa ${maxLen} ký tự.`)).max(maxItems, `Tối đa ${maxItems} dòng.`)),
  /** Mỗi dòng "Tiêu đề | Nội dung". */
  pairs: (keys: [string, string], maxItems = 20) =>
    z
      .string()
      .optional()
      .transform((v, ctx) => {
        const rows = (v ?? "")
          .split("\n")
          .map((l) => l.trim())
          .filter(Boolean);
        const out: Record<string, string>[] = [];
        for (const [i, row] of rows.entries()) {
          const idx = row.indexOf("|");
          if (idx === -1) {
            ctx.addIssue({ code: "custom", message: `Dòng ${i + 1} thiếu dấu "|" giữa hai phần.` });
            return z.NEVER;
          }
          out.push({ [keys[0]]: row.slice(0, idx).trim(), [keys[1]]: row.slice(idx + 1).trim() });
        }
        if (out.length > maxItems) {
          ctx.addIssue({ code: "custom", message: `Tối đa ${maxItems} dòng.` });
          return z.NEVER;
        }
        return out;
      }),
  url: z
    .string()
    .trim()
    .max(500)
    .optional()
    .transform((v) => (v ? v : null))
    .refine((v) => v === null || /^https?:\/\//i.test(v) || (v.startsWith("/") && !v.startsWith("//")), "Đường dẫn phải bắt đầu bằng https:// hoặc /"),
};

/** Gallery gửi từ GalleryField (JSON [{url, alt}]). */
export const galleryField = z
  .string()
  .optional()
  .transform((v, ctx) => {
    try {
      return v ? (JSON.parse(v) as unknown) : [];
    } catch {
      ctx.addIssue({ code: "custom", message: "Danh sách ảnh không hợp lệ." });
      return z.NEVER;
    }
  })
  .pipe(
    z
      .array(
        z.object({
          url: z
            .string()
            .trim()
            .max(500)
            .refine((u) => /^https?:\/\//i.test(u) || (u.startsWith("/") && !u.startsWith("//")), "Đường dẫn ảnh không hợp lệ."),
          alt: z.string().trim().max(200).default(""),
        }),
      )
      .max(20, "Tối đa 20 ảnh."),
  );

/** Ngược lại của zf.pairs — để điền vào textarea khi sửa. */
export function pairsToText(items: unknown, keys: [string, string]) {
  if (!Array.isArray(items)) return "";
  return items.map((i) => `${(i as Record<string, string>)[keys[0]] ?? ""} | ${(i as Record<string, string>)[keys[1]] ?? ""}`).join("\n");
}
