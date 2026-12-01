import type { Metadata } from "next";
import Link from "next/link";

import { Sparkles } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/form-controls";
import type { Prisma } from "@/generated/prisma/client";
import { requireUser } from "@/server/auth";
import { db } from "@/server/db";
import { NewButton, PublishPill, SearchBar, Th } from "@/features/admin/content/list-kit";
import { PAGE_SIZE, parseListParams, pickEnum } from "@/features/admin/list-params";
import { AdminPageHeader, EmptyState, Pagination, Panel, SortHeader, formatDateTime, hrefBuilder } from "@/features/admin/ui";

export const metadata: Metadata = { title: "Bài viết" };

const STATUSES = ["DRAFT", "PUBLISHED"] as const;
const SORTS = ["updatedAt", "publishedAt", "title"] as const;

export default async function AdminPostsPage({ searchParams }: PageProps<"/admin/blog">) {
  await requireUser("content.manage");
  const raw = await searchParams;
  const { q, sort, dir, page, skip, take } = parseListParams(raw, SORTS, "updatedAt");
  const status = pickEnum(raw.status, STATUSES);
  const where: Prisma.BlogPostWhereInput = {
    ...(status ? { status } : {}),
    ...(q ? { OR: [{ title: { contains: q, mode: "insensitive" } }, { slug: { contains: q, mode: "insensitive" } }] } : {}),
  };
  const [total, rows] = await Promise.all([
    db.blogPost.count({ where }),
    db.blogPost.findMany({
      where,
      orderBy: [sort === "publishedAt" ? { publishedAt: { sort: dir, nulls: "last" } } : { [sort]: dir }, { id: "desc" }],
      skip,
      take,
      select: { id: true, title: true, slug: true, status: true, publishedAt: true, updatedAt: true, category: { select: { name: true } } },
    }),
  ]);
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const href = hrefBuilder("/admin/blog", { q, status, sort, dir, page: String(page) });

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader title="Bài viết" description="Bài viết blog hiển thị ở /blog." actions={
          <>
            <Button asChild size="sm" variant="secondary">
              <Link href="/admin/studio">
                <Sparkles aria-hidden />
                Viết với AI
              </Link>
            </Button>
            <NewButton href="/admin/blog/new" label="Viết bài mới" />
          </>
        } />
      <Panel>
        <SearchBar action="/admin/blog" q={q} placeholder="Tiêu đề hoặc slug…">
          <label htmlFor="status" className="sr-only">
            Trạng thái
          </label>
          <Select id="status" name="status" defaultValue={status ?? ""} className="md:w-44">
            <option value="">Mọi trạng thái</option>
            <option value="PUBLISHED">Đã xuất bản</option>
            <option value="DRAFT">Bản nháp</option>
          </Select>
        </SearchBar>
        {rows.length === 0 ? (
          <EmptyState title={q || status ? "Không có kết quả" : "Chưa có bài viết"} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead className="border-b border-border text-muted-foreground">
                <tr>
                  <SortHeader label="Bài viết" column="title" sort={sort} dir={dir} buildHref={href} />
                  <Th>Trạng thái</Th>
                  <SortHeader label="Ngày đăng" column="publishedAt" sort={sort} dir={dir} buildHref={href} />
                  <SortHeader label="Cập nhật" column="updatedAt" sort={sort} dir={dir} buildHref={href} />
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.map((r) => (
                  <tr key={r.id} className="hover:bg-surface-2/50">
                    <td className="px-4 py-3">
                      <Link href={`/admin/blog/${r.id}`} className="font-medium text-heading hover:text-primary">
                        {r.title}
                      </Link>
                      <p className="text-xs text-muted-foreground">{r.category?.name ?? "Không có danh mục"}</p>
                    </td>
                    <td className="px-4 py-3">
                      <PublishPill published={r.status === "PUBLISHED"} labels={["Đã xuất bản", "Bản nháp"]} />
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-muted-foreground tabular-nums">{r.publishedAt ? formatDateTime(r.publishedAt) : "—"}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-muted-foreground tabular-nums">{formatDateTime(r.updatedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination page={Math.min(page, pageCount)} pageCount={pageCount} total={total} buildHref={href} />
      </Panel>
    </div>
  );
}
