import type { Metadata } from "next";
import Link from "next/link";
import { AlertTriangle } from "lucide-react";

import { describeConfig } from "@/server/ai/config";
import { monthlySpend } from "@/server/ai/usage";
import { can, requireUser } from "@/server/auth";
import { db } from "@/server/db";
import { modeInfo } from "@/lib/editorial/brief";
import { StartForm } from "@/features/ai-studio/start-form";
import { Th } from "@/features/admin/content/list-kit";
import { AdminPageHeader, EmptyState, Panel, formatDateTime } from "@/features/admin/ui";

export const metadata: Metadata = { title: "AI Editorial Studio" };

const usd = (n: number) => `$${n.toFixed(2)}`;

export default async function StudioHomePage({ searchParams }: PageProps<"/admin/studio">) {
  const user = await requireUser("ai.use");
  const { post } = await searchParams;
  const cfg = describeConfig();
  const configured = cfg.tasks.every((t) => t.model);
  const [sessions, posts, mine, all] = await Promise.all([
    db.editorialSession.findMany({
      where: { archivedAt: null },
      orderBy: { updatedAt: "desc" },
      take: 20,
      select: { id: true, title: true, mode: true, updatedAt: true, createdBy: { select: { name: true } }, post: { select: { status: true } } },
    }),
    db.blogPost.findMany({ orderBy: { updatedAt: "desc" }, take: 200, select: { id: true, title: true, status: true } }),
    monthlySpend(user.id),
    monthlySpend(null),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        title="AI Editorial Studio"
        description="Nghiên cứu, lập dàn ý, viết và biên tập bài blog cùng AI. Bài chỉ được lưu dưới dạng nháp cho tới khi bạn xác nhận xuất bản."
        actions={
          can(user.role, "ai.manage") ? (
            <Link href="/admin/ai-usage" className="text-sm font-medium text-primary hover:underline">
              Cấu hình & chi phí AI
            </Link>
          ) : undefined
        }
      />

      {!configured && (
        <div role="status" className="flex gap-3 rounded-lg border border-tone-amber/40 bg-tone-amber-soft p-4 text-sm text-heading">
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-tone-amber" aria-hidden />
          <p>
            Chưa cấu hình nhà cung cấp AI. Quản trị viên cần đặt <code>ANTHROPIC_API_KEY</code> hoặc <code>OPENAI_API_KEY</code> trên máy chủ (xem DEPLOY.md). Bạn vẫn xem được các phiên cũ.
          </p>
        </div>
      )}

      <Panel>
        <div className="p-5">
          <StartForm posts={posts} defaultPostId={typeof post === "string" ? post : undefined} configured={configured} />
        </div>
      </Panel>

      <p className="text-sm text-muted-foreground">
        Chi phí AI tháng này: bạn {usd(mine.costUsd)} / {usd(cfg.limits.userMonthlyBudgetUsd)} · toàn hệ thống {usd(all.costUsd)} / {usd(cfg.limits.monthlyBudgetUsd)} · {all.images}/{cfg.limits.monthlyImageLimit} ảnh
      </p>

      <Panel title="Phiên gần đây">
        {sessions.length === 0 ? (
          <EmptyState title="Chưa có phiên nào" body="Chọn một chế độ ở trên để bắt đầu." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead className="border-b border-border text-muted-foreground">
                <tr>
                  <Th>Bài viết</Th>
                  <Th>Chế độ</Th>
                  <Th>Blog</Th>
                  <Th>Cập nhật</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {sessions.map((s) => (
                  <tr key={s.id} className="hover:bg-surface-2/50">
                    <td className="px-4 py-3">
                      <Link href={`/admin/studio/${s.id}`} className="font-medium text-heading hover:text-primary">
                        {s.title}
                      </Link>
                      <p className="text-xs text-muted-foreground">{s.createdBy?.name ?? "—"}</p>
                    </td>
                    <td className="px-4 py-3 text-muted-foreground">{modeInfo[s.mode].label}</td>
                    <td className="px-4 py-3 text-muted-foreground">{s.post ? (s.post.status === "PUBLISHED" ? "Đã xuất bản" : "Bản nháp") : "Chưa lưu"}</td>
                    <td className="px-4 py-3 text-muted-foreground">{formatDateTime(s.updatedAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}
