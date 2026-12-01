"use client";

import * as React from "react";
import { AlertTriangle, ExternalLink, FileUp, ShieldAlert, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form-controls";
import { depthOptions, imageStyleOptions, intentOptions, lengthOptions, modeInfo, toneOptions, type Brief, type EditorialModeKey } from "@/lib/editorial/brief";
import type { ResearchData } from "@/lib/editorial/types";
import { cn } from "@/lib/utils";
import { removeSourceAction, updateBriefAction } from "./actions";
import { useStudio } from "./context";
import { JobStatus } from "./job-card";

const lines = (v: string) =>
  v
    .split(/\n|,/)
    .map((x) => x.trim())
    .filter(Boolean);

/** Bước 1: cấu hình nội dung (mặc định hợp lý, phần nâng cao thu gọn) + kết quả nghiên cứu. */
export function PrepareView() {
  const s = useStudio();
  const [brief, setLocal] = React.useState<Brief>(s.brief);
  const [urls, setUrls] = React.useState(s.brief.referenceUrls.join("\n"));
  const [saving, setSaving] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const timer = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const researchJob = s.latest("RESEARCH");
  const outlineJob = s.latest("OUTLINE");
  const busy = [researchJob, outlineJob].some((j) => j && (j.status === "QUEUED" || j.status === "RUNNING"));
  const mode = s.mode as EditorialModeKey;

  const persist = React.useCallback(
    async (next: Brief) => {
      setSaving(true);
      const res = await updateBriefAction(s.sessionId, next);
      setSaving(false);
      if (res.ok) {
        setError(null);
        s.setBrief(res.data);
        return true;
      }
      setError(res.message);
      return false;
    },
    [s],
  );

  const update = (patch: Partial<Brief>) => {
    const next = { ...brief, ...patch };
    setLocal(next);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => void persist(next), 800);
  };

  const commitUrls = () => {
    const list = lines(urls).slice(0, 10);
    update({ referenceUrls: list });
  };

  const start = async (kind: "RESEARCH" | "OUTLINE") => {
    if (timer.current) clearTimeout(timer.current);
    if (!(await persist({ ...brief, referenceUrls: lines(urls).slice(0, 10) }))) return;
    await s.run({ kind });
  };

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-8 px-4 py-8 sm:px-6">
      <header>
        <p className="text-sm text-muted-foreground">{modeInfo[mode].label}</p>
        <h1 className="mt-1 text-xl font-semibold tracking-[-0.01em] text-heading">Chuẩn bị nội dung</h1>
        <p className="mt-1.5 text-sm text-muted-foreground">Chỉ cần chủ đề. Các mục khác đã có mặc định; chỉnh khi bài cần đối tượng, giọng điệu hoặc nguồn cụ thể.</p>
      </header>

      <section className="grid gap-5 sm:grid-cols-2" aria-label="Cấu hình nội dung">
        <Field label="Chủ đề" htmlFor="b-topic" required className="sm:col-span-2">
          <Input id="b-topic" value={brief.topic} maxLength={300} onChange={(e) => update({ topic: e.target.value })} />
        </Field>
        <Field label="Từ khoá chính" htmlFor="b-kw">
          <Input id="b-kw" value={brief.primaryKeyword} maxLength={120} onChange={(e) => update({ primaryKeyword: e.target.value })} />
        </Field>
        <Field label="Từ khoá phụ" htmlFor="b-kw2" hint="Ngăn cách bằng dấu phẩy.">
          <Input id="b-kw2" defaultValue={brief.secondaryKeywords.join(", ")} onBlur={(e) => update({ secondaryKeywords: lines(e.target.value).slice(0, 12) })} />
        </Field>
        <Field label="Độc giả" htmlFor="b-aud" hint="Trống: chủ doanh nghiệp vừa và nhỏ tại Việt Nam." className="sm:col-span-2">
          <Input id="b-aud" value={brief.audience} maxLength={300} onChange={(e) => update({ audience: e.target.value })} />
        </Field>
        <Field label="Mục tiêu tìm kiếm" htmlFor="b-intent">
          <Select id="b-intent" value={brief.searchIntent} onChange={(e) => update({ searchIntent: e.target.value as Brief["searchIntent"] })}>
            {Object.entries(intentOptions).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Giọng điệu" htmlFor="b-tone">
          <Select id="b-tone" value={brief.tone} onChange={(e) => update({ tone: e.target.value as Brief["tone"] })}>
            {Object.entries(toneOptions).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Độ dài" htmlFor="b-len">
          <Select id="b-len" value={brief.length} onChange={(e) => update({ length: e.target.value as Brief["length"] })}>
            {Object.entries(lengthOptions).map(([k, v]) => (
              <option key={k} value={k}>
                {v.label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Mức độ chuyên sâu" htmlFor="b-depth">
          <Select id="b-depth" value={brief.depth} onChange={(e) => update({ depth: e.target.value as Brief["depth"] })}>
            {Object.entries(depthOptions).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Danh mục" htmlFor="b-cat">
          <Select id="b-cat" value={brief.categoryId} onChange={(e) => update({ categoryId: e.target.value })}>
            <option value="">Không có danh mục</option>
            {s.categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Ngôn ngữ" htmlFor="b-lang">
          <Select id="b-lang" value={brief.language} onChange={(e) => update({ language: e.target.value as Brief["language"] })}>
            <option value="vi">Tiếng Việt</option>
            <option value="en">Tiếng Anh</option>
          </Select>
        </Field>

        {mode === "OUTLINE" && (
          <Field label="Dàn ý của bạn" htmlFor="b-outline" required hint="Mỗi dòng một phần (## Tiêu đề phần), ý chính bắt đầu bằng “-”." className="sm:col-span-2">
            <Textarea id="b-outline" rows={8} value={brief.outlineText} maxLength={10_000} onChange={(e) => update({ outlineText: e.target.value })} className="font-mono text-sm" />
          </Field>
        )}

        <details className="group rounded-lg border border-border sm:col-span-2" open={mode === "REFERENCES"}>
          <summary className="cursor-pointer select-none px-4 py-3 text-sm font-medium text-heading">Nguồn tham khảo, yêu cầu riêng và hình ảnh</summary>
          <div className="grid gap-5 border-t border-border p-4 sm:grid-cols-2">
            {mode !== "REFERENCES" && (
              <label className="flex items-start gap-3 text-sm sm:col-span-2">
                <input type="checkbox" className="mt-0.5 size-4" checked={brief.webResearch} onChange={(e) => update({ webResearch: e.target.checked })} disabled={!s.flags.webSearch} />
                <span>
                  <span className="font-medium text-heading">Tìm kiếm trực tuyến</span>
                  <span className="block text-muted-foreground">{s.flags.webSearch ? "Dùng công cụ tìm kiếm của nhà cung cấp AI; nguồn được ghi lại kèm trích dẫn." : "Máy chủ đang tắt tìm kiếm trực tuyến (AI_WEB_SEARCH=off)."}</span>
                </span>
              </label>
            )}
            <Field label="URL tham khảo" htmlFor="b-urls" hint="Mỗi dòng một URL, tối đa 10. Trang được tải từ máy chủ, chỉ đọc nội dung công khai." className="sm:col-span-2">
              <Textarea id="b-urls" rows={3} value={urls} onChange={(e) => setUrls(e.target.value)} onBlur={commitUrls} placeholder="https://…" className="font-mono text-sm" />
            </Field>
            <Field label="Ghi chú / tài liệu dán vào" htmlFor="b-notes" className="sm:col-span-2">
              <Textarea id="b-notes" rows={4} value={brief.referenceNotes} maxLength={20_000} onChange={(e) => update({ referenceNotes: e.target.value })} />
            </Field>
            <SourceUpload />
            <Field label="Bắt buộc có" htmlFor="b-must" hint="Thông tin, ý, ví dụ phải xuất hiện.">
              <Textarea id="b-must" rows={3} value={brief.mustInclude} maxLength={2000} onChange={(e) => update({ mustInclude: e.target.value })} />
            </Field>
            <Field label="Cần tránh" htmlFor="b-avoid" hint="Đối thủ, cách nói, chủ đề nhạy cảm…">
              <Textarea id="b-avoid" rows={3} value={brief.avoid} maxLength={2000} onChange={(e) => update({ avoid: e.target.value })} />
            </Field>
            <Field label="Lời kêu gọi hành động" htmlFor="b-cta" className="sm:col-span-2">
              <Input id="b-cta" value={brief.cta} maxLength={500} onChange={(e) => update({ cta: e.target.value })} placeholder="Ví dụ: Đặt lịch tư vấn miễn phí 30 phút với KDigital" />
            </Field>
            <Field label="Ghi chú giọng điệu" htmlFor="b-tone-note">
              <Input id="b-tone-note" value={brief.toneNote} maxLength={300} onChange={(e) => update({ toneNote: e.target.value })} />
            </Field>
            <Field label="Phong cách ảnh" htmlFor="b-img-style">
              <Select id="b-img-style" value={brief.imageStyle} onChange={(e) => update({ imageStyle: e.target.value as Brief["imageStyle"] })}>
                {Object.entries(imageStyleOptions).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </Select>
            </Field>
            <label className="flex items-center gap-3 text-sm">
              <input type="checkbox" className="size-4" checked={brief.featuredImage} onChange={(e) => update({ featuredImage: e.target.checked })} />
              Đề xuất ảnh bìa
            </label>
            <Field label="Số ảnh trong bài tối đa" htmlFor="b-img-n">
              <Select id="b-img-n" value={String(brief.inlineImages)} onChange={(e) => update({ inlineImages: Number(e.target.value) })}>
                {[0, 1, 2, 3, 4].map((n) => (
                  <option key={n} value={n}>
                    {n === 0 ? "Không dùng" : n}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
        </details>
      </section>

      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={() => void start("RESEARCH")} disabled={busy || !s.flags.configured || (!brief.topic.trim() && !brief.referenceNotes.trim() && !urls.trim())}>
          {s.research ? "Nghiên cứu lại" : "Nghiên cứu"}
        </Button>
        <Button variant="secondary" onClick={() => void start("OUTLINE")} disabled={busy || !s.flags.configured || (!brief.topic.trim() && !brief.outlineText.trim())}>
          {s.research ? "Lập dàn ý" : "Bỏ qua, lập dàn ý ngay"}
        </Button>
        <span className="text-xs text-muted-foreground" aria-live="polite">
          {saving ? "Đang lưu cấu hình…" : ""}
        </span>
        {error && (
          <p role="alert" className="w-full text-sm text-danger">
            {error}
          </p>
        )}
      </div>
      <JobStatus job={researchJob} />
      <JobStatus job={outlineJob} />

      {s.research && <ResearchResults research={s.research} />}
    </div>
  );
}

function SourceUpload() {
  const s = useStudio();
  const [busy, setBusy] = React.useState(false);
  const [msg, setMsg] = React.useState<{ ok: boolean; text: string } | null>(null);
  const files = s.research?.sources.filter((x) => x.kind === "file") ?? [];

  const upload = async (file: File) => {
    setBusy(true);
    setMsg(null);
    const fd = new FormData();
    fd.append("file", file);
    try {
      const res = await fetch(`/api/ai/sessions/${s.sessionId}/sources`, { method: "POST", body: fd });
      const data = (await res.json().catch(() => ({}))) as { error?: string; truncated?: boolean };
      if (!res.ok) setMsg({ ok: false, text: data.error ?? "Tải lên thất bại." });
      else {
        setMsg({ ok: true, text: data.truncated ? "Đã thêm (tài liệu dài, chỉ dùng phần đầu)." : "Đã thêm tài liệu." });
        await s.refreshState();
      }
    } catch {
      setMsg({ ok: false, text: "Mất kết nối khi tải lên." });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-2 sm:col-span-2">
      <p className="text-sm font-medium text-heading">Tệp tham khảo</p>
      <p className="text-[0.8125rem] text-muted-foreground">PDF có lớp chữ, TXT, Markdown hoặc HTML, tối đa 5 MB/tệp và 5 tệp. Chỉ lưu phần văn bản trích ra.</p>
      {files.length > 0 && (
        <ul className="flex flex-col gap-1 text-sm">
          {files.map((f) => (
            <li key={f.id} className="flex items-center gap-2">
              <span className="font-mono text-xs text-muted-foreground">{f.id}</span>
              <span className="min-w-0 flex-1 truncate">{f.title}</span>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                aria-label={`Bỏ ${f.title}`}
                onClick={async () => {
                  await removeSourceAction(s.sessionId, f.id);
                  await s.refreshState();
                }}
              >
                <Trash2 aria-hidden />
              </Button>
            </li>
          ))}
        </ul>
      )}
      <label className={cn("inline-flex w-fit cursor-pointer items-center gap-2 rounded-md border border-border-strong px-3 py-2 text-sm text-heading hover:bg-surface-2", busy && "pointer-events-none opacity-60")}>
        <FileUp className="size-4" aria-hidden />
        {busy ? "Đang đọc tệp…" : "Thêm tệp"}
        <input
          type="file"
          className="sr-only"
          accept=".pdf,.txt,.md,.markdown,.html,.htm,application/pdf,text/plain,text/markdown,text/html"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (f) void upload(f);
          }}
        />
      </label>
      {msg && <p className={cn("text-[0.8125rem]", msg.ok ? "text-success" : "text-danger")}>{msg.text}</p>}
    </div>
  );
}

const MODE_LABEL: Record<ResearchData["mode"], string> = {
  web: "Có tìm kiếm trực tuyến",
  provided: "Chỉ dùng tài liệu bạn cung cấp",
  none: "Không có nguồn tham khảo",
};

export function ResearchResults({ research }: { research: ResearchData }) {
  const byId = new Map(research.sources.map((x) => [x.id, x]));
  return (
    <section aria-labelledby="research-title" className="flex flex-col gap-6 border-t border-border pt-8">
      <div>
        <h2 id="research-title" className="text-lg font-semibold text-heading">
          Kết quả nghiên cứu
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {MODE_LABEL[research.mode]} · {new Date(research.createdAt).toLocaleString("vi-VN")}
        </p>
      </div>
      {research.limitations.length > 0 && (
        <div className="flex gap-3 rounded-lg border border-tone-amber/40 bg-tone-amber-soft p-4 text-sm text-heading">
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-tone-amber" aria-hidden />
          <ul className="flex flex-col gap-1">
            {research.limitations.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
        </div>
      )}
      {(research.intent || research.angle) && (
        <dl className="grid gap-4 text-sm sm:grid-cols-2">
          {research.intent && (
            <div>
              <dt className="font-medium text-heading">Người đọc muốn</dt>
              <dd className="mt-1 text-foreground">{research.intent}</dd>
            </div>
          )}
          {research.angle && (
            <div>
              <dt className="font-medium text-heading">Góc tiếp cận đề xuất</dt>
              <dd className="mt-1 text-foreground">{research.angle}</dd>
            </div>
          )}
        </dl>
      )}
      {research.findings.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-heading">Phát hiện chính</h3>
          <p className="mt-1 text-[0.8125rem] text-muted-foreground">“Có nguồn” nghĩa là AI gắn phát hiện với một nguồn đã thu thập — vẫn cần đối chiếu trước khi đăng.</p>
          <ul className="mt-3 flex flex-col divide-y divide-border rounded-lg border border-border">
            {research.findings.map((f, i) => (
              <li key={i} className="flex flex-col gap-1.5 px-4 py-3 text-sm sm:flex-row sm:items-start sm:gap-4">
                <span className="flex-1 text-foreground">{f.claim}</span>
                <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-xs font-medium", f.status === "sourced" ? "bg-success/12 text-success" : "bg-tone-amber-soft text-tone-amber")}>
                  {f.status === "sourced" ? `Có nguồn ${f.sourceIds.join(", ")}` : "Chưa xác minh"}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {research.gaps.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-heading">Cần kiểm chứng thêm</h3>
          <ul className="mt-2 list-disc pl-5 text-sm text-foreground">
            {research.gaps.map((g) => (
              <li key={g}>{g}</li>
            ))}
          </ul>
        </div>
      )}
      <SourceList research={research} byId={byId} />
    </section>
  );
}

export function SourceList({ research, byId }: { research: ResearchData; byId?: Map<string, ResearchData["sources"][number]> }) {
  void byId;
  if (!research.sources.length) return null;
  return (
    <div>
      <h3 className="text-sm font-semibold text-heading">Nguồn ({research.sources.length})</h3>
      <ul className="mt-3 flex flex-col gap-3">
        {research.sources.map((src) => (
          <li key={src.id} className={cn("rounded-lg border p-3 text-sm", src.error ? "border-danger/30" : src.suspicious ? "border-tone-amber/50" : "border-border")}>
            <div className="flex items-start gap-2">
              <span className="font-mono text-xs text-muted-foreground">{src.id}</span>
              <div className="min-w-0 flex-1">
                {src.url ? (
                  <a href={src.url} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex max-w-full items-center gap-1 font-medium text-heading hover:text-primary">
                    <span className="truncate">{src.title || src.url}</span>
                    <ExternalLink className="size-3.5 shrink-0" aria-hidden />
                  </a>
                ) : (
                  <span className="font-medium text-heading">{src.title}</span>
                )}
                <p className="text-xs text-muted-foreground">
                  {{ web: "Tìm kiếm trực tuyến", url: "URL bạn cung cấp", file: "Tệp tải lên", note: "Ghi chú" }[src.kind]}
                  {src.url ? ` · ${safeHost(src.url)}` : ""}
                  {src.publishedAt ? ` · ${src.publishedAt}` : ""}
                </p>
                {src.error ? (
                  <p className="mt-1 text-danger">{src.error}</p>
                ) : (
                  (src.citedTexts[0] || src.excerpt) && <p className="mt-1.5 line-clamp-3 text-[0.8125rem] text-muted-foreground">“{src.citedTexts[0] || src.excerpt}”</p>
                )}
                {src.suspicious && (
                  <p className="mt-1.5 inline-flex items-center gap-1 text-[0.8125rem] text-tone-amber">
                    <ShieldAlert className="size-3.5" aria-hidden />
                    Có dấu hiệu chứa chỉ dẫn lạ — không được dùng khi viết.
                  </p>
                )}
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function safeHost(u: string) {
  try {
    return new URL(u).hostname;
  } catch {
    return u;
  }
}
