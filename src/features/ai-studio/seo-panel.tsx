"use client";

import { Copy } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form-controls";
import { textOf } from "@/lib/editorial/doc";
import { cn } from "@/lib/utils";
import { useStudio } from "./context";
import { findText } from "./editor-ops";
import { JobStatus } from "./job-card";

function slugify(s: string) {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100);
}

function Counter({ n, good, max }: { n: number; good: [number, number]; max: number }) {
  return <span className={cn("text-xs", n > max ? "text-danger" : n >= good[0] && n <= good[1] ? "text-success" : "text-muted-foreground")}>{n}/{max}</span>;
}

/** Bước 5: metadata do người dùng quyết định + gợi ý AI (chỉ áp dụng khi bấm “Dùng”). */
export function SeoPanel() {
  const s = useStudio();
  const { meta, seo } = s;
  const job = s.latest("SEO");
  const running = job && (job.status === "QUEUED" || job.status === "RUNNING");
  const set = (patch: Partial<typeof meta>) => s.setMeta({ ...meta, ...patch });
  const doc = s.editor?.getJSON();
  const text = doc ? textOf(doc).toLowerCase() : "";
  const kw = s.brief.primaryKeyword.trim().toLowerCase();
  const firstPara = (doc?.content ?? []).find((n) => n.type === "paragraph");
  const title = meta.seoTitle || s.title;
  const desc = meta.seoDescription || meta.excerpt;
  const slug = meta.slug || slugify(s.title);

  const checks = kw
    ? [
        { ok: title.toLowerCase().includes(kw), label: "Từ khoá chính có trong tiêu đề SEO" },
        { ok: !!firstPara && textOf(firstPara).toLowerCase().includes(kw), label: "Từ khoá xuất hiện ở đoạn đầu" },
        { ok: desc.toLowerCase().includes(kw), label: "Từ khoá có trong mô tả" },
        { ok: slug.includes(slugify(kw)), label: "Slug chứa từ khoá" },
        { ok: text.includes(kw), label: "Từ khoá có trong bài" },
      ]
    : [];

  const insertLink = (anchor: string, href: string) => {
    if (!s.editor) return;
    const r = findText(s.editor, anchor);
    if (!r) {
      s.notify(`Không tìm thấy “${anchor}” trong bài.`, "error");
      return;
    }
    s.editor.chain().focus().setTextSelection(r).setLink({ href }).run();
    s.notify("Đã chèn liên kết.", "success");
  };

  return (
    <div className="flex flex-col gap-5 text-sm">
      <div className="rounded-md border border-border p-3" aria-label="Xem trước kết quả tìm kiếm">
        <p className="truncate text-xs text-muted-foreground">kdigital.vn › blog › {slug || "…"}</p>
        <p className="mt-0.5 line-clamp-2 text-[1.05rem] leading-snug text-[#1a0dab] dark:text-[#8ab4f8]">{title || "Tiêu đề bài viết"}</p>
        <p className="mt-0.5 line-clamp-2 text-[0.8125rem] text-muted-foreground">{desc || "Mô tả sẽ hiển thị ở đây."}</p>
      </div>

      <Field label={<span className="flex w-full items-center justify-between">Tiêu đề SEO <Counter n={meta.seoTitle.length} good={[45, 60]} max={120} /></span>} htmlFor="m-seo-title" hint="Trống: dùng tiêu đề bài.">
        <Input id="m-seo-title" value={meta.seoTitle} maxLength={120} onChange={(e) => set({ seoTitle: e.target.value })} />
      </Field>
      <Field label={<span className="flex w-full items-center justify-between">Mô tả SEO <Counter n={meta.seoDescription.length} good={[120, 160]} max={300} /></span>} htmlFor="m-seo-desc" hint="Trống: dùng tóm tắt.">
        <Textarea id="m-seo-desc" rows={3} value={meta.seoDescription} maxLength={300} onChange={(e) => set({ seoDescription: e.target.value })} className="min-h-0" />
      </Field>
      <Field label="Slug" htmlFor="m-slug" required hint={`/blog/${slug}`}>
        <Input id="m-slug" value={meta.slug} maxLength={120} placeholder={slugify(s.title)} onChange={(e) => set({ slug: e.target.value })} onBlur={(e) => set({ slug: slugify(e.target.value) })} />
      </Field>
      <Field label="Tóm tắt" htmlFor="m-excerpt" required hint="Hiển thị ở danh sách bài viết.">
        <Textarea id="m-excerpt" rows={3} value={meta.excerpt} maxLength={400} onChange={(e) => set({ excerpt: e.target.value })} className="min-h-0" />
      </Field>
      <Field label="Danh mục" htmlFor="m-cat">
        <Select id="m-cat" value={meta.categoryId || s.brief.categoryId} onChange={(e) => set({ categoryId: e.target.value })}>
          <option value="">Không có danh mục</option>
          {s.categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="URL chuẩn (canonical)" htmlFor="m-canonical" hint="Chỉ điền khi bài đăng lại từ nguồn khác.">
        <Input id="m-canonical" value={meta.canonicalUrl} maxLength={500} placeholder="https://…" onChange={(e) => set({ canonicalUrl: e.target.value })} />
      </Field>
      <p className="text-[0.8125rem] text-muted-foreground">Dữ liệu có cấu trúc (BlogPosting) được tạo tự động khi xuất bản.</p>

      {checks.length > 0 && (
        <ul className="flex flex-col gap-1" aria-label="Kiểm tra từ khoá">
          {checks.map((c) => (
            <li key={c.label} className={cn("text-[0.8125rem]", c.ok ? "text-success" : "text-muted-foreground")}>
              {c.ok ? "✓" : "○"} {c.label}
            </li>
          ))}
        </ul>
      )}

      <div className="border-t border-border pt-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-semibold text-heading">Gợi ý từ AI</h3>
          <Button size="sm" variant="secondary" disabled={!!running || !s.flags.configured} onClick={() => void s.run({ kind: "SEO" })}>
            {seo ? "Đề xuất lại" : "Đề xuất SEO"}
          </Button>
        </div>
        <p className="mt-1 text-[0.8125rem] text-muted-foreground">Không có điểm SEO và không ai bảo đảm thứ hạng — đây là gợi ý để bạn chọn.</p>
        <JobStatus job={job} className="mt-3" />
        {seo && (
          <div className="mt-3 flex flex-col gap-3">
            {(
              [
                ["seoTitle", "Tiêu đề SEO", seo.seoTitle],
                ["seoDescription", "Mô tả SEO", seo.seoDescription],
                ["slug", "Slug", seo.slug],
                ["excerpt", "Tóm tắt", seo.excerpt],
              ] as const
            ).map(([k, label, v]) =>
              v ? (
                <div key={k} className="rounded-md bg-surface-2 p-2.5">
                  <p className="text-xs text-muted-foreground">{label}</p>
                  <p className="mt-0.5 text-foreground">{v}</p>
                  <Button size="sm" variant="ghost" className="mt-1 h-7 px-2" disabled={meta[k] === v} onClick={() => set({ [k]: v })}>
                    {meta[k] === v ? "Đang dùng" : "Dùng"}
                  </Button>
                </div>
              ) : null,
            )}
            {seo.secondaryKeywords.length > 0 && <p className="text-[0.8125rem] text-muted-foreground">Từ khoá phụ gợi ý: {seo.secondaryKeywords.join(", ")}</p>}
            {seo.headingNotes.length > 0 && (
              <div>
                <p className="text-xs font-medium text-muted-foreground">Tiêu đề phần</p>
                <ul className="mt-1 flex flex-col gap-1.5">
                  {seo.headingNotes.map((h, i) => (
                    <li key={i} className="text-[0.8125rem]">
                      “{h.current}” → <span className="text-heading">“{h.suggestion}”</span> <span className="text-muted-foreground">— {h.reason}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {seo.internalLinks.length > 0 && (
              <div>
                <p className="text-xs font-medium text-muted-foreground">Liên kết nội bộ (bài đã xuất bản)</p>
                <ul className="mt-1 flex flex-col gap-2">
                  {seo.internalLinks.map((l) => (
                    <li key={l.postId} className="text-[0.8125rem]">
                      “{l.anchorText}” → <span className="text-heading">{l.title}</span>
                      <p className="text-muted-foreground">{l.reason}</p>
                      <Button size="sm" variant="ghost" className="h-7 px-2" onClick={() => insertLink(l.anchorText, `/blog/${l.slug}`)}>
                        Chèn liên kết
                      </Button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {seo.externalRefs.length > 0 && (
              <div>
                <p className="text-xs font-medium text-muted-foreground">Nguồn bên ngoài nên dẫn</p>
                <ul className="mt-1 flex flex-col gap-2">
                  {seo.externalRefs.map((r) => (
                    <li key={r.sourceId} className="text-[0.8125rem]">
                      <span className="font-mono text-muted-foreground">{r.sourceId}</span> {r.title}
                      <p className="text-muted-foreground">{r.reason}</p>
                      <Button size="sm" variant="ghost" className="h-7 px-2" onClick={() => void navigator.clipboard?.writeText(r.url).then(() => s.notify("Đã sao chép liên kết.", "success"))}>
                        <Copy aria-hidden />
                        Sao chép URL
                      </Button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {seo.imageAlts.length > 0 && (
              <div>
                <p className="text-xs font-medium text-muted-foreground">Mô tả ảnh (alt)</p>
                <ul className="mt-1 flex flex-col gap-2">
                  {seo.imageAlts.map((im) => (
                    <li key={im.src} className="text-[0.8125rem]">
                      “{im.alt}”
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 px-2"
                        onClick={() => {
                          const ed = s.editor;
                          if (!ed) return;
                          ed.state.doc.descendants((node, pos) => {
                            if (node.type.name === "image" && node.attrs.src === im.src) ed.chain().command(({ tr }) => (tr.setNodeMarkup(pos, undefined, { ...node.attrs, alt: im.alt }), true)).run();
                          });
                        }}
                      >
                        Áp dụng
                      </Button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {seo.notes.length > 0 && (
              <ul className="list-disc pl-4 text-[0.8125rem] text-muted-foreground">
                {seo.notes.map((n) => (
                  <li key={n}>{n}</li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
