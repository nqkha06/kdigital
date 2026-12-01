"use client";

import * as React from "react";
import { generateHTML } from "@tiptap/html";
import { Check, Circle, MoreHorizontal } from "lucide-react";

import { Button } from "@/components/ui/button";
import { editorExtensions } from "@/lib/tiptap/extensions";
import { textOf } from "@/lib/editorial/doc";
import { cn } from "@/lib/utils";
import { markAppliedAction } from "./actions";
import { useStudio, type MainView, type SideTab } from "./context";
import { replaceSection, sectionMarkdown, selectAndReveal } from "./editor-ops";
import { JobStatus } from "./job-card";
import { MediaPanel } from "./media-panel";
import { ReviewPanel } from "./review-panel";
import { SeoPanel } from "./seo-panel";
import { SourceList } from "./prepare-view";

/* ------------------------------------------------------------------ Cột trái */

export function StepNav({ view, headings }: { view: MainView; headings: { level: 2 | 3; text: string; index: number }[] }) {
  const s = useStudio();
  const hasDoc = headings.length > 0 || !!(s.editor && textOf(s.editor.getJSON()).trim());
  const steps: { label: string; done: boolean; active: boolean; go: () => void }[] = [
    { label: "Chuẩn bị & nghiên cứu", done: !!s.research, active: view === "prepare", go: () => s.setView("prepare") },
    { label: "Dàn ý", done: !!s.outlineApprovedAt, active: view === "outline", go: () => s.setView("outline") },
    { label: "Viết & chỉnh sửa", done: hasDoc, active: view === "write", go: () => s.setView("write") },
    { label: "Biên tập", done: !!s.review, active: false, go: () => { s.setView("write"); s.setTab("review"); } },
    { label: "SEO", done: !!s.meta.seoTitle && !!s.meta.seoDescription, active: false, go: () => { s.setView("write"); s.setTab("seo"); } },
    { label: "Hình ảnh", done: !!s.cover.url, active: false, go: () => { s.setView("write"); s.setTab("media"); } },
    { label: "Xem trước & xuất bản", done: false, active: view === "preview", go: () => s.setView("preview") },
  ];
  return (
    <nav className="flex flex-col gap-6 p-4">
      <ol className="flex flex-col gap-0.5">
        {steps.map((st) => (
          <li key={st.label}>
            <button
              type="button"
              onClick={st.go}
              aria-current={st.active ? "step" : undefined}
              className={cn("flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-sm", st.active ? "bg-primary-soft text-primary" : "text-foreground hover:bg-surface-2")}
            >
              {st.done ? <Check className="size-4 shrink-0 text-success" aria-label="Đã có" /> : <Circle className="size-3.5 shrink-0 text-border-strong" aria-hidden />}
              {st.label}
            </button>
          </li>
        ))}
      </ol>
      {headings.length > 0 && (
        <div>
          <p className="px-2 text-xs font-medium text-muted-foreground">Cấu trúc bài</p>
          <ul className="mt-2 flex flex-col">
            {headings.map((h) => (
              <HeadingItem key={`${h.index}-${h.text}`} heading={h} />
            ))}
          </ul>
        </div>
      )}
    </nav>
  );
}

const SECTION_OPS = [
  ["improve", "Cải thiện câu chữ"],
  ["expand", "Mở rộng"],
  ["rewrite", "Viết lại (giữ ý)"],
  ["regenerate", "Viết lại từ đầu"],
] as const;

function HeadingItem({ heading }: { heading: { level: 2 | 3; text: string; index: number } }) {
  const s = useStudio();
  const [open, setOpen] = React.useState(false);
  const go = () => {
    if (!s.editor) return;
    s.setView("write");
    let pos = 0;
    s.editor.state.doc.forEach((_n, offset, i) => {
      if (i === heading.index) pos = offset;
    });
    selectAndReveal(s.editor, { from: pos + 1, to: pos + 1 });
  };
  const runOp = async (op: (typeof SECTION_OPS)[number][0]) => {
    setOpen(false);
    if (!s.editor) return;
    const found = sectionMarkdown(s.editor.getJSON(), heading.text);
    if (!found) return;
    await s.run({ kind: "SECTION", op, heading: heading.text, markdown: found.markdown.slice(0, 30_000), instruction: "" });
    s.setTab("assistant");
  };
  return (
    <li className={cn("group relative", heading.level === 3 && "pl-3")}>
      <div className="flex items-center">
        <button type="button" onClick={go} className={cn("min-w-0 flex-1 truncate rounded-md px-2 py-1 text-left hover:bg-surface-2", heading.level === 2 ? "text-sm text-heading" : "text-[0.8125rem] text-muted-foreground")} title={heading.text}>
          {heading.text || "(trống)"}
        </button>
        {heading.level === 2 && (
          <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label={`Thao tác AI cho phần “${heading.text}”`} className="rounded-md p-1 text-muted-foreground opacity-60 hover:bg-surface-2 hover:opacity-100 group-hover:opacity-100">
            <MoreHorizontal className="size-4" aria-hidden />
          </button>
        )}
      </div>
      {open && (
        <ul className="mb-1 ml-2 flex flex-col border-l border-border pl-2" role="menu">
          {SECTION_OPS.map(([op, label]) => (
            <li key={op} role="none">
              <button type="button" role="menuitem" onClick={() => void runOp(op)} className="w-full rounded px-2 py-1 text-left text-[0.8125rem] text-foreground hover:bg-surface-2" disabled={!s.flags.configured}>
                {label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

/* ------------------------------------------------------------------ Cột phải */

const TABS: [SideTab, string][] = [
  ["assistant", "Trợ lý"],
  ["review", "Biên tập"],
  ["seo", "SEO"],
  ["media", "Ảnh"],
  ["sources", "Nguồn"],
];

export function SidePanel({ tab, onTab }: { tab: SideTab; onTab: (t: SideTab) => void }) {
  return (
    <div className="flex min-h-full flex-col">
      <div role="tablist" aria-label="Công cụ" className="sticky top-0 z-[1] flex border-b border-border bg-surface px-2">
        {TABS.map(([t, label]) => (
          <button
            key={t}
            type="button"
            role="tab"
            id={`tab-${t}`}
            aria-selected={tab === t}
            aria-controls={`panel-${t}`}
            onClick={() => onTab(t)}
            className={cn("-mb-px border-b-2 px-2.5 py-3 text-sm", tab === t ? "border-primary font-medium text-heading" : "border-transparent text-muted-foreground hover:text-heading")}
          >
            {label}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} className="flex-1 p-4">
        {tab === "assistant" && <AssistantPanel />}
        {tab === "review" && <ReviewPanel />}
        {tab === "seo" && <SeoPanel />}
        {tab === "media" && <MediaPanel />}
        {tab === "sources" && <SourcesPanel />}
      </div>
    </div>
  );
}

export function htmlOf(nodes: unknown[]) {
  try {
    return generateHTML({ type: "doc", content: nodes as never }, editorExtensions);
  } catch {
    return "";
  }
}

function AssistantPanel() {
  const s = useStudio();
  const { proposals } = s;
  const hasDoc = !!(s.editor && textOf(s.editor.getJSON()).trim());
  const active = Object.values(s.jobs).filter((j) => (j.status === "QUEUED" || j.status === "RUNNING" || j.status === "FAILED") && ["SECTION", "ASSIST", "DRAFT"].includes(j.kind));
  const recentFailed = active.filter((j) => j.status === "FAILED").sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 1);
  const running = active.filter((j) => j.status !== "FAILED");

  const whole = async (op: "rewrite" | "improve") => {
    if (!window.confirm(op === "rewrite" ? "AI sẽ viết lại toàn bài (giữ nguyên ý). Kết quả hiện thành đề xuất, chưa thay nội dung. Tiếp tục?" : "AI sẽ cải thiện câu chữ toàn bài. Kết quả hiện thành đề xuất, chưa thay nội dung. Tiếp tục?")) return;
    await s.run({ kind: "DRAFT", op });
  };

  return (
    <div className="flex flex-col gap-5">
      {[...running, ...recentFailed].map((j) => (
        <JobStatus key={j.id} job={j} />
      ))}

      {proposals.draft && (
        <section className="rounded-lg border border-primary/30 p-3">
          <h3 className="text-sm font-semibold text-heading">Đề xuất toàn bài</h3>
          {proposals.draft.result.claimsToVerify.length > 0 && <p className="mt-1 text-[0.8125rem] text-tone-amber">{proposals.draft.result.claimsToVerify.length} chỗ AI đánh dấu cần kiểm chứng (xem tab Nguồn sau khi áp dụng).</p>}
          <div className="kd-prose mt-2 max-h-80 overflow-y-auto rounded-md bg-background p-3 text-sm" dangerouslySetInnerHTML={{ __html: htmlOf(proposals.draft.result.doc.content ?? []) }} />
          <p className="mt-2 text-[0.8125rem] text-muted-foreground">Dùng nút ở đầu trình soạn thảo để áp dụng.</p>
        </section>
      )}

      {proposals.sections.map(({ jobId, result }) => (
        <section key={jobId} className="rounded-lg border border-primary/30 p-3">
          <h3 className="text-sm font-semibold text-heading">
            {{ regenerate: "Viết lại từ đầu", expand: "Mở rộng", rewrite: "Viết lại", improve: "Cải thiện" }[result.op]}: “{result.heading || "Mở đầu"}”
          </h3>
          <div className="kd-prose mt-2 max-h-72 overflow-y-auto rounded-md bg-background p-3 text-sm" dangerouslySetInnerHTML={{ __html: htmlOf(result.nodes) }} />
          {result.claimsToVerify.length > 0 && <p className="mt-2 text-[0.8125rem] text-tone-amber">Cần kiểm chứng: {result.claimsToVerify.map((c) => `“${c.excerpt}”`).join("; ")}</p>}
          <div className="mt-3 flex gap-2">
            <Button
              size="sm"
              onClick={() => {
                if (!s.editor) return;
                const r = replaceSection(s.editor, result.heading, result.baseHash, result.nodes);
                if (r === "ok") {
                  void markAppliedAction(jobId);
                  s.setProposals((p) => ({ ...p, sections: p.sections.filter((x) => x.jobId !== jobId) }));
                  s.notify("Đã thay phần này. Ctrl+Z để hoàn tác.", "success");
                } else s.notify(r === "changed" ? "Phần này đã được sửa sau khi gửi cho AI — không thay để tránh mất chỉnh sửa của bạn. Chạy lại thao tác nếu vẫn muốn." : "Không tìm thấy phần này trong bài (có thể tiêu đề đã đổi).", "error");
              }}
            >
              Thay phần này
            </Button>
            <Button size="sm" variant="ghost" onClick={() => s.setProposals((p) => ({ ...p, sections: p.sections.filter((x) => x.jobId !== jobId) }))}>
              Bỏ qua
            </Button>
          </div>
        </section>
      ))}

      {proposals.assists.map((a) => (
        <AssistProposal key={a.jobId} item={a} />
      ))}

      <section className="flex flex-col gap-2 text-sm">
        <h3 className="font-semibold text-heading">Làm việc với AI</h3>
        <p className="text-[0.8125rem] text-muted-foreground">Bôi đen một đoạn trong bài để viết lại, rút gọn, mở rộng, đổi giọng hoặc sửa lỗi. Mở menu “…” cạnh tiêu đề phần ở cột trái để xử lý cả phần.</p>
        {hasDoc && (
          <div className="mt-1 flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" disabled={!s.flags.configured} onClick={() => void whole("improve")}>
              Cải thiện toàn bài
            </Button>
            <Button size="sm" variant="secondary" disabled={!s.flags.configured} onClick={() => void whole("rewrite")}>
              Viết lại toàn bài
            </Button>
          </div>
        )}
        {!hasDoc && (
          <Button size="sm" variant="secondary" className="self-start" onClick={() => s.setView(s.outline ? "outline" : "prepare")}>
            {s.outline ? "Mở dàn ý để viết bài" : "Bắt đầu từ bước chuẩn bị"}
          </Button>
        )}
      </section>
    </div>
  );
}

function AssistProposal({ item }: { item: ReturnType<typeof useStudio>["proposals"]["assists"][number] }) {
  const s = useStudio();
  const { applyAssist } = useAssistApply();
  return (
    <section className="rounded-lg border border-primary/30 p-3">
      <h3 className="text-sm font-semibold text-heading">Đề xuất cho đoạn đã chọn</h3>
      <p className="mt-1 line-clamp-3 text-[0.8125rem] text-muted-foreground">Gốc: “{item.result.original}”</p>
      {item.result.note && <p className="mt-1 text-[0.8125rem] text-tone-amber">{item.result.note}</p>}
      <ul className="mt-2 flex flex-col gap-2">
        {item.result.alternatives.map((alt, i) => (
          <li key={i} className="rounded-md bg-background p-2.5 text-sm">
            <p className="whitespace-pre-wrap text-foreground">{alt}</p>
            <Button size="sm" className="mt-2" onClick={() => applyAssist(item, alt)}>
              Dùng phương án {item.result.alternatives.length > 1 ? i + 1 : "này"}
            </Button>
          </li>
        ))}
      </ul>
      <Button size="sm" variant="ghost" className="mt-2" onClick={() => s.setProposals((p) => ({ ...p, assists: p.assists.filter((x) => x.jobId !== item.jobId) }))}>
        Bỏ qua
      </Button>
    </section>
  );
}

export function useAssistApply() {
  const s = useStudio();
  const applyAssist = React.useCallback(
    async (item: ReturnType<typeof useStudio>["proposals"]["assists"][number], alt: string) => {
      if (!s.editor) return;
      const { markdownToInsert, replaceRange } = await import("./editor-ops");
      const nodes = markdownToInsert(alt, new Set(item.links));
      const r = replaceRange(s.editor, item.range, item.result.original, nodes);
      if (r === "ok") {
        void markAppliedAction(item.jobId);
        s.setProposals((p) => ({ ...p, assists: p.assists.filter((x) => x.jobId !== item.jobId) }));
      } else s.notify("Đoạn gốc đã thay đổi — không thay để tránh ghi đè chỉnh sửa của bạn.", "error");
    },
    [s],
  );
  return { applyAssist };
}

function SourcesPanel() {
  const s = useStudio();
  const draft = s.latest("DRAFT");
  const claims = draft?.status === "SUCCEEDED" ? ((draft.result as { claimsToVerify?: { section: string; excerpt: string; reason: string }[] } | null)?.claimsToVerify ?? []) : [];
  return (
    <div className="flex flex-col gap-5 text-sm">
      {claims.length > 0 && (
        <section>
          <h3 className="font-semibold text-heading">AI đánh dấu cần kiểm chứng</h3>
          <ul className="mt-2 flex flex-col gap-2">
            {claims.map((c, i) => (
              <li key={i} className="rounded-md border border-tone-amber/40 p-2.5">
                <p className="text-foreground">“{c.excerpt}”</p>
                <p className="mt-1 text-[0.8125rem] text-muted-foreground">
                  {c.section} — {c.reason}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}
      {s.research ? (
        <SourceList research={s.research} />
      ) : (
        <p className="text-muted-foreground">Chưa có bước nghiên cứu. Bài viết chưa dựa trên nguồn nào — mọi số liệu cần được kiểm chứng.</p>
      )}
    </div>
  );
}
