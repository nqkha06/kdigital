import "server-only";

import { mkdir, readFile, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import { DeleteObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";

/**
 * Lưu trữ media:
 * - Cloudflare R2 khi có đủ R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET, R2_PUBLIC_URL.
 * - Ngược lại: thư mục local `storage/uploads` (đổi bằng STORAGE_LOCAL_DIR; chỉ nên dùng khi dev), phục vụ qua route /media/[...key].
 */
const localRoot = () => process.env.STORAGE_LOCAL_DIR || path.join(process.cwd(), "storage", "uploads");

function r2Config() {
  const { R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET, R2_PUBLIC_URL } = process.env;
  if (!R2_ACCOUNT_ID || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY || !R2_BUCKET || !R2_PUBLIC_URL) return null;
  return { accountId: R2_ACCOUNT_ID, accessKeyId: R2_ACCESS_KEY_ID, secretAccessKey: R2_SECRET_ACCESS_KEY, bucket: R2_BUCKET, publicUrl: R2_PUBLIC_URL.replace(/\/$/, "") };
}

let client: S3Client | null = null;
function s3(cfg: NonNullable<ReturnType<typeof r2Config>>) {
  client ??= new S3Client({
    region: "auto",
    endpoint: `https://${cfg.accountId}.r2.cloudflarestorage.com`,
    credentials: { accessKeyId: cfg.accessKeyId, secretAccessKey: cfg.secretAccessKey },
  });
  return client;
}

export function storageDriver() {
  return r2Config() ? "r2" : "local";
}

/** Khoá an toàn: chỉ a-z0-9, "/", "-", "." và không có "..". */
export function isSafeKey(key: string) {
  return /^[a-z0-9][a-z0-9/._-]{0,250}$/i.test(key) && !key.includes("..") && !key.startsWith("/");
}

export async function putObject(key: string, body: Buffer, contentType: string) {
  if (!isSafeKey(key)) throw new Error("Khoá lưu trữ không hợp lệ.");
  const cfg = r2Config();
  if (cfg) {
    await s3(cfg).send(
      new PutObjectCommand({ Bucket: cfg.bucket, Key: key, Body: body, ContentType: contentType, CacheControl: "public, max-age=31536000, immutable" }),
    );
    return `${cfg.publicUrl}/${key}`;
  }
  const file = path.join(/*turbopackIgnore: true*/ localRoot(), key);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, body);
  return `/media/${key}`;
}

export async function deleteObject(key: string) {
  if (!isSafeKey(key)) return;
  const cfg = r2Config();
  if (cfg) {
    await s3(cfg).send(new DeleteObjectCommand({ Bucket: cfg.bucket, Key: key }));
    return;
  }
  await unlink(path.join(/*turbopackIgnore: true*/ localRoot(), key)).catch(() => {});
}

export async function readLocalObject(key: string) {
  if (!isSafeKey(key)) return null;
  return readFile(path.join(/*turbopackIgnore: true*/ localRoot(), key)).catch(() => null);
}
