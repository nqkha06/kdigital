"use client";

import * as React from "react";

import { Button } from "@/components/ui/button";
import { lintDoc, type EditorialIssue } from "@/lib/editorial/lint";
import { cn } from "@/lib/utils";
import { useStudio } from "./context";
import { findText, selectAndReveal } from "./editor-ops";
import { JobStatus } from "./job-card";

const KIND_LABEL: Record<string, string> = {
  cliche: "Sáo rỗng",
  not_only_but_also: "Lặp cấu trúc",
  rhetorical: "Câu hỏi tu từ",
  emoji: "Emoji",
  keyword_stuffing: "Nhồi từ khoá",
  keyword_missing: "Thiếu từ khoá",
  heading_length: "Tiêu đề dài",
  long_paragraph: "Đoạn dài",
  duplicate: "Câu lặp",
  list_overuse: "Lạm dụng danh sách",
  needs_source: "Thiếu nguồn",
  structure: "Cấu trúc",
  coherence: "Mạch lạc",
  spelling: "Chính tả",
  unverified: "Cần xác minh",
  repetition: "Lặp ý",
  tone: "Giọng điệu",
  other: "Khác",
};

/** Bước 4: biên tập. Kiểm tra cứng chạy liên tục trên trình duyệt; nhận xét AI chạy khi bấm. */
export function ReviewPanel() {
  const s = useStudio();
  const [dismissed, setDismissed] = React.useState<Set<string>>(new Set());
  const [live, setLive] = React.useState<EditorialIssue[]>([]);
  const job = s.latest("REVIEW");
  const running = job && (job.status === "QUEUED" || job.status === "RUNNING");

  // Lint lại khi nội dung đổi (gộp nhịp 800ms).
  React.useEffect(() => {
    const ed = s.editor;
    if (!ed) return;
    let t: ReturnType<typeof setTimeout> | null = null;
    const runLint = () => setLive(lintDoc(ed.getJSON(), { primaryKeyword: s.brief.primaryKeyword, language: s.brief.language }));
    runLint();
    const onUpdate = () => {
      if (t) clearTimeout(t);
      t = setTimeout(runLint, 800);
    };
    ed.on("update", onUpdate);
    return () => {
      ed.off("update", onUpdate);
      if (t) clearTimeout(t);
    };
  }, [s.editor, s.brief.primaryKeyword, s.brief.language]);

  const aiIssues = (s.review?.issues ?? []).filter((i) => i.source === "ai");
  const stale = s.review && s.review.version < s.version();
  const issues = [...aiIssues, ...live].filter((i) => !dismissed.has(issueKey(i)));
  const order = { error: 0, warn: 1, info: 2 } as const;
  issues.sort((a, b) => order[a.severity] - order[b.severity]);

  const locate = (i: EditorialIssue) => {
    if (!s.editor || !i.excerpt) return;
    const r = findText(s.editor, i.excerpt);
    if (r) selectAndReveal(s.editor, r);
    else s.notify("Không còn thấy đoạn này trong bài (có thể bạn đã sửa).", "info");
  };

  const apply = (i: EditorialIssue) => {
    if (!s.editor) return;
    const r = findText(s.editor, i.excerpt);
    if (!r) {
      s.notify("Đoạn gốc đã thay đổi nên không áp dụng gợi ý — giữ nguyên chỉnh sửa của bạn.", "error");
      return;
    }
    s.editor.chain().focus().insertContentAt(r, i.replacement).run();
    setDismissed((d) => new Set(d).add(issueKey(i)));
  };

  return (
    <div className="flex flex-col gap-4 text-sm">
      <div className="flex items-center justify-between gap-2">
        <p className="text-muted-foreground">{issues.length ? `${issues.length} gợi ý` : "Chưa có gợi ý nào."}</p>
        <Button size="sm" variant="secondary" disabled={!!running || !s.flags.configured} onClick={() => void s.run({ kind: "REVIEW" })}>
          {s.review ? "AI biên tập lại" : "AI biên tập bài"}
        </Button>
      </div>
      <JobStatus job={job} />
      {s.review && (
        <div className="rounded-md bg-surface-2 p-3">
          <p className="text-foreground">{s.review.summary}</p>
          {stale && <p className="mt-1.5 text-[0.8125rem] text-muted-foreground">Bài đã thay đổi sau lần biên tập này; một số gợi ý có thể không còn đúng.</p>}
        </div>
      )}
      <ul className="flex flex-col gap-2">
        {issues.map((i) => (
          <li key={issueKey(i)} className="rounded-md border border-border p-3">
            <div className="flex items-center gap-2">
              <span className={cn("size-2 shrink-0 rounded-full", i.severity === "error" ? "bg-danger" : i.severity === "warn" ? "bg-tone-amber-solid" : "bg-border-strong")} aria-hidden />
              <span className="text-xs font-medium text-muted-foreground">
                {KIND_LABEL[i.kind] ?? i.kind}
                {i.source === "ai" ? " · AI" : ""}
                <span className="sr-only"> — mức {i.severity === "error" ? "nghiêm trọng" : i.severity === "warn" ? "cảnh báo" : "gợi ý"}</span>
              </span>
            </div>
            <p className="mt-1.5 text-foreground">{i.message}</p>
            {i.excerpt && (
              <button type="button" onClick={() => locate(i)} className="mt-1.5 block w-full rounded bg-surface-2 px-2 py-1 text-left text-[0.8125rem] text-muted-foreground hover:text-heading">
                “{i.excerpt.length > 160 ? `${i.excerpt.slice(0, 160)}…` : i.excerpt}”
              </button>
            )}
            {i.replacement && <p className="mt-1.5 text-[0.8125rem] text-heading">→ {i.replacement}</p>}
            <div className="mt-2 flex gap-2">
              {i.replacement && i.excerpt && (
                <Button size="sm" variant="secondary" onClick={() => apply(i)}>
                  Áp dụng
                </Button>
              )}
              <Button size="sm" variant="ghost" onClick={() => setDismissed((d) => new Set(d).add(issueKey(i)))}>
                Bỏ qua
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

const issueKey = (i: EditorialIssue) => `${i.source}:${i.kind}:${i.excerpt}:${i.message}`;
