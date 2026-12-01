"use client";

import * as React from "react";
import Link from "next/link";
import { AlertTriangle, CheckCircle2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { lintDoc } from "@/lib/editorial/lint";
import { textOf } from "@/lib/editorial/doc";
import { cn } from "@/lib/utils";
import { listRevisionsAction, restoreRevisionAction, saveToBlogAction } from "./actions";
import { useStudio } from "./context";

/**
 * Lưu vào Blog / xuất bản. Xuất bản (hoặc cập nhật bài đang xuất bản) luôn cần người dùng tự xác nhận,
 * kèm danh sách điều cần kiểm tra (nội dung chưa xác minh, thiếu alt…).
 */
export function PublishDialog({ open, onOpenChange, post, onSaved }: { open: boolean; onOpenChange: (o: boolean) => void; post: { id: string; slug: string; status: string } | null; onSaved: () => void }) {
  const s = useStudio();
  const [ack, setAck] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [result, setResult] = React.useState<null | { ok: boolean; message: string; conflict?: boolean; postId?: string }>(null);
  const isLive = post?.status === "PUBLISHED";

  const doc = s.editor?.getJSON() ?? { type: "doc" };
  const words = textOf(doc).split(/\s+/).filter(Boolean).length;
  const unverified = [
    ...(s.review?.issues ?? []).filter((i) => i.kind === "unverified"),
    ...lintDoc(doc).filter((i) => i.kind === "needs_source"),
  ].length;
  const images = JSON.stringify(doc).match(/"type":"image"[^}]*"alt":"(?:\\.|[^"\\])*"/g) ?? [];
  const missingAlt = images.filter((m) => /"alt":""/.test(m)).length;
  const checks = [
    { ok: !!s.title.trim(), label: "Có tiêu đề" },
    { ok: words >= 150, label: `Nội dung ${words.toLocaleString("vi-VN")} từ` },
    { ok: !!(s.meta.excerpt || words), label: "Có tóm tắt (hoặc tự lấy từ đoạn đầu)" },
    { ok: !!(s.meta.seoTitle && s.meta.seoDescription), label: "Đã đặt tiêu đề và mô tả SEO" },
    { ok: !s.cover.url || !!s.cover.alt.trim(), label: s.cover.url ? "Ảnh bìa có mô tả (alt)" : "Chưa có ảnh bìa (không bắt buộc)" },
    { ok: missingAlt === 0, label: missingAlt ? `${missingAlt} ảnh trong bài thiếu alt` : "Ảnh trong bài có alt" },
    { ok: unverified === 0, label: unverified ? `${unverified} chỗ cần kiểm chứng (số liệu/khẳng định)` : "Không còn cảnh báo nội dung chưa xác minh" },
  ];

  // Mở lại hộp thoại → bắt đầu từ trạng thái sạch (điều chỉnh state theo prop, không cần effect).
  const [prevOpen, setPrevOpen] = React.useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setAck(false);
      setResult(null);
    }
  }

  const save = async (publish: boolean, overwrite = false) => {
    setBusy(true);
    setResult(null);
    if (!(await s.flush())) {
      setBusy(false);
      setResult({ ok: false, message: "Chưa lưu được bản làm việc. Thử lại sau giây lát." });
      return;
    }
    const res = await saveToBlogAction({ sessionId: s.sessionId, publish, confirmPublish: publish || (isLive && ack), overwrite });
    setBusy(false);
    if (!res.ok) return setResult({ ok: false, message: res.message });
    if (!res.data.ok) return setResult({ ok: false, message: res.data.message, conflict: !!res.data.conflict });
    setResult({ ok: true, postId: res.data.id, message: res.data.status === "PUBLISHED" ? "Đã cập nhật bài trên website." : "Đã lưu bản nháp vào Blog." });
    onSaved();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title={isLive ? "Cập nhật bài đang xuất bản" : "Lưu vào Blog"} description={isLive ? "Thay đổi sẽ hiển thị ngay trên website sau khi bạn xác nhận." : "Lưu dạng nháp, hoặc xuất bản sau khi kiểm tra."}>
        <ul className="flex flex-col gap-1.5 text-sm">
          {checks.map((c) => (
            <li key={c.label} className={cn("flex items-start gap-2", c.ok ? "text-foreground" : "text-tone-amber")}>
              {c.ok ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" aria-hidden /> : <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />}
              {c.label}
            </li>
          ))}
        </ul>
        <label className="mt-4 flex items-start gap-3 rounded-md bg-surface-2 p-3 text-sm">
          <input type="checkbox" className="mt-0.5 size-4" checked={ack} onChange={(e) => setAck(e.target.checked)} />
          <span>Tôi đã đọc lại bài và kiểm chứng các số liệu, khẳng định và nguồn được trích dẫn. Nội dung không tuyên bố cam kết thứ hạng hay kết quả.</span>
        </label>
        {result && (
          <div role={result.ok ? "status" : "alert"} className={cn("mt-3 rounded-md p-3 text-sm", result.ok ? "bg-success/10 text-success" : "bg-danger/8 text-danger")}>
            {result.message}
            {result.conflict && (
              <div className="mt-2 flex gap-2">
                {post && (
                  <Button asChild size="sm" variant="secondary">
                    <Link href={`/admin/blog/${post.id}`} target="_blank">
                      Xem bản trong Blog
                    </Link>
                  </Button>
                )}
                <Button size="sm" variant="secondary" onClick={() => void save(isLive, true)} disabled={busy || (isLive && !ack)}>
                  Ghi đè bằng bản trong Studio
                </Button>
              </div>
            )}
            {result.ok && result.postId && (
              <Link href={`/admin/blog/${result.postId}`} className="mt-1 block underline">
                Mở trong quản lý Blog
              </Link>
            )}
          </div>
        )}
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Đóng
          </Button>
          {!isLive && (
            <Button variant="secondary" onClick={() => void save(false)} disabled={busy || !s.flags.canPublish}>
              {busy ? "Đang lưu…" : "Lưu bản nháp"}
            </Button>
          )}
          <Button onClick={() => void save(true)} disabled={busy || !ack || !s.flags.canPublish}>
            {isLive ? "Xác nhận cập nhật" : "Xuất bản"}
          </Button>
        </div>
        {!s.flags.canPublish && <p className="mt-2 text-right text-[0.8125rem] text-muted-foreground">Tài khoản của bạn không có quyền quản lý bài viết.</p>}
      </DialogContent>
    </Dialog>
  );
}

const SOURCE_LABEL: Record<string, string> = { MANUAL: "Lưu thủ công", AUTOSAVE: "Tự lưu", AI_DRAFT: "Áp dụng AI", AI_EDIT: "Chỉnh bằng AI", RESTORE: "Khôi phục", IMPORT: "Nhập từ Blog" };

export function HistoryDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const s = useStudio();
  const [items, setItems] = React.useState<{ id: string; version: number; title: string; source: string; note: string | null; createdAt: string; author: string | null }[] | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  const [prevOpen, setPrevOpen] = React.useState(open);
  if (open !== prevOpen) {
    setPrevOpen(open);
    if (open) {
      setItems(null);
      setError(null);
    }
  }
  React.useEffect(() => {
    if (!open) return;
    void s.flush().then(() =>
      listRevisionsAction(s.sessionId).then((r) => {
        if (r.ok) setItems(r.data);
        else setError(r.message);
      }),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps -- chỉ tải khi mở
  }, [open]);

  const restore = async (id: string) => {
    if (!window.confirm("Khôi phục phiên bản này? Nội dung hiện tại vẫn được giữ trong lịch sử.")) return;
    if (!(await s.flush())) return setError("Chưa lưu được nội dung hiện tại.");
    const res = await restoreRevisionAction({ sessionId: s.sessionId, revisionId: id, baseVersion: s.version() });
    if (!res.ok) return setError(res.message);
    if (!res.data.ok) return setError(res.data.message);
    window.location.reload();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent title="Lịch sử phiên bản" description="Tự lưu được gộp tối đa 1 bản mỗi 5 phút; lần áp dụng AI và lưu thủ công luôn có bản riêng.">
        {error && <p className="text-sm text-danger">{error}</p>}
        {!items ? (
          <p className="text-sm text-muted-foreground">Đang tải…</p>
        ) : items.length === 0 ? (
          <p className="text-sm text-muted-foreground">Chưa có phiên bản nào.</p>
        ) : (
          <ul className="flex max-h-[60vh] flex-col divide-y divide-border overflow-y-auto text-sm">
            {items.map((r) => (
              <li key={r.id} className="flex items-center gap-3 py-2.5">
                <div className="min-w-0 flex-1">
                  <p className="text-heading">
                    v{r.version} · {SOURCE_LABEL[r.source] ?? r.source}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(r.createdAt).toLocaleString("vi-VN")}
                    {r.author ? ` · ${r.author}` : ""}
                    {r.note ? ` · ${r.note}` : ""}
                  </p>
                </div>
                {r.version !== s.version() && (
                  <Button size="sm" variant="ghost" onClick={() => void restore(r.id)}>
                    Khôi phục
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  );
}

export function ConflictDialog({ open, message, onReload, onOverwrite }: { open: boolean; message: string; onReload: () => void; onOverwrite: () => void }) {
  return (
    <Dialog open={open}>
      <DialogContent title="Nội dung đã thay đổi ở nơi khác" description={message} onEscapeKeyDown={(e) => e.preventDefault()} onPointerDownOutside={(e) => e.preventDefault()}>
        <p className="text-sm text-muted-foreground">Bản của bạn vẫn còn trên trình duyệt này. Tải bản mới nhất để xem thay đổi (bản của bạn được giữ để khôi phục), hoặc ghi đè nếu chắc chắn bản của bạn là bản đúng.</p>
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <Button variant="secondary" onClick={onOverwrite}>
            Ghi đè bằng bản của tôi
          </Button>
          <Button onClick={onReload}>Tải bản mới nhất</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
