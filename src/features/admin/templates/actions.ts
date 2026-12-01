"use server";

import { readFile } from "node:fs/promises";
import path from "node:path";
import { imageSize } from "image-size";
import { redirect } from "next/navigation";
import { z } from "zod";

import { templateSearchText } from "@/lib/search-text";
import { db } from "@/server/db";
import { auditContent, authorizeAction, formObject, invalid, isDenied, refreshContent, uniqueError, zf, type CrudState } from "../content/server";

const imageUrl = z
  .string()
  .trim()
  .min(1, "Thiếu đường dẫn ảnh.")
  .max(500)
  .refine((u) => /^https?:\/\//i.test(u) || (u.startsWith("/") && !u.startsWith("//")), "Đường dẫn ảnh phải bắt đầu bằng https:// hoặc /");

/** Danh sách ảnh gửi từ TemplateImagesField (JSON). */
const imagesField = z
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
          url: imageUrl,
          alt: z.string().trim().max(200).default(""),
          label: z.string().trim().max(80).default(""),
          kind: z.enum(["COVER", "FULL_PAGE", "SCREEN"]),
          device: z.enum(["DESKTOP", "MOBILE"]),
        }),
      )
      .max(40, "Tối đa 40 ảnh.")
      .superRefine((list, ctx) => {
        for (const device of ["DESKTOP", "MOBILE"] as const) {
          for (const kind of ["COVER", "FULL_PAGE"] as const) {
            if (list.filter((i) => i.device === device && i.kind === kind).length > 1) {
              ctx.addIssue({ code: "custom", message: `Chỉ một ảnh ${kind === "COVER" ? "đại diện" : "toàn trang"} cho ${device === "DESKTOP" ? "desktop" : "mobile"}.` });
            }
          }
        }
      }),
  );

const schema = z.object({
  id: z.string().optional(),
  intent: z.enum(["save", "draft", "publish"]).default("save"),
  code: zf.optionalText(24),
  name: zf.text(120, "Tên mẫu"),
  slug: zf.slug,
  categoryId: z.string().min(1, "Vui lòng chọn danh mục."),
  industry: zf.text(120, "Ngành"),
  stageLabel: zf.optionalText(60),
  summary: zf.text(300, "Tóm tắt"),
  description: zf.text(3000, "Mô tả"),
  pages: zf.lines(20, 80),
  features: zf.lines(20, 160),
  priceFrom: zf.optionalPrice,
  priceStatus: z.enum(["PROPOSED", "APPROVED"]),
  customizationScope: zf.lines(12, 200),
  deliveryNotes: zf.optionalText(2000),
  previewNote: zf.optionalText(2000),
  sourceLabel: zf.optionalText(80),
  sourceUrl: zf.url,
  sourceNote: zf.optionalText(600),
  sourceProductRef: zf.optionalText(80),
  demoUrl: zf.url.refine((v) => v === null || /^https?:\/\/[^/]/i.test(v), "Link demo phải bắt đầu bằng https://"),
  featured: zf.checkbox,
  images: imagesField,
  seoTitle: zf.optionalText(120),
  seoDescription: zf.optionalText(300),
  sortOrder: zf.int(0, 999),
});

type ImageInput = z.infer<typeof schema>["images"][number];

/** Đọc kích thước ảnh nội bộ (public/ hoặc thư viện media) để hiển thị đúng tỉ lệ. Ảnh ngoài để trống. */
async function withDimensions(images: ImageInput[]) {
  const mediaRows = await db.mediaAsset.findMany({ where: { url: { in: images.map((i) => i.url) } }, select: { url: true, width: true, height: true } });
  const media = new Map(mediaRows.map((m) => [m.url, m]));
  const publicDir = path.join(process.cwd(), "public");
  return Promise.all(
    images.map(async (image, sortOrder) => {
      let width: number | null = media.get(image.url)?.width ?? null;
      let height: number | null = media.get(image.url)?.height ?? null;
      if (width === null && image.url.startsWith("/") && !image.url.startsWith("/media/")) {
        const file = path.normalize(path.join(publicDir, decodeURIComponent(image.url.split("?")[0])));
        if (file.startsWith(publicDir + path.sep)) {
          try {
            const size = imageSize(await readFile(/*turbopackIgnore: true*/ file));
            width = size.width ?? null;
            height = size.height ?? null;
          } catch {
            // Không đọc được tệp: để trống, giao diện dùng kích thước mặc định theo thiết bị.
          }
        }
      }
      return { ...image, width, height, sortOrder };
    }),
  );
}

export async function saveTemplate(_prev: CrudState, formData: FormData): Promise<CrudState> {
  const user = await authorizeAction("content.manage");
  if (isDenied(user)) return user.denied;
  const parsed = schema.safeParse(formObject(formData));
  if (!parsed.success) return invalid(parsed.error);
  const { id, intent, images, ...data } = parsed.data;

  const category = await db.templateCategory.findUnique({ where: { id: data.categoryId }, select: { name: true } });
  if (!category) return { ok: false, message: "Danh mục không tồn tại.", fieldErrors: { categoryId: ["Danh mục không tồn tại."] } };
  const imageRows = await withDimensions(images);
  const searchText = templateSearchText({ ...data, categoryName: category.name });

  const existing = id ? await db.template.findUnique({ where: { id }, select: { slug: true, isPublished: true, publishedAt: true } }) : null;
  if (id && !existing) return { ok: false, message: "Không tìm thấy website mẫu." };
  const isPublished = intent === "publish" ? true : intent === "draft" ? false : (existing?.isPublished ?? false);
  const publishedAt = isPublished ? (existing?.publishedAt ?? new Date()) : existing?.publishedAt ?? null;

  let savedId = id;
  try {
    if (id) {
      await db.$transaction([
        db.template.update({ where: { id }, data: { ...data, searchText, isPublished, publishedAt } }),
        db.templateImage.deleteMany({ where: { templateId: id } }),
        db.templateImage.createMany({ data: imageRows.map((r) => ({ ...r, templateId: id })) }),
      ]);
    } else {
      savedId = (await db.template.create({ data: { ...data, searchText, isPublished, publishedAt, images: { create: imageRows } }, select: { id: true } })).id;
    }
  } catch (error) {
    return (
      uniqueError(error, "slug", "Slug hoặc mã mẫu đã được dùng.") ?? { ok: false, message: "Không lưu được. Vui lòng thử lại." }
    );
  }

  await auditContent(user, id ? "updated" : "created", "Template", savedId!, { slug: data.slug, isPublished });
  const oldSlug = existing?.slug;
  refreshContent("templates", `template:${data.slug}`, ...(oldSlug && oldSlug !== data.slug ? [`template:${oldSlug}` as const] : []));
  if (!id) redirect(`/admin/templates/${savedId}?saved=1`);
  return {
    ok: true,
    message: isPublished ? (intent === "publish" && !existing?.isPublished ? "Đã xuất bản website mẫu." : "Đã lưu, mẫu đang hiển thị.") : "Đã lưu bản nháp.",
  };
}

/** Nhân bản mẫu thành bản nháp mới (slug, mã riêng), kèm toàn bộ ảnh. */
export async function duplicateTemplate(_prev: CrudState, formData: FormData): Promise<CrudState> {
  const user = await authorizeAction("content.manage");
  if (isDenied(user)) return user.denied;
  const id = String(formData.get("id") ?? "");
  const source = await db.template.findUnique({ where: { id }, include: { images: { orderBy: { sortOrder: "asc" } }, category: { select: { name: true } } } });
  if (!source) return { ok: false, message: "Không tìm thấy website mẫu." };

  const base = `${source.slug}-ban-sao`.slice(0, 72);
  let slug = base;
  for (let n = 2; await db.template.findUnique({ where: { slug }, select: { id: true } }); n++) slug = `${base}-${n}`;
  const name = `${source.name} (bản sao)`.slice(0, 120);

  const copy = await db.template.create({
    data: {
      slug,
      name,
      categoryId: source.categoryId,
      industry: source.industry,
      stageLabel: source.stageLabel,
      summary: source.summary,
      description: source.description,
      pages: source.pages,
      features: source.features,
      priceFrom: source.priceFrom,
      priceStatus: source.priceStatus,
      customizationScope: source.customizationScope,
      deliveryNotes: source.deliveryNotes,
      previewNote: source.previewNote,
      sourceLabel: source.sourceLabel,
      sourceUrl: source.sourceUrl,
      sourceNote: source.sourceNote,
      sourceProductRef: source.sourceProductRef,
      demoUrl: source.demoUrl,
      seoTitle: source.seoTitle,
      seoDescription: source.seoDescription,
      sortOrder: source.sortOrder,
      featured: false,
      isPublished: false,
      searchText: templateSearchText({ ...source, name, categoryName: source.category.name }),
      images: { create: source.images.map(({ url, alt, label, kind, device, width, height, sortOrder }) => ({ url, alt, label, kind, device, width, height, sortOrder })) },
    },
    select: { id: true },
  });
  await auditContent(user, "created", "Template", copy.id, { slug, duplicatedFrom: source.slug });
  refreshContent("templates");
  redirect(`/admin/templates/${copy.id}?duplicated=1`);
}

export async function deleteTemplate(_prev: CrudState, formData: FormData): Promise<CrudState> {
  const user = await authorizeAction("content.manage");
  if (isDenied(user)) return user.denied;
  const id = String(formData.get("id") ?? "");
  const row = await db.template.delete({ where: { id } }).catch(() => null);
  if (!row) return { ok: false, message: "Không tìm thấy website mẫu." };
  await auditContent(user, "deleted", "Template", id, { slug: row.slug, name: row.name });
  refreshContent("templates", `template:${row.slug}`);
  redirect("/admin/templates");
}
