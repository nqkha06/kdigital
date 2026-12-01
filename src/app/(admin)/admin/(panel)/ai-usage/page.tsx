import type { Metadata } from "next";
import Link from "next/link";

import { describeConfig, type TextTask } from "@/server/ai/config";
import { workerStatus } from "@/server/ai/jobs/worker";
import { priceOf } from "@/server/ai/pricing";
import { monthStart } from "@/server/ai/usage";
import { requireUser } from "@/server/auth";
import { db } from "@/server/db";
import { JOB_LABELS } from "@/lib/editorial/labels";
import { Th } from "@/features/admin/content/list-kit";
import { AdminPageHeader, EmptyState, Panel, formatDateTime } from "@/features/admin/ui";

export const metadata: Metadata = { title: "AI: cấu hình & chi phí" };

const TASK_LABEL: Record<TextTask, string> = {
  research: "Nghiên cứu",
  outline: "Dàn ý",
  draft: "Viết bài",
  review: "Biên tập",
  seo: "SEO",
  assist: "Trợ lý trong editor",
  imageConcept: "Đề xuất ảnh",
};

const usd = (n: number | null) => (n === null ? "—" : `$${n.toFixed(n < 1 ? 4 : 2)}`);
const STATUS: Record<string, string> = { QUEUED: "Đang chờ", RUNNING: "Đang chạy", SUCCEEDED: "Xong", FAILED: "Lỗi", CANCELLED: "Đã huỷ" };

/** Quản trị viên xem cấu hình AI (không lộ khoá) và chi phí thực tế ghi nhận theo từng lần gọi. */
export default async function AiUsagePage() {
  await requireUser("ai.manage");
  const cfg = describeConfig();
  const since = monthStart();
  const [byUser, byModel, total, jobs, failures] = await Promise.all([
    db.aiUsage.groupBy({ by: ["userId"], where: { createdAt: { gte: since } }, _sum: { costUsd: true, inputTokens: true, outputTokens: true, images: true }, _count: true }),
    db.aiUsage.groupBy({ by: ["provider", "model", "task"], where: { createdAt: { gte: since } }, _sum: { costUsd: true, inputTokens: true, cachedInputTokens: true, outputTokens: true, webSearches: true, images: true }, _count: true }),
    db.aiUsage.aggregate({ where: { createdAt: { gte: since } }, _sum: { costUsd: true, images: true } }),
    db.aiJob.findMany({ orderBy: { createdAt: "desc" }, take: 30, select: { id: true, kind: true, status: true, errorCode: true, errorMessage: true, costUsd: true, createdAt: true, attempts: true, user: { select: { name: true } }, session: { select: { id: true, title: true } } } }),
    db.aiUsage.count({ where: { createdAt: { gte: since }, ok: false } }),
  ]);
  const users = await db.user.findMany({ where: { id: { in: byUser.map((u) => u.userId).filter((x): x is string => !!x) } }, select: { id: true, name: true } });
  const userName = new Map(users.map((u) => [u.id, u.name]));
  const spent = Number(total._sum.costUsd ?? 0);
  const unpriced = byModel.filter((m) => !priceOf(m.provider, m.model));
  const worker = workerStatus();

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader title="AI: cấu hình & chi phí" description="Cấu hình đọc từ biến môi trường trên máy chủ (xem DEPLOY.md). Chi phí là ước tính theo bảng giá công bố, ghi lại sau mỗi lần gọi nhà cung cấp." />

      <div className="grid gap-4 sm:grid-cols-3">
        <Panel className="p-5">
          <p className="text-sm text-muted-foreground">Chi phí tháng này</p>
          <p className="mt-1 text-2xl font-semibold text-heading">
            {usd(spent)} <span className="text-base font-normal text-muted-foreground">/ ${cfg.limits.monthlyBudgetUsd}</span>
          </p>
        </Panel>
        <Panel className="p-5">
          <p className="text-sm text-muted-foreground">Ảnh đã tạo</p>
          <p className="mt-1 text-2xl font-semibold text-heading">
            {total._sum.images ?? 0} <span className="text-base font-normal text-muted-foreground">/ {cfg.limits.monthlyImageLimit}</span>
          </p>
        </Panel>
        <Panel className="p-5">
          <p className="text-sm text-muted-foreground">Lần gọi lỗi tháng này</p>
          <p className="mt-1 text-2xl font-semibold text-heading">{failures}</p>
        </Panel>
      </div>
      {unpriced.length > 0 && (
        <p className="rounded-lg border border-tone-amber/40 bg-tone-amber-soft p-4 text-sm text-heading">
          Model chưa có trong bảng giá nên không tính được chi phí: {unpriced.map((m) => `${m.provider}:${m.model}`).join(", ")}. Thêm giá qua <code>AI_PRICING_OVERRIDES</code> để ngân sách được kiểm soát đúng.
        </p>
      )}

      <Panel title="Cấu hình">
        <dl className="grid gap-x-8 gap-y-3 p-5 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-muted-foreground">Khoá API</dt>
            <dd className="mt-0.5 text-heading">
              Anthropic: {cfg.keys.anthropic ? "đã cấu hình" : "chưa có"} · OpenAI: {cfg.keys.openai ? "đã cấu hình" : "chưa có"}
            </dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Worker</dt>
            <dd className="mt-0.5 text-heading">{worker ? `Đang chạy (${worker.running}/${cfg.worker.concurrency} tác vụ)` : cfg.worker.enabled ? "Chưa khởi động trên instance này" : "Tắt (AI_WORKER=off)"}</dd>
          </div>
          {cfg.tasks.map((t) => (
            <div key={t.task}>
              <dt className="text-muted-foreground">{TASK_LABEL[t.task]}</dt>
              <dd className="mt-0.5 font-mono text-[0.8125rem] text-heading">{t.model ? `${t.model.provider}:${t.model.model}` : "chưa cấu hình"}</dd>
            </div>
          ))}
          <div>
            <dt className="text-muted-foreground">Tạo ảnh</dt>
            <dd className="mt-0.5 font-mono text-[0.8125rem] text-heading">{cfg.image ? `${cfg.image.provider}:${cfg.image.model}` : "chưa cấu hình"}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Tìm kiếm trực tuyến</dt>
            <dd className="mt-0.5 text-heading">{cfg.webSearch.enabled ? `Bật, tối đa ${cfg.webSearch.maxUses} lượt/lần nghiên cứu` : "Tắt"}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-muted-foreground">Giới hạn</dt>
            <dd className="mt-0.5 text-heading">
              ${cfg.limits.userMonthlyBudgetUsd}/người/tháng · {cfg.limits.userJobsPerHour} tác vụ/người/giờ · tối đa {cfg.limits.maxActiveJobsPerUser} tác vụ chạy cùng lúc mỗi người
            </dd>
          </div>
        </dl>
      </Panel>

      <Panel title="Theo người dùng (tháng này)">
        {byUser.length === 0 ? (
          <EmptyState title="Chưa có lần gọi nào" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-sm">
              <thead className="border-b border-border text-muted-foreground">
                <tr>
                  <Th>Người dùng</Th>
                  <Th className="text-right">Lần gọi</Th>
                  <Th className="text-right">Token vào/ra</Th>
                  <Th className="text-right">Ảnh</Th>
                  <Th className="text-right">Chi phí</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {byUser.map((u) => (
                  <tr key={u.userId ?? "none"}>
                    <td className="px-4 py-2.5 text-heading">{u.userId ? (userName.get(u.userId) ?? "Đã xoá") : "—"}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums">{u._count}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums">
                      {(u._sum.inputTokens ?? 0).toLocaleString("vi-VN")} / {(u._sum.outputTokens ?? 0).toLocaleString("vi-VN")}
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums">{u._sum.images ?? 0}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums">{usd(Number(u._sum.costUsd ?? 0))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Panel title="Theo model và tác vụ (tháng này)">
        {byModel.length === 0 ? (
          <EmptyState title="Chưa có lần gọi nào" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-sm">
              <thead className="border-b border-border text-muted-foreground">
                <tr>
                  <Th>Model</Th>
                  <Th>Tác vụ</Th>
                  <Th className="text-right">Lần gọi</Th>
                  <Th className="text-right">Token vào (cache)/ra</Th>
                  <Th className="text-right">Tìm kiếm</Th>
                  <Th className="text-right">Chi phí</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {byModel.map((m) => (
                  <tr key={`${m.provider}:${m.model}:${m.task}`}>
                    <td className="px-4 py-2.5 font-mono text-[0.8125rem] text-heading">
                      {m.provider}:{m.model}
                    </td>
                    <td className="px-4 py-2.5 text-muted-foreground">{m.task}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums">{m._count}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums">
                      {(m._sum.inputTokens ?? 0).toLocaleString("vi-VN")} ({(m._sum.cachedInputTokens ?? 0).toLocaleString("vi-VN")}) / {(m._sum.outputTokens ?? 0).toLocaleString("vi-VN")}
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums">{m._sum.webSearches ?? 0}</td>
                    <td className="px-4 py-2.5 text-right tabular-nums">{priceOf(m.provider, m.model) ? usd(Number(m._sum.costUsd ?? 0)) : "chưa có giá"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Panel title="Tác vụ gần đây">
        {jobs.length === 0 ? (
          <EmptyState title="Chưa có tác vụ" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead className="border-b border-border text-muted-foreground">
                <tr>
                  <Th>Tác vụ</Th>
                  <Th>Bài</Th>
                  <Th>Người chạy</Th>
                  <Th>Trạng thái</Th>
                  <Th className="text-right">Chi phí</Th>
                  <Th>Lúc</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {jobs.map((j) => (
                  <tr key={j.id}>
                    <td className="px-4 py-2.5 text-heading">{JOB_LABELS[j.kind] ?? j.kind}</td>
                    <td className="max-w-[16rem] truncate px-4 py-2.5">
                      {j.session ? (
                        <Link href={`/admin/studio/${j.session.id}`} className="hover:text-primary">
                          {j.session.title}
                        </Link>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-muted-foreground">{j.user?.name ?? "—"}</td>
                    <td className="px-4 py-2.5">
                      <span className={j.status === "FAILED" ? "text-danger" : "text-muted-foreground"} title={j.errorMessage ?? undefined}>
                        {STATUS[j.status]}
                        {j.errorCode ? ` (${j.errorCode})` : ""}
                        {j.attempts > 1 ? ` · ${j.attempts} lần thử` : ""}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-right tabular-nums">{usd(j.costUsd === null ? null : Number(j.costUsd))}</td>
                    <td className="px-4 py-2.5 text-muted-foreground">{formatDateTime(j.createdAt)}</td>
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
