"use client";

import * as React from "react";
import { ArrowDown, ArrowUp, CheckCircle2, Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/form-controls";
import { textOf, type Outline, type OutlineSection } from "@/lib/editorial/doc";
import { approveOutlineAction, markAppliedAction } from "./actions";
import { useStudio } from "./context";
import { JobStatus } from "./job-card";

const newId = () => `s${Math.random().toString(36).slice(2, 8)}`;

/** Bước 2: sửa và duyệt dàn ý. AI chỉ viết sau khi dàn ý được duyệt. */
export function OutlineView() {
  const s = useStudio();
  const outline = s.outline;
  const outlineJob = s.latest("OUTLINE");
  const draftJob = s.latest("DRAFT");
  const running = (j: typeof outlineJob) => !!j && (j.status === "QUEUED" || j.status === "RUNNING");
  const [busy, setBusy] = React.useState(false);
  const proposal = s.proposals.outline;
  const hasContent = !!(s.editor && textOf(s.editor.getJSON()).trim());
  const sourceIds = new Set((s.research?.sources ?? []).filter((x) => !x.error).map((x) => x.id));

  const set = (o: Outline) => {
    s.setOutline(o);
    s.setOutlineApprovedAt(null);
  };
  const updateSection = (i: number, patch: Partial<OutlineSection>) => outline && set({ ...outline, sections: outline.sections.map((x, k) => (k === i ? { ...x, ...patch } : x)) });
  const move = (i: number, d: -1 | 1) => {
    if (!outline) return;
    const next = [...outline.sections];
    const j = i + d;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j], next[i]];
    set({ ...outline, sections: next });
  };

  const approveAndWrite = async (write: boolean) => {
    if (!outline) return;
    setBusy(true);
    const res = await approveOutlineAction(s.sessionId, outline);
    if (!res.ok) {
      setBusy(false);
      s.notify(res.message, "error");
      return;
    }
    s.setOutline(res.data);
    s.setOutlineApprovedAt(new Date().toISOString());
    if (res.data.title) s.setTitle(res.data.title);
    if (write) {
      const started = await s.run({ kind: "DRAFT", op: "write" });
      if (started.ok) s.setView("write");
    } else s.notify("Đã duyệt dàn ý.", "success");
    setBusy(false);
  };

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6 px-4 py-8 sm:px-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-[-0.01em] text-heading">Dàn ý</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">Sửa tiêu đề, thứ tự và ý chính từng phần. AI viết đúng theo dàn ý bạn duyệt.</p>
        </div>
        <Button variant="secondary" size="sm" disabled={running(outlineJob) || !s.flags.configured} onClick={() => void s.run({ kind: "OUTLINE" })}>
          {outline ? "Đề xuất dàn ý khác" : "Lập dàn ý bằng AI"}
        </Button>
      </header>
      <JobStatus job={outlineJob} />

      {proposal && (
        <div className="rounded-lg border border-primary/30 bg-primary-soft/40 p-4 text-sm">
          <p className="font-medium text-heading">AI đề xuất dàn ý mới: “{proposal.result.outline.title}”</p>
          <ol className="mt-2 list-decimal pl-5 text-foreground">
            {proposal.result.outline.sections.map((x) => (
              <li key={x.id}>{x.heading}</li>
            ))}
          </ol>
          <div className="mt-3 flex gap-2">
            <Button
              size="sm"
              onClick={() => {
                set(proposal.result.outline);
                void markAppliedAction(proposal.jobId);
                s.setProposals((p) => ({ ...p, outline: null }));
              }}
            >
              Dùng dàn ý này
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                void markAppliedAction(proposal.jobId);
                s.setProposals((p) => ({ ...p, outline: null }));
              }}
            >
              Giữ dàn ý hiện tại
            </Button>
          </div>
        </div>
      )}

      {!outline ? (
        <div className="rounded-lg border border-dashed border-border-strong p-8 text-center text-sm text-muted-foreground">
          <p>Chưa có dàn ý.</p>
          <Button className="mt-4" size="sm" variant="secondary" onClick={() => set({ title: s.title, angle: "", sections: [{ id: newId(), heading: "", points: [], subheadings: [], sourceIds: [] }] })}>
            Tự viết dàn ý
          </Button>
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-2">
            <label htmlFor="o-title" className="text-sm font-medium text-heading">
              Tiêu đề bài
            </label>
            <Input id="o-title" value={outline.title} maxLength={200} onChange={(e) => set({ ...outline, title: e.target.value })} className="text-base font-semibold" />
            <p className="text-xs text-muted-foreground">{outline.title.length} ký tự — tiêu đề dưới khoảng 60–70 ký tự hiển thị trọn trên kết quả tìm kiếm.</p>
          </div>

          <ol className="flex flex-col gap-3">
            {outline.sections.map((sec, i) => (
              <li key={sec.id} className="rounded-lg border border-border bg-surface p-4">
                <div className="flex items-start gap-3">
                  <span className="mt-2.5 w-5 shrink-0 text-right font-mono text-xs text-muted-foreground">{i + 1}</span>
                  <div className="flex min-w-0 flex-1 flex-col gap-2">
                    <label className="sr-only" htmlFor={`o-h-${sec.id}`}>
                      Tiêu đề phần {i + 1}
                    </label>
                    <Input id={`o-h-${sec.id}`} value={sec.heading} maxLength={160} placeholder="Tiêu đề phần (H2)" onChange={(e) => updateSection(i, { heading: e.target.value })} className="font-medium" />
                    <label className="sr-only" htmlFor={`o-p-${sec.id}`}>
                      Ý chính phần {i + 1}
                    </label>
                    <Textarea
                      id={`o-p-${sec.id}`}
                      rows={Math.min(6, Math.max(2, sec.points.length + 1))}
                      value={sec.points.join("\n")}
                      placeholder="Mỗi dòng một ý phần này phải trả lời"
                      onChange={(e) => updateSection(i, { points: e.target.value.split("\n").slice(0, 12) })}
                      onBlur={(e) => updateSection(i, { points: e.target.value.split("\n").map((x) => x.trim()).filter(Boolean) })}
                      className="min-h-0 text-sm"
                    />
                    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                      <label htmlFor={`o-sub-${sec.id}`}>H3:</label>
                      <input
                        id={`o-sub-${sec.id}`}
                        defaultValue={sec.subheadings.join(" | ")}
                        onBlur={(e) => updateSection(i, { subheadings: e.target.value.split("|").map((x) => x.trim()).filter(Boolean).slice(0, 8) })}
                        placeholder="Tiêu đề phụ, ngăn cách bằng |"
                        className="min-w-0 flex-1 rounded border border-transparent bg-transparent px-1 py-0.5 hover:border-border focus-visible:border-primary"
                      />
                      {sec.sourceIds.filter((x) => sourceIds.has(x)).length > 0 && <span>Nguồn: {sec.sourceIds.filter((x) => sourceIds.has(x)).join(", ")}</span>}
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-col gap-1">
                    <Button type="button" size="sm" variant="ghost" onClick={() => move(i, -1)} disabled={i === 0} aria-label={`Đưa phần ${i + 1} lên`}>
                      <ArrowUp aria-hidden />
                    </Button>
                    <Button type="button" size="sm" variant="ghost" onClick={() => move(i, 1)} disabled={i === outline.sections.length - 1} aria-label={`Đưa phần ${i + 1} xuống`}>
                      <ArrowDown aria-hidden />
                    </Button>
                    <Button type="button" size="sm" variant="ghost" onClick={() => set({ ...outline, sections: outline.sections.filter((_, k) => k !== i) })} aria-label={`Xoá phần ${i + 1}`}>
                      <Trash2 aria-hidden />
                    </Button>
                  </div>
                </div>
              </li>
            ))}
          </ol>
          <Button type="button" variant="ghost" size="sm" className="self-start" onClick={() => set({ ...outline, sections: [...outline.sections, { id: newId(), heading: "", points: [], subheadings: [], sourceIds: [] }] })} disabled={outline.sections.length >= 20}>
            <Plus aria-hidden />
            Thêm phần
          </Button>

          <div className="flex flex-wrap items-center gap-3 border-t border-border pt-5">
            <Button onClick={() => void approveAndWrite(true)} disabled={busy || running(draftJob) || !s.flags.configured || outline.sections.filter((x) => x.heading.trim()).length < 2}>
              {hasContent ? "Duyệt & viết bản nháp mới" : "Duyệt & viết bài"}
            </Button>
            <Button variant="secondary" onClick={() => void approveAndWrite(false)} disabled={busy}>
              Chỉ duyệt
            </Button>
            {s.outlineApprovedAt && (
              <span className="inline-flex items-center gap-1.5 text-sm text-success">
                <CheckCircle2 className="size-4" aria-hidden />
                Đã duyệt
              </span>
            )}
            {hasContent && <p className="w-full text-[0.8125rem] text-muted-foreground">Bài đã có nội dung: bản nháp mới sẽ hiện thành đề xuất, bạn chọn thay thế hay giữ nguyên.</p>}
          </div>
          <JobStatus job={draftJob} />
        </>
      )}
    </div>
  );
}
