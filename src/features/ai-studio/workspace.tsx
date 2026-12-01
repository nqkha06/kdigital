"use client";

import * as React from "react";
import Link from "next/link";
import { EditorContent, useEditor, type JSONContent } from "@tiptap/react";
import { ChevronLeft, Eye, History, PanelLeft, PanelRight, PenLine } from "lucide-react";

import { Button } from "@/components/ui/button";
import { editorExtensions } from "@/lib/tiptap/extensions";
import { headingsOf, isDoc, textOf, type Outline } from "@/lib/editorial/doc";
import type { Brief } from "@/lib/editorial/brief";
import type { DraftResult, JobView, OutlineResult, SessionMeta } from "@/lib/editorial/types";
import { cn } from "@/lib/utils";
import type { SessionView } from "@/server/ai/studio";
import { MediaPickerDialog } from "../admin/media/media-picker";
import { Toolbar } from "../admin/blog/rich-text-editor";
import { applyDraftAction, markAppliedAction } from "./actions";
import { clearBackup, fetchSessionState, readBackup, readBackupRaw, relativeTime, stableJson, useAutosave, useJobs, type SessionState } from "./client";
import { StudioContext, type MainView, type Proposals, type SideTab, type StudioCtx, type StudioFlags } from "./context";
import { ConflictDialog, HistoryDialog, PublishDialog } from "./dialogs";
import { JobStatus } from "./job-card";
import { OutlineView } from "./outline-view";
import { PrepareView } from "./prepare-view";
import { Preview } from "./preview";
import { SelectionAssistant } from "./selection-assistant";
import { SidePanel, StepNav } from "./side-panels";

/**
 * AI Editorial Studio — không gian làm việc 3 cột:
 * trái = các bước + cấu trúc bài; giữa = chuẩn bị / dàn ý / trình soạn thảo / xem trước; phải = trợ lý, biên tập, SEO, ảnh, nguồn.
 * Bản làm việc tự lưu (khoá phiên bản); đề xuất AI không bao giờ ghi đè nội dung khi chưa được xác nhận.
 */
export function Workspace({ initial, jobs: initialJobs, flags, categories }: { initial: SessionView; jobs: JobView[]; flags: StudioFlags; categories: { id: string; name: string }[] }) {
  const sessionId = initial.id;
  const [title, setTitleState] = React.useState(initial.title);
  const [brief, setBrief] = React.useState<Brief>(initial.brief);
  const [meta, setMetaState] = React.useState<SessionMeta>(initial.meta);
  const [cover, setCoverState] = React.useState({ url: initial.coverUrl, alt: initial.coverAlt });
  const [outline, setOutlineState] = React.useState<Outline | null>(initial.outline);
  const [outlineApprovedAt, setOutlineApprovedAt] = React.useState(initial.outlineApprovedAt);
  const [worker, setWorker] = React.useState<Pick<SessionState, "research" | "review" | "seo" | "media" | "post" | "postSyncedAt">>({
    research: initial.research,
    review: initial.review,
    seo: initial.seo,
    media: initial.media,
    post: initial.post,
    postSyncedAt: initial.postSyncedAt,
  });
  const hasContent = !!textOf(initial.content).trim();
  const [view, setView] = React.useState<MainView>(hasContent ? "write" : initial.outline ? "outline" : "prepare");
  const [tab, setTab] = React.useState<SideTab>(initial.mode === "SEO" ? "seo" : "assistant");
  const [panels, setPanels] = React.useState({ left: true, right: true });
  const [notice, setNotice] = React.useState<{ msg: string; tone: "info" | "error" | "success" } | null>(null);
  // Mở lại phiên: hiện lại đề xuất dàn ý/bản nháp chưa được áp dụng.
  const [proposals, setProposals] = React.useState<Proposals>(() => {
    const pending = (kind: string) =>
      initialJobs.filter((j) => j.kind === kind && j.status === "SUCCEEDED" && !(j.result as { appliedAt?: string } | null)?.appliedAt).sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
    const d = pending("DRAFT");
    const o = pending("OUTLINE");
    return {
      draft: d ? { jobId: d.id, result: d.result as DraftResult } : null,
      outline: o && initial.outline ? { jobId: o.id, result: o.result as OutlineResult } : null,
      sections: [],
      assists: [],
    };
  });
  const assistMeta = React.useRef(new Map<string, { range: { from: number; to: number }; links: string[] }>());
  const mergeJobs = React.useRef<(list: JobView[]) => void>(() => {});
  const [dialog, setDialog] = React.useState<null | "publish" | "history">(null);
  const [picker, setPicker] = React.useState(false);
  const [backupDismissed, setBackupDismissed] = React.useState(false);
  const [, forceTick] = React.useReducer((x: number) => x + 1, 0);
  const isDesktop = useIsDesktop();

  const notify = React.useCallback((msg: string, tone: "info" | "error" | "success" = "info") => setNotice({ msg, tone }), []);
  React.useEffect(() => {
    if (!notice) return;
    const t = setTimeout(() => setNotice(null), notice.tone === "error" ? 9000 : 5000);
    return () => clearTimeout(t);
  }, [notice]);

  const editorRef = React.useRef<ReturnType<typeof useEditor>>(null);
  const stateRef = React.useRef({ title, meta, cover, outline });
  React.useEffect(() => {
    stateRef.current = { title, meta, cover, outline };
  });

  const autosave = useAutosave(sessionId, initial.version, () => ({
    title: stateRef.current.title,
    // ProseMirror tạo attrs bằng Object.create(null); Server Action chỉ nhận object thường → sao chép qua JSON.
    content: editorRef.current ? (JSON.parse(JSON.stringify(editorRef.current.getJSON())) as JSONContent) : initial.content,
    outline: stateRef.current.outline,
    meta: stateRef.current.meta,
    coverUrl: stateRef.current.cover.url,
    coverAlt: stateRef.current.cover.alt,
  }));
  const { markDirty } = autosave;

  const editor = useEditor({
    extensions: editorExtensions,
    content: initial.content as JSONContent,
    immediatelyRender: false,
    editorProps: { attributes: { class: "kd-prose mx-auto min-h-[60vh] max-w-[68ch] px-6 py-8 focus:outline-none sm:px-10", "aria-label": "Nội dung bài viết", role: "textbox", "aria-multiline": "true" } },
    onUpdate: () => {
      markDirty();
      forceTick();
    },
  });
  React.useEffect(() => {
    editorRef.current = editor;
  }, [editor]);

  // Bản sao trên trình duyệt khác bản đã lưu (mất mạng/đóng tab giữa chừng) → hỏi khôi phục.
  const backupRaw = React.useSyncExternalStore(
    React.useCallback((cb: () => void) => {
      window.addEventListener("storage", cb);
      return () => window.removeEventListener("storage", cb);
    }, []),
    () => initialBackupRaw(sessionId),
    () => null,
  );
  const [initialContentKey] = React.useState(() => stableJson(initial.content));
  const backup = React.useMemo(() => {
    if (backupDismissed || !backupRaw) return null;
    const b = readBackup(sessionId);
    return b && stableJson(b.payload.content) !== initialContentKey ? b : null;
  }, [backupRaw, backupDismissed, sessionId, initialContentKey]);

  const setTitle = (t: string) => {
    setTitleState(t);
    markDirty();
  };
  const setMeta = (m: SessionMeta) => {
    setMetaState(m);
    markDirty();
  };
  const setCover = (c: { url: string; alt: string }) => {
    setCoverState(c);
    markDirty();
  };
  const setOutline = (o: Outline | null) => {
    setOutlineState(o);
    markDirty();
  };

  const refreshState = React.useCallback(async () => {
    try {
      const s = await fetchSessionState(sessionId);
      setWorker({ research: s.research, review: s.review, seo: s.seo, media: s.media, post: s.post, postSyncedAt: s.postSyncedAt });
      mergeJobs.current(s.jobs);
    } catch (e) {
      notify(e instanceof Error ? e.message : "Không tải được dữ liệu mới.", "error");
    }
  }, [sessionId, notify]);

  const loadContent = React.useCallback(
    (content: unknown, version: number) => {
      if (editor && isDoc(content)) editor.commands.setContent(content as JSONContent, { emitUpdate: false });
      autosave.setVersion(version);
      forceTick();
    },
    [editor, autosave],
  );

  const applyDraft = React.useCallback(
    async (jobId: string, mode: "replace" | "append", doc: JSONContent | undefined) => {
      if (!(await autosave.flush())) {
        notify("Chưa lưu được nội dung hiện tại nên chưa áp dụng bản nháp.", "error");
        return false;
      }
      const res = await applyDraftAction({ sessionId, jobId, baseVersion: autosave.version.current, mode });
      if (!res.ok) {
        notify(res.message, "error");
        return false;
      }
      if (!res.data.ok) {
        notify(res.data.message, "error");
        return false;
      }
      if (mode === "replace" && doc) loadContent(doc, res.data.version);
      else window.location.reload();
      setProposals((p) => ({ ...p, draft: null }));
      setView("write");
      notify("Đã áp dụng bản nháp. Bản trước đó vẫn còn trong Lịch sử.", "success");
      return true;
    },
    [sessionId, autosave, loadContent, notify],
  );

  const onSettled = React.useCallback(
    (job: JobView) => {
      if (job.status === "FAILED") {
        notify(`${job.errorMessage ?? "Tác vụ AI thất bại."}`, "error");
        return;
      }
      if (job.status !== "SUCCEEDED") return;
      switch (job.kind) {
        case "RESEARCH":
        case "REVIEW":
        case "SEO":
        case "IMAGE_CONCEPTS":
        case "IMAGE":
          void refreshState();
          if (job.kind === "REVIEW") setTab("review");
          if (job.kind === "SEO") setTab("seo");
          if (job.kind === "IMAGE_CONCEPTS" || job.kind === "IMAGE") setTab("media");
          break;
        case "OUTLINE": {
          const result = job.result as OutlineResult & { titleAlternatives?: string[] };
          if (!stateRef.current.outline?.sections.length) {
            setOutline(result.outline);
            setOutlineApprovedAt(null);
            void markAppliedAction(job.id);
            if (result.outline.title && !stateRef.current.title.trim()) setTitle(result.outline.title);
          } else setProposals((p) => ({ ...p, outline: { jobId: job.id, result } }));
          setView("outline");
          break;
        }
        case "DRAFT": {
          const result = job.result as DraftResult;
          setProposals((p) => ({ ...p, draft: { jobId: job.id, result } }));
          // Bài đang trống: không có gì để mất → áp dụng luôn (vẫn lưu revision).
          if (!textOf(editorRef.current?.getJSON() ?? { type: "doc" }).trim()) void applyDraft(job.id, "replace", result.doc);
          else setTab("assistant");
          break;
        }
        case "SECTION":
          setProposals((p) => ({ ...p, sections: [{ jobId: job.id, result: job.result as Proposals["sections"][number]["result"] }, ...p.sections] }));
          setTab("assistant");
          break;
        case "ASSIST": {
          const meta = assistMeta.current.get(job.id);
          assistMeta.current.delete(job.id);
          if (meta) setProposals((p) => ({ ...p, assists: [{ jobId: job.id, result: job.result as Proposals["assists"][number]["result"], range: meta.range, links: meta.links }, ...p.assists] }));
          setTab("assistant");
          break;
        }
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps -- setter ổn định
    [notify, refreshState, applyDraft],
  );

  const jobsApi = useJobs(sessionId, initialJobs, onSettled);

  React.useEffect(() => {
    mergeJobs.current = jobsApi.merge;
  }, [jobsApi.merge]);

  const run = React.useCallback<StudioCtx["run"]>(
    async (params, opts) => {
      if (opts?.flush !== false && !(await autosave.flush())) {
        const msg = "Chưa lưu được bản làm việc. Kiểm tra kết nối rồi thử lại.";
        notify(msg, "error");
        return { ok: false, code: "UNSAVED", message: msg };
      }
      const res = await jobsApi.start(params);
      if (!res.ok) notify(res.message, "error");
      return res;
    },
    [autosave, jobsApi, notify],
  );

  const ctx: StudioCtx = {
    sessionId,
    mode: initial.mode,
    flags,
    editor,
    categories,
    title,
    setTitle,
    brief,
    setBrief,
    meta,
    setMeta,
    cover,
    setCover,
    outline,
    setOutline,
    outlineApprovedAt,
    setOutlineApprovedAt,
    research: worker.research,
    review: worker.review,
    seo: worker.seo,
    media: worker.media,
    version: () => autosave.version.current,
    setView,
    setTab: (t) => {
      setTab(t);
      setPanels((p) => ({ ...p, right: true }));
    },
    run,
    jobs: jobsApi.jobs,
    latest: jobsApi.latest,
    cancel: jobsApi.cancel,
    retry: jobsApi.retry,
    proposals,
    setProposals,
    flush: autosave.flush,
    markDirty,
    notify,
    refreshState,
    loadContent,
    registerAssist: (jobId, meta) => {
      assistMeta.current.set(jobId, meta);
    },
  };

  const draftJob = jobsApi.latest("DRAFT");
  const words = editor ? textOf(editor.getJSON()).split(/\s+/).filter(Boolean).length : 0;
  const statusText = {
    saved: autosave.savedAt ? `Đã lưu ${relativeTime(autosave.savedAt)}` : "Đã lưu",
    dirty: "Có thay đổi chưa lưu",
    saving: "Đang lưu…",
    error: "Chưa lưu được",
    conflict: "Xung đột phiên bản",
  }[autosave.status];

  return (
    <StudioContext.Provider value={ctx}>
      <div className="flex h-dvh flex-col bg-background">
        {/* Thanh trên cùng */}
        <header className="flex h-14 shrink-0 items-center gap-2 border-b border-border bg-surface px-3 sm:px-4">
          <Link href="/admin/studio" className="inline-flex items-center gap-1 rounded-md px-2 py-1.5 text-sm text-muted-foreground hover:bg-surface-2 hover:text-heading">
            <ChevronLeft className="size-4" aria-hidden />
            <span className="hidden sm:inline">Studio</span>
          </Link>
          <button type="button" onClick={() => setPanels((p) => ({ ...p, left: !p.left }))} className="hidden size-9 items-center justify-center rounded-md text-muted-foreground hover:bg-surface-2 lg:inline-flex" aria-label={panels.left ? "Ẩn cột trái" : "Hiện cột trái"} aria-pressed={panels.left}>
            <PanelLeft className="size-4" aria-hidden />
          </button>
          <label htmlFor="studio-title" className="sr-only">
            Tiêu đề bài viết
          </label>
          <input
            id="studio-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={200}
            placeholder="Tiêu đề bài viết"
            className="min-w-0 flex-1 truncate rounded-md bg-transparent px-2 py-1.5 text-[0.9375rem] font-semibold text-heading outline-none hover:bg-surface-2 focus-visible:bg-surface-2"
          />
          <span className={cn("hidden whitespace-nowrap text-xs md:inline", autosave.status === "error" || autosave.status === "conflict" ? "text-danger" : "text-muted-foreground")} aria-live="polite">
            {statusText}
            {words > 0 && ` · ${words.toLocaleString("vi-VN")} từ`}
          </span>
          {autosave.status === "error" && (
            <Button size="sm" variant="ghost" onClick={() => void autosave.save("MANUAL")}>
              Thử lưu lại
            </Button>
          )}
          <div className="flex items-center gap-1">
            <Button size="sm" variant="ghost" onClick={() => setView(view === "preview" ? "write" : "preview")} aria-pressed={view === "preview"}>
              {view === "preview" ? <PenLine aria-hidden /> : <Eye aria-hidden />}
              <span className="hidden sm:inline">{view === "preview" ? "Soạn thảo" : "Xem trước"}</span>
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setDialog("history")} aria-label="Lịch sử phiên bản">
              <History aria-hidden />
            </Button>
            <Button size="sm" onClick={() => setDialog("publish")}>
              {worker.post?.status === "PUBLISHED" ? "Cập nhật bài…" : "Lưu vào Blog…"}
            </Button>
            <button type="button" onClick={() => setPanels((p) => ({ ...p, right: !p.right }))} className="hidden size-9 items-center justify-center rounded-md text-muted-foreground hover:bg-surface-2 lg:inline-flex" aria-label={panels.right ? "Ẩn cột phải" : "Hiện cột phải"} aria-pressed={panels.right}>
              <PanelRight className="size-4" aria-hidden />
            </button>
          </div>
        </header>

        {(notice || backup) && (
          <div className="shrink-0 border-b border-border">
            {backup && (
              <div className="flex flex-wrap items-center gap-3 bg-tone-amber-soft px-4 py-2 text-sm text-heading">
                <span>Trình duyệt còn giữ một bản chưa kịp lưu lúc {new Date(backup.savedAt).toLocaleString("vi-VN")}.</span>
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    if (editor && isDoc(backup.payload.content)) editor.commands.setContent(backup.payload.content as JSONContent);
                    setTitleState(backup.payload.title);
                    if (backup.payload.outline) setOutlineState(backup.payload.outline as Outline);
                    setBackupDismissed(true);
                    markDirty();
                  }}
                >
                  Khôi phục bản đó
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    clearBackup(sessionId);
                    setBackupDismissed(true);
                  }}
                >
                  Bỏ qua
                </Button>
              </div>
            )}
            {notice && (
              <div role={notice.tone === "error" ? "alert" : "status"} className={cn("px-4 py-2 text-sm", notice.tone === "error" ? "bg-danger/8 text-danger" : notice.tone === "success" ? "bg-success/10 text-success" : "bg-surface-2 text-heading")}>
                {notice.msg}
              </div>
            )}
          </div>
        )}

        <div className="flex min-h-0 flex-1">
          {isDesktop && panels.left && (
            <aside aria-label="Các bước và cấu trúc bài" className="hidden w-64 shrink-0 overflow-y-auto border-r border-border bg-surface lg:block">
              <StepNav view={view} headings={editor ? headingsOf(editor.getJSON()) : []} />
            </aside>
          )}

          <main className="relative min-w-0 flex-1 overflow-y-auto" id="studio-main">
            {/* Điều hướng bước cho màn hình nhỏ */}
            <div className="sticky top-0 z-10 flex gap-1 overflow-x-auto border-b border-border bg-background/95 px-3 py-2 backdrop-blur lg:hidden">
              {(
                [
                  ["prepare", "Chuẩn bị"],
                  ["outline", "Dàn ý"],
                  ["write", "Soạn thảo"],
                  ["preview", "Xem trước"],
                ] as const
              ).map(([v, label]) => (
                <button key={v} type="button" onClick={() => setView(v)} aria-pressed={view === v} className={cn("whitespace-nowrap rounded-md px-3 py-1.5 text-sm", view === v ? "bg-primary-soft text-primary" : "text-muted-foreground")}>
                  {label}
                </button>
              ))}
            </div>

            {view === "prepare" && <PrepareView />}
            {view === "outline" && <OutlineView />}
            {view === "preview" && <Preview />}
            <div hidden={view !== "write"}>
              {proposals.draft && view === "write" && (
                <div className="border-b border-border bg-primary-soft/40 px-4 py-3 text-sm">
                  <div className="mx-auto flex max-w-[68ch] flex-wrap items-center gap-2">
                    <p className="flex-1 text-heading">
                      {proposals.draft.result.op === "write" ? "Bản nháp AI đã sẵn sàng." : proposals.draft.result.op === "rewrite" ? "Bản viết lại của AI đã sẵn sàng." : "Bản cải thiện của AI đã sẵn sàng."} Nội dung hiện tại sẽ được lưu vào Lịch sử trước khi thay.
                    </p>
                    <Button size="sm" onClick={() => void applyDraft(proposals.draft!.jobId, "replace", proposals.draft!.result.doc)}>
                      Thay nội dung
                    </Button>
                    {proposals.draft.result.op === "write" && (
                      <Button size="sm" variant="secondary" onClick={() => void applyDraft(proposals.draft!.jobId, "append", undefined)}>
                        Nối vào cuối
                      </Button>
                    )}
                    <Button size="sm" variant="ghost" onClick={() => setTab("assistant")}>
                      Xem trước
                    </Button>
                  </div>
                </div>
              )}
              <JobStatus job={draftJob} className="mx-auto mt-4 max-w-[68ch]" />
              {editor && (
                <div className="sticky top-0 z-[5] border-b border-border bg-background lg:top-0">
                  <div className="mx-auto max-w-[76ch]">
                    <Toolbar editor={editor} onPickImage={() => setPicker(true)} />
                  </div>
                </div>
              )}
              <div className="relative" id="studio-editor">
                <EditorContent editor={editor} />
                {editor && <SelectionAssistant />}
              </div>
            </div>
          </main>

          {isDesktop && panels.right && (
            <aside aria-label="Trợ lý AI và cài đặt bài" className="hidden w-[22rem] shrink-0 overflow-y-auto border-l border-border bg-surface lg:block xl:w-[24rem]">
              <SidePanel tab={tab} onTab={setTab} />
            </aside>
          )}
        </div>
        {/* Màn hình nhỏ: panel phải hiển thị dưới dạng vùng cuộn bên dưới */}
        {!isDesktop && (
          <div className="max-h-[45dvh] shrink-0 overflow-y-auto border-t border-border bg-surface">
            <SidePanel tab={tab} onTab={setTab} />
          </div>
        )}
      </div>

      <MediaPickerDialog open={picker} onOpenChange={setPicker} onPick={(a) => editor?.chain().focus().setImage({ src: a.url, alt: a.alt || "" }).run()} />
      <PublishDialog open={dialog === "publish"} onOpenChange={(o) => setDialog(o ? "publish" : null)} post={worker.post} onSaved={() => void refreshState()} />
      <HistoryDialog open={dialog === "history"} onOpenChange={(o) => setDialog(o ? "history" : null)} />
      <ConflictDialog
        open={autosave.status === "conflict"}
        message={autosave.error ?? ""}
        onReload={() => window.location.reload()}
        onOverwrite={() => void autosave.overwrite()}
      />
    </StudioContext.Provider>
  );
}

/** Bản sao dự phòng đọc MỘT lần khi mở trang (bản ghi trong lúc soạn không được coi là bản cần khôi phục). */
const backupAtOpen = new Map<string, string | null>();
function initialBackupRaw(sessionId: string) {
  if (!backupAtOpen.has(sessionId)) backupAtOpen.set(sessionId, readBackupRaw(sessionId));
  return backupAtOpen.get(sessionId) ?? null;
}

/** true khi màn hình ≥ 1024px (lg) — chỉ render panel ở một vị trí để tránh trùng id/trạng thái. */
function useIsDesktop() {
  const subscribe = React.useCallback((cb: () => void) => {
    const mq = window.matchMedia("(min-width: 1024px)");
    mq.addEventListener("change", cb);
    return () => mq.removeEventListener("change", cb);
  }, []);
  return React.useSyncExternalStore(
    subscribe,
    () => window.matchMedia("(min-width: 1024px)").matches,
    () => true,
  );
}
