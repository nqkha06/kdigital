"use server";

import { z } from "zod";

import { calculateCatalogEstimate } from "@/lib/catalog-pricing";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/server/db";
import { logger } from "@/server/logger";
import { notifyAdmin } from "@/server/mailer";
import { rateLimit } from "@/server/rate-limit";
import { getRequestMeta } from "@/server/request-meta";
import { contactSchema, quoteSchema, trafficSchema, type FormResult } from "./schemas";

/** Form được gửi nhanh hơn ngưỡng này (kể từ lúc hiển thị) bị coi là bot. */
const MIN_FILL_MS = 3_000;
const LIMIT = { limit: 5, windowMs: 10 * 60_000 }; // 5 lần / 10 phút / IP / loại form

type Guard = { ok: true; meta: Awaited<ReturnType<typeof getRequestMeta>> } | { ok: false; result: FormResult };

async function guard(kind: string, data: { website?: string; startedAt: number }): Promise<Guard> {
  const meta = await getRequestMeta();

  const limited = rateLimit(`${kind}:${meta.ipHash}`, LIMIT);
  if (!limited.ok) {
    const minutes = Math.ceil(limited.retryAfterMs / 60_000);
    return { ok: false, result: { ok: false, message: `Bạn đã gửi quá nhiều lần. Vui lòng thử lại sau ${minutes} phút.` } };
  }

  // Bot điền trường ẩn hoặc gửi ngay lập tức: trả về "thành công" để không lộ cơ chế chặn, nhưng không lưu.
  if (data.website || Date.now() - data.startedAt < MIN_FILL_MS) {
    logger.warn("lead.spam_blocked", { kind });
    return { ok: false, result: { ok: true } };
  }

  return { ok: true, meta };
}

function invalid(error: z.ZodError): FormResult {
  return {
    ok: false,
    message: "Vui lòng kiểm tra lại các trường được đánh dấu.",
    fieldErrors: z.flattenError(error).fieldErrors as Record<string, string[] | undefined>,
  };
}

const empty = (v: string | undefined) => (v && v.length > 0 ? v : null);

/* ----------------------------------------------------------- Báo giá */

export async function submitQuote(input: unknown, sourcePath?: string): Promise<FormResult> {
  const parsed = quoteSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const data = parsed.data;

  const g = await guard("quote", data);
  if (!g.ok) return g.result;

  try {
    const [template, selectedFeatures, service] = await Promise.all([
      data.templateSlug ? db.template.findFirst({ where: { slug: data.templateSlug, isPublished: true }, select: { id: true, name: true, priceFrom: true, priceStatus: true } }) : Promise.resolve(null),
      db.optionalFeature.findMany({ where: { key: { in: data.features }, isActive: true }, select: { key: true, name: true, priceType: true, price: true, priceStatus: true } }),
      data.serviceSlug && !data.templateSlug ? db.service.findFirst({ where: { slug: data.serviceSlug, isPublished: true }, select: { slug: true, name: true } }) : Promise.resolve(null),
    ]);
    if (data.templateSlug && !template) return { ok: false, message: "Mẫu website này hiện không khả dụng. Vui lòng chọn lại." };
    if (data.serviceSlug && !data.templateSlug && !service) return { ok: false, message: "Dịch vụ này hiện không khả dụng. Vui lòng chọn lại." };
    if (selectedFeatures.length !== data.features.length) return { ok: false, message: "Có tính năng bổ sung không còn khả dụng. Vui lòng chọn lại." };
    const estimate = calculateCatalogEstimate({ template, customization: data.customization, features: selectedFeatures });
    const lead = await db.quoteRequest.create({
      data: {
        type: "QUOTE",
        fullName: data.fullName,
        email: data.email.toLowerCase(),
        phone: empty(data.phone),
        company: empty(data.company),
        websiteType: template ? "template" : service?.slug ?? "custom",
        features: data.features,
        templateId: template?.id ?? null,
        packageId: template ? `template:${data.templateSlug}`.slice(0, 40) : service ? `service:${service.slug}`.slice(0, 40) : null,
        message: empty(data.message),
        estimate: estimate ? (JSON.parse(JSON.stringify(estimate)) as Prisma.InputJsonValue) : undefined,
        sourcePath: sourcePath?.slice(0, 255) ?? null,
        ipHash: g.meta.ipHash,
        userAgent: g.meta.userAgent,
      },
      select: { id: true },
    });

    await notifyAdmin({
      subject: `[KDigital] Yêu cầu báo giá mới — ${data.fullName}`,
      text: [
        `Họ tên: ${data.fullName}`,
        `Email: ${data.email}`,
        `Điện thoại: ${data.phone || "—"}`,
        `Công ty: ${data.company || "—"}`,
        `Mẫu website: ${template?.name ?? "Thiết kế theo yêu cầu"}`,
        `Dịch vụ quan tâm: ${service?.name ?? "—"}`,
        `Tùy chỉnh: ${data.customization === "expanded" ? "Cần trao đổi thêm" : "Theo phạm vi mẫu"}`,
        `Tính năng bổ sung: ${selectedFeatures.map((feature) => feature.name).join(", ") || "—"}`,
        estimate ? `Giá tham khảo từ: ${estimate.minimum.toLocaleString("vi-VN")} đ (cần xác nhận phạm vi)` : "Báo giá theo yêu cầu",
        "",
        data.message || "",
        "",
        `Mã yêu cầu: ${lead.id}`,
      ].join("\n"),
    });

    logger.info("lead.quote_created", { id: lead.id });
    return { ok: true };
  } catch (error) {
    logger.error("lead.quote_failed", { error });
    return { ok: false, message: "Chưa gửi được yêu cầu do lỗi hệ thống. Vui lòng thử lại hoặc liên hệ qua email." };
  }
}

/* ----------------------------------------------------------- Liên hệ */

export async function submitContact(input: unknown, sourcePath?: string): Promise<FormResult> {
  const parsed = contactSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const data = parsed.data;

  const g = await guard("contact", data);
  if (!g.ok) return g.result;

  try {
    const lead = await db.quoteRequest.create({
      data: {
        type: "CONTACT",
        fullName: data.fullName,
        email: data.email.toLowerCase(),
        phone: empty(data.phone),
        company: empty(data.company),
        features: [],
        message: data.message,
        sourcePath: sourcePath?.slice(0, 255) ?? null,
        ipHash: g.meta.ipHash,
        userAgent: g.meta.userAgent,
      },
      select: { id: true },
    });

    await notifyAdmin({
      subject: `[KDigital] Liên hệ mới — ${data.fullName}`,
      text: [
        `Họ tên: ${data.fullName}`,
        `Email: ${data.email}`,
        `Điện thoại: ${data.phone || "—"}`,
        `Công ty: ${data.company || "—"}`,
        "",
        data.message,
        "",
        `Mã yêu cầu: ${lead.id}`,
      ].join("\n"),
    });

    logger.info("lead.contact_created", { id: lead.id });
    return { ok: true };
  } catch (error) {
    logger.error("lead.contact_failed", { error });
    return { ok: false, message: "Chưa gửi được tin nhắn do lỗi hệ thống. Vui lòng thử lại hoặc liên hệ qua email." };
  }
}

/* ------------------------------------------------------- Traffic User */

export async function submitTrafficInquiry(input: unknown, sourcePath?: string): Promise<FormResult> {
  const parsed = trafficSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error);
  const data = parsed.data;

  const g = await guard("traffic", data);
  if (!g.ok) return g.result;

  try {
    const inquiry = await db.trafficInquiry.create({
      data: {
        fullName: data.fullName,
        email: data.email.toLowerCase(),
        phone: empty(data.phone),
        websiteUrl: data.websiteUrl,
        goal: data.goal,
        monthlyVolume: data.monthlyVolume ?? null,
        packageId: empty(data.packageId),
        message: empty(data.message),
        sourcePath: sourcePath?.slice(0, 255) ?? null,
        ipHash: g.meta.ipHash,
        userAgent: g.meta.userAgent,
      },
      select: { id: true },
    });

    await notifyAdmin({
      subject: `[KDigital] Đăng ký Traffic User — ${data.websiteUrl}`,
      text: [
        `Họ tên: ${data.fullName}`,
        `Email: ${data.email}`,
        `Điện thoại: ${data.phone || "—"}`,
        `Website: ${data.websiteUrl}`,
        `Mục tiêu: ${data.goal}`,
        `Khối lượng: ${data.monthlyVolume ?? "—"}`,
        `Gói: ${data.packageId || "—"}`,
        "",
        data.message || "",
        "",
        `Mã yêu cầu: ${inquiry.id}`,
      ].join("\n"),
    });

    logger.info("lead.traffic_created", { id: inquiry.id });
    return { ok: true };
  } catch (error) {
    logger.error("lead.traffic_failed", { error });
    return { ok: false, message: "Chưa gửi được đăng ký do lỗi hệ thống. Vui lòng thử lại hoặc liên hệ qua email." };
  }
}
