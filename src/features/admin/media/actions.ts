"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { imageSize } from "image-size";
import { z } from "zod";

import { db } from "@/server/db";
import { logger } from "@/server/logger";
import { deleteObject, putObject } from "@/server/storage";
import { auditContent, authorizeAction, isDenied, type CrudState } from "../content/server";

const MAX_BYTES = 5 * 1024 * 1024;

/** Nhận diện định dạng bằng "magic bytes" — không tin vào phần mở rộng hay MIME do trình duyệt gửi. */
function sniff(buf: Buffer): { ext: string; mime: string } | null {
  if (buf.length < 12) return null;
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { ext: "jpg", mime: "image/jpeg" };
  if (buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { ext: "png", mime: "image/png" };
  if (buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP") return { ext: "webp", mime: "image/webp" };
  if (buf.subarray(0, 4).toString("ascii") === "GIF8") return { ext: "gif", mime: "image/gif" };
  if (buf.subarray(4, 12).toString("ascii") === "ftypavif") return { ext: "avif", mime: "image/avif" };
  return null; // SVG và định dạng khác bị từ chối (SVG có thể chứa script).
}

export type UploadResult = { ok: true; asset: { id: string; url: string; filename: string; width: number | null; height: number | null } } | { ok: false; message: string };

/** Tải lên một ảnh. Gọi từng file một từ client để giữ dưới giới hạn body của Server Action. */
export async function uploadMedia(formData: FormData): Promise<UploadResult> {
  const user = await authorizeAction("media.manage");
  if (isDenied(user)) return { ok: false, message: "Bạn không có quyền tải ảnh lên." };

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { ok: false, message: "Chưa chọn ảnh." };
  if (file.size > MAX_BYTES) return { ok: false, message: `“${file.name}” lớn hơn 5MB.` };

  const buf = Buffer.from(await file.arrayBuffer());
  const kind = sniff(buf);
  if (!kind) return { ok: false, message: `“${file.name}” không phải ảnh JPG, PNG, WebP, GIF hoặc AVIF.` };

  let width: number | null = null;
  let height: number | null = null;
  try {
    const dim = imageSize(buf);
    width = dim.width ?? null;
    height = dim.height ?? null;
  } catch {
    return { ok: false, message: `Không đọc được “${file.name}”. Tệp có thể bị hỏng.` };
  }

  const now = new Date();
  const key = `${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, "0")}/${randomBytes(9).toString("base64url").toLowerCase().replace(/[^a-z0-9]/g, "x")}.${kind.ext}`;
  const filename = file.name.replace(/[^\p{L}\p{N}._ -]/gu, "").slice(0, 200) || `image.${kind.ext}`;
  const alt = String(formData.get("alt") ?? "").trim().slice(0, 200);

  try {
    const url = await putObject(key, buf, kind.mime);
    const asset = await db.mediaAsset.create({
      data: { key, url, filename, mimeType: kind.mime, size: file.size, width, height, alt, uploadedById: user.id },
      select: { id: true, url: true, filename: true, width: true, height: true },
    });
    await auditContent(user, "created", "MediaAsset", asset.id, { filename, size: file.size });
    revalidatePath("/admin/media");
    return { ok: true, asset };
  } catch (error) {
    logger.error("media.upload_failed", { error });
    return { ok: false, message: "Tải ảnh lên thất bại. Kiểm tra cấu hình lưu trữ rồi thử lại." };
  }
}

const altSchema = z.object({ id: z.string().min(1).max(40), alt: z.string().trim().max(200, "Mô tả tối đa 200 ký tự.") });

export async function updateMediaAlt(_prev: CrudState, formData: FormData): Promise<CrudState> {
  const user = await authorizeAction("media.manage");
  if (isDenied(user)) return user.denied;
  const parsed = altSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ." };
  await db.mediaAsset.update({ where: { id: parsed.data.id }, data: { alt: parsed.data.alt } });
  revalidatePath("/admin/media");
  return { ok: true, message: "Đã lưu mô tả." };
}

export async function deleteMedia(_prev: CrudState, formData: FormData): Promise<CrudState> {
  const user = await authorizeAction("media.manage");
  if (isDenied(user)) return user.denied;
  const id = String(formData.get("id") ?? "");
  const asset = await db.mediaAsset.findUnique({ where: { id }, select: { key: true, url: true, filename: true } });
  if (!asset) return { ok: false, message: "Không tìm thấy ảnh." };

  // Không xoá ảnh đang được dùng — tránh làm hỏng trang công khai.
  const [tpl, prj, post, prjCover] = await Promise.all([
    db.templateImage.count({ where: { url: asset.url } }),
    db.projectImage.count({ where: { url: asset.url } }),
    db.blogPost.count({ where: { OR: [{ coverUrl: asset.url }, { contentHtml: { contains: asset.url } }] } }),
    db.project.count({ where: { coverUrl: asset.url } }),
  ]);
  const usage = tpl + prj + post + prjCover;
  if (usage > 0) return { ok: false, message: `Ảnh đang được dùng ở ${usage} nơi. Gỡ ảnh khỏi nội dung trước khi xoá.` };

  await deleteObject(asset.key);
  await db.mediaAsset.delete({ where: { id } });
  await auditContent(user, "deleted", "MediaAsset", id, { filename: asset.filename });
  revalidatePath("/admin/media");
  return { ok: true, message: "Đã xoá ảnh." };
}

/** Dùng cho hộp chọn ảnh trong các form nội dung. */
export async function listMedia(input: { q?: string; page?: number }) {
  const user = await authorizeAction("media.manage");
  if (isDenied(user)) return { items: [], total: 0 };
  const page = Math.max(1, Math.min(500, input.page ?? 1));
  const q = input.q?.trim().slice(0, 100);
  const where = q ? { OR: [{ filename: { contains: q, mode: "insensitive" as const } }, { alt: { contains: q, mode: "insensitive" as const } }] } : {};
  const [total, items] = await Promise.all([
    db.mediaAsset.count({ where }),
    db.mediaAsset.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * 24, take: 24, select: { id: true, url: true, filename: true, alt: true, width: true, height: true } }),
  ]);
  return { items, total };
}
