import "server-only";

import { randomBytes } from "node:crypto";

import sharp from "sharp";
import { z } from "zod";

import { docToMarkdown, headingsOf, textOf } from "@/lib/editorial/doc";
import { imagePromptWarnings } from "@/lib/editorial/style-rules";
import type { GeneratedAsset, ImageConcept, MediaData } from "@/lib/editorial/types";
import { db } from "@/server/db";
import { logger } from "@/server/logger";
import { deleteObject, putObject } from "@/server/storage";
import { AiError } from "../errors";
import { briefContext, IMAGE_ART_DIRECTION, IMAGE_PROMPT_SUFFIX, UNTRUSTED_NOTICE, wrapArticle } from "../guidelines";
import type { JobContext } from "../jobs/context";
import { generateImage, generateObject } from "../llm";
import { loadSession, updateWorkerColumns } from "../session-store";
import { slugify } from "./seo";

/**
 * Stage 6 — Media.
 * 1. IMAGE_CONCEPTS: AI đọc bài, đề xuất concept + art direction + prompt (người dùng xem và sửa trước khi tạo).
 * 2. IMAGE: tạo ảnh → tối ưu (WebP, tối đa 1920px, bỏ metadata) → lưu qua storage hiện có → MediaAsset.
 * Ảnh không bao giờ lưu base64 trong database.
 */
const conceptsSchema = z.object({
  concepts: z
    .array(
      z.object({
        placement: z.enum(["featured", "inline"]),
        afterHeading: z.string().max(200),
        purpose: z.string().max(300),
        concept: z.string().max(600),
        medium: z.enum(["photo", "illustration"]),
        composition: z.string().max(300),
        lighting: z.string().max(200),
        palette: z.string().max(200),
        prompt: z.string().max(2000),
        alt: z.string().max(200),
        size: z.enum(["1536x1024", "1024x1024", "1024x1536"]),
        useRealAsset: z.boolean(),
        realAssetNote: z.string().max(300),
      }),
    )
    .max(6),
});

const emptyMedia = (): MediaData => ({ concepts: [], assets: [], conceptsCreatedAt: "" });

export async function runImageConcepts(ctx: JobContext) {
  const sessionId = String(ctx.input.sessionId ?? "");
  const s = await loadSession(sessionId);
  if (!textOf(s.content).trim()) throw new AiError("INPUT_INVALID", { message: "Cần có nội dung bài trước khi đề xuất ảnh." });
  const md = docToMarkdown(s.content);
  const h2s = headingsOf(s.content).filter((h) => h.level === 2).map((h) => h.text);
  const wantFeatured = s.brief.featuredImage;
  const maxInline = s.brief.inlineImages;
  if (!wantFeatured && maxInline === 0) throw new AiError("INPUT_INVALID", { message: "Cấu hình đang tắt ảnh bìa và ảnh trong bài." });

  await ctx.progress(20, "Phân tích nội dung để đề xuất ảnh");
  const res = await generateObject("imageConcept", conceptsSchema, {
    ctx,
    schemaName: "image_concepts",
    system: `Bạn là art director cho một ấn phẩm editorial. Bạn đọc bài trước, rồi mới quyết định ảnh nào thật sự giúp người đọc hiểu hoặc cảm nhận nội dung.\n\n${IMAGE_ART_DIRECTION}\n\n${UNTRUSTED_NOTICE}`,
    prompt: [
      briefContext(s.brief),
      `Phong cách ưu tiên: ${s.brief.imageStyle === "photo" ? "ảnh chụp editorial/tư liệu" : s.brief.imageStyle === "illustration" ? "minh hoạ tối giản" : "tuỳ nội dung"}`,
      `Bài viết "${s.row.title}":\n${wrapArticle(md.length > 30_000 ? md.slice(0, 30_000) : md)}`,
      `Các tiêu đề H2 (afterHeading phải là MỘT trong số này, nguyên văn): ${h2s.map((h) => `"${h}"`).join(", ") || "(không có)"}`,
      `Đề xuất:
- ${wantFeatured ? "1 ảnh bìa (placement=featured, size 1536x1024, afterHeading rỗng)." : "Không cần ảnh bìa."}
- Tối đa ${maxInline} ảnh trong bài (placement=inline), CHỈ ở phần mà hình ảnh thật sự giúp ích. Ít hơn cũng được; không đặt ảnh cho mọi heading.
- concept: mô tả ý tưởng hình ảnh gắn với ý của bài (tránh hình ẩn dụ sáo rỗng như laptop, bắt tay, bóng đèn).
- prompt: prompt tiếng Anh cho mô hình tạo ảnh, mô tả cụ thể chủ thể, bối cảnh thật, góc máy/ống kính, ánh sáng tự nhiên, chất liệu, màu sắc tiết chế. Không yêu cầu chữ, logo, số liệu, màn hình có nội dung.
- alt: mô tả tiếng ${s.brief.language === "en" ? "Anh" : "Việt"} ngắn gọn, cụ thể nội dung ảnh.
- useRealAsset=true khi vị trí đó cần ảnh chụp màn hình thật, biểu đồ số liệu, sản phẩm/thương hiệu thật hoặc chữ chính xác — khi đó ghi realAssetNote gợi ý tư liệu cần chuẩn bị, prompt có thể để trống.`,
    ].join("\n\n"),
  });

  let featured = 0;
  let inline = 0;
  const concepts: ImageConcept[] = [];
  for (const c of res.concepts) {
    if (c.placement === "featured") {
      if (!wantFeatured || featured >= 1) continue;
      featured++;
    } else {
      if (inline >= maxInline) continue;
      inline++;
    }
    concepts.push({
      id: `c${randomBytes(4).toString("hex")}`,
      placement: c.placement,
      afterHeading: c.placement === "inline" && h2s.includes(c.afterHeading.trim()) ? c.afterHeading.trim() : "",
      purpose: c.purpose,
      concept: c.concept,
      medium: c.medium,
      composition: c.composition,
      lighting: c.lighting,
      palette: c.palette,
      prompt: c.prompt.trim(),
      alt: c.alt.trim(),
      size: c.placement === "featured" ? "1536x1024" : c.size,
      useRealAsset: c.useRealAsset,
      realAssetNote: c.realAssetNote,
    });
  }
  await updateWorkerColumns(sessionId, (cur) => {
    const media = (cur.media as MediaData | null) ?? emptyMedia();
    return { media: { ...media, concepts, conceptsCreatedAt: new Date().toISOString() } };
  });
  await ctx.progress(100, "Đã có đề xuất ảnh");
  return { concepts: concepts.length };
}

const refineSchema = z.object({ prompt: z.string().max(2000), alt: z.string().max(200), change: z.string().max(300) });

/** Tối ưu ảnh tạo ra: WebP, tối đa 1920px chiều ngang, bỏ metadata. */
export async function optimizeImage(bytes: Buffer) {
  try {
    const img = sharp(bytes, { failOn: "error" }).rotate().resize({ width: 1920, withoutEnlargement: true });
    const out = await img.webp({ quality: 82, effort: 4 }).toBuffer({ resolveWithObject: true });
    return { buffer: out.data, width: out.info.width, height: out.info.height };
  } catch (e) {
    throw new AiError("INVALID_OUTPUT", { message: "Ảnh trả về bị lỗi, không xử lý được.", detail: e instanceof Error ? e.message : String(e) });
  }
}

export async function runImage(ctx: JobContext) {
  const sessionId = String(ctx.input.sessionId ?? "");
  const conceptId = String(ctx.input.conceptId ?? "");
  let prompt = String(ctx.input.prompt ?? "").trim().slice(0, 3000);
  let alt = String(ctx.input.alt ?? "").trim().slice(0, 200);
  const feedback = String(ctx.input.feedback ?? "").trim().slice(0, 800);
  const size = (["1536x1024", "1024x1024", "1024x1536"].includes(String(ctx.input.size)) ? ctx.input.size : "1536x1024") as ImageConcept["size"];
  const s = await loadSession(sessionId);
  if (!prompt) throw new AiError("INPUT_INVALID", { message: "Prompt ảnh đang trống." });

  if (feedback) {
    await ctx.progress(10, "Điều chỉnh prompt theo góp ý");
    const refined = await generateObject("imageConcept", refineSchema, {
      ctx,
      schemaName: "image_prompt_refine",
      system: `Bạn là art director. Sửa prompt tạo ảnh theo góp ý, giữ những gì góp ý không đụng tới.\n\n${IMAGE_ART_DIRECTION}`,
      prompt: `Prompt hiện tại:\n${prompt}\n\nAlt hiện tại: ${alt}\n\nGóp ý của biên tập viên: ${feedback}\n\nTrả về prompt mới (tiếng Anh), alt mới (tiếng ${s.brief.language === "en" ? "Anh" : "Việt"}) và change: tóm tắt thay đổi.`,
    });
    prompt = refined.prompt.trim() || prompt;
    alt = refined.alt.trim() || alt;
  }

  await ctx.progress(30, "Đang tạo ảnh (thường mất 20–60 giây)");
  const generated = await generateImage({ ctx, size, prompt: `${prompt}\n\n${IMAGE_PROMPT_SUFFIX}` });
  ctx.throwIfCancelled();

  await ctx.progress(80, "Tối ưu và lưu ảnh");
  const opt = await optimizeImage(generated.bytes);
  const now = new Date();
  const key = `${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, "0")}/ai-${randomBytes(9).toString("base64url").toLowerCase().replace(/[^a-z0-9]/g, "x")}.webp`;
  const filename = `${slugify(alt || s.row.title || "anh-ai").slice(0, 60) || "anh-ai"}.webp`;

  let url: string;
  try {
    url = await putObject(key, opt.buffer, "image/webp");
  } catch (e) {
    // Không retry: retry sẽ tạo (và tính tiền) ảnh mới.
    throw new AiError("STORAGE_FAILED", { retryable: false, detail: e instanceof Error ? e.message : String(e) });
  }
  let mediaId: string;
  try {
    const asset = await db.mediaAsset.create({
      data: { key, url, filename, mimeType: "image/webp", size: opt.buffer.length, width: opt.width, height: opt.height, alt, uploadedById: ctx.userId },
      select: { id: true },
    });
    mediaId = asset.id;
  } catch (e) {
    await deleteObject(key).catch(() => {});
    throw new AiError("STORAGE_FAILED", { retryable: false, detail: e instanceof Error ? e.message : String(e) });
  }

  const record: GeneratedAsset = { id: `g${randomBytes(4).toString("hex")}`, conceptId, mediaId, url, alt, prompt, model: generated.model, width: opt.width, height: opt.height, createdAt: now.toISOString() };
  try {
    await updateWorkerColumns(sessionId, (cur) => {
      const media = (cur.media as MediaData | null) ?? emptyMedia();
      return { media: { ...media, assets: [record, ...media.assets].slice(0, 40) } };
    });
  } catch (e) {
    // Ảnh vẫn nằm trong thư viện media; chỉ ghi log.
    logger.warn("ai.image.session_update_failed", { sessionId, mediaId, error: e as Error });
  }
  await ctx.progress(100, "Đã tạo ảnh");
  return { asset: record, warnings: imagePromptWarnings(prompt) };
}
