import type { Metadata } from "next";

import { requireUser } from "@/server/auth";
import { db } from "@/server/db";
import { storageDriver } from "@/server/storage";
import { SearchBar } from "@/features/admin/content/list-kit";
import { MediaItem } from "@/features/admin/media/media-item";
import { MediaUploader } from "@/features/admin/media/uploader";
import { parseListParams } from "@/features/admin/list-params";
import { AdminPageHeader, EmptyState, Pagination, Panel, hrefBuilder } from "@/features/admin/ui";

export const metadata: Metadata = { title: "Thư viện media" };

const PER_PAGE = 24;

export default async function MediaPage({ searchParams }: PageProps<"/admin/media">) {
  await requireUser("media.manage");
  const raw = await searchParams;
  const { q, page } = parseListParams(raw, ["createdAt"] as const, "createdAt");
  const where = q ? { OR: [{ filename: { contains: q, mode: "insensitive" as const } }, { alt: { contains: q, mode: "insensitive" as const } }] } : {};
  const [total, rows] = await Promise.all([
    db.mediaAsset.count({ where }),
    db.mediaAsset.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PER_PAGE,
      take: PER_PAGE,
      select: { id: true, url: true, filename: true, alt: true, width: true, height: true, size: true },
    }),
  ]);
  const pageCount = Math.max(1, Math.ceil(total / PER_PAGE));
  const href = hrefBuilder("/admin/media", { q, page: String(page) });
  const driver = storageDriver();

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        title="Thư viện media"
        description={driver === "r2" ? "Ảnh được lưu trên Cloudflare R2." : "Đang lưu ảnh trong thư mục storage/uploads trên máy chủ. Cấu hình R2 trước khi chạy production."}
      />
      <MediaUploader />
      <Panel>
        <SearchBar action="/admin/media" q={q} placeholder="Tên tệp hoặc mô tả…" />
        {rows.length === 0 ? (
          <EmptyState title={q ? "Không có ảnh phù hợp" : "Thư viện trống"} body={q ? "Thử từ khoá khác." : "Kéo thả ảnh vào khung phía trên để bắt đầu."} />
        ) : (
          <ul className="grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-4">
            {rows.map((a) => (
              <MediaItem key={a.id} asset={a} />
            ))}
          </ul>
        )}
        <Pagination page={Math.min(page, pageCount)} pageCount={pageCount} total={total} buildHref={href} />
      </Panel>
    </div>
  );
}
