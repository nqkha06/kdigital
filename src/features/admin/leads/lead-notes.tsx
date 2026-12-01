import { formatDateTime } from "@/features/admin/ui";

/** Danh sách ghi chú chăm sóc (mới nhất trước). */
export function LeadNotes({
  notes,
}: {
  notes: { id: string; body: string; createdAt: Date; author: { name: string } | null }[];
}) {
  if (notes.length === 0) {
    return <p className="px-5 pb-5 text-sm text-muted-foreground">Chưa có ghi chú. Ghi lại mỗi lần liên hệ để cả nhóm cùng nắm.</p>;
  }
  return (
    <ol className="divide-y divide-border border-t border-border">
      {notes.map((n) => (
        <li key={n.id} className="px-5 py-4">
          <p className="text-xs text-muted-foreground">
            <span className="font-medium text-heading">{n.author?.name ?? "Tài khoản đã xoá"}</span>, {formatDateTime(n.createdAt)}
          </p>
          <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-foreground">{n.body}</p>
        </li>
      ))}
    </ol>
  );
}

const actionLabels: Record<string, string> = {
  "lead.status_changed": "Đổi trạng thái",
  "lead.deleted": "Xoá yêu cầu",
};

/** Lịch sử thao tác trên một bản ghi (từ AuditLog). */
export function LeadHistory({
  entries,
  formatStatus,
}: {
  entries: { id: string; action: string; createdAt: Date; metadata: unknown; actor: { name: string } | null }[];
  formatStatus: (s: string) => string;
}) {
  if (entries.length === 0) return <p className="p-5 text-sm text-muted-foreground">Chưa có thao tác nào.</p>;
  return (
    <ol className="divide-y divide-border">
      {entries.map((e) => {
        const meta = (e.metadata ?? {}) as { from?: string; to?: string };
        return (
          <li key={e.id} className="px-5 py-3 text-sm">
            <span className="font-medium text-heading">{e.actor?.name ?? "Hệ thống"}</span>{" "}
            <span className="text-foreground">
              {actionLabels[e.action] ?? e.action}
              {meta.from && meta.to ? `: ${formatStatus(meta.from)} → ${formatStatus(meta.to)}` : ""}
            </span>
            <p className="text-xs text-muted-foreground">{formatDateTime(e.createdAt)}</p>
          </li>
        );
      })}
    </ol>
  );
}
