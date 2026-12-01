import { z } from "zod";

import { trafficGoals, trafficVolumes } from "@/content/traffic";

/**
 * Schema dùng chung client (React Hook Form) và server (Server Action).
 * Server luôn validate lại — không tin dữ liệu từ trình duyệt.
 */

const phoneRegex = /^[0-9+().\s-]{8,20}$/;

const contactFields = {
  fullName: z.string().trim().min(2, "Vui lòng nhập họ tên.").max(120, "Họ tên quá dài."),
  email: z.email("Email chưa đúng định dạng.").trim().max(254),
  phone: z
    .string()
    .trim()
    .max(20)
    .refine((v) => v === "" || phoneRegex.test(v), "Số điện thoại chưa đúng định dạng.")
    .optional(),
  /** Honeypot: trường ẩn, người thật để trống. */
  website: z.string().max(0).optional(),
  /** Thời điểm form được hiển thị (ms) — gửi quá nhanh nghĩa là bot. */
  startedAt: z.number().int().positive(),
};

const ids = <T extends readonly { id: string }[]>(list: T) => list.map((o) => o.id) as [string, ...string[]];

export const quoteSchema = z.object({
  ...contactFields,
  company: z.string().trim().max(160).optional(),
  templateSlug: z.string().trim().max(80).optional(),
  serviceSlug: z.string().trim().max(80).optional(),
  customization: z.enum(["standard", "expanded"]),
  features: z.array(z.string().trim().max(40)).max(12),
  message: z.string().trim().max(3000, "Nội dung tối đa 3.000 ký tự.").optional(),
}).superRefine((data, ctx) => {
  if (!data.templateSlug && !data.message?.trim()) {
    ctx.addIssue({ code: "custom", path: ["message"], message: "Vui lòng mô tả website bạn cần thiết kế." });
  }
  if (new Set(data.features).size !== data.features.length) {
    ctx.addIssue({ code: "custom", path: ["features"], message: "Danh sách tính năng không hợp lệ." });
  }
});

export const contactSchema = z.object({
  ...contactFields,
  company: z.string().trim().max(160).optional(),
  message: z.string().trim().min(10, "Vui lòng mô tả ngắn nhu cầu (ít nhất 10 ký tự).").max(3000, "Nội dung tối đa 3.000 ký tự."),
});

export const trafficSchema = z.object({
  ...contactFields,
  websiteUrl: z
    .string()
    .trim()
    .min(4, "Vui lòng nhập địa chỉ website.")
    .max(255)
    .transform((v) => (/^https?:\/\//i.test(v) ? v : `https://${v}`))
    .pipe(z.url({ protocol: /^https?$/, error: "Địa chỉ website chưa hợp lệ." })),
  goal: z.enum(ids(trafficGoals), { error: "Vui lòng chọn mục tiêu." }),
  monthlyVolume: z.enum(ids(trafficVolumes)).optional(),
  packageId: z.string().trim().max(40).optional(),
  message: z.string().trim().max(3000, "Nội dung tối đa 3.000 ký tự.").optional(),
});

export type QuoteInput = z.input<typeof quoteSchema>;
export type ContactInput = z.input<typeof contactSchema>;
export type TrafficInput = z.input<typeof trafficSchema>;

/** Kết quả trả về từ Server Action cho form. */
export type FormResult =
  | { ok: true }
  | { ok: false; message: string; fieldErrors?: Record<string, string[] | undefined> };
