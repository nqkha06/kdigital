"use client";

import * as React from "react";
import { AlertTriangle, ImageIcon } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/form-controls";
import { imagePromptWarnings } from "@/lib/editorial/style-rules";
import type { GeneratedAsset, ImageConcept } from "@/lib/editorial/types";
import { MediaPickerDialog } from "../admin/media/media-picker";
import { useStudio } from "./context";
import { appendToSection } from "./editor-ops";
import { JobStatus } from "./job-card";

/** Bước 6: ảnh bìa và ảnh trong bài. Prompt luôn được xem/sửa trước khi tạo; có thể thay bằng ảnh tải lên. */
export function MediaPanel() {
  const s = useStudio();
  const [picker, setPicker] = React.useState<null | { kind: "cover" } | { kind: "inline"; heading: string; alt: string }>(null);
  const conceptsJob = s.latest("IMAGE_CONCEPTS");
  const running = conceptsJob && (conceptsJob.status === "QUEUED" || conceptsJob.status === "RUNNING");
  const concepts = s.media?.concepts ?? [];
  const assets = s.media?.assets ?? [];

  const insertInline = (heading: string, url: string, alt: string) => {
    if (!s.editor) return;
    appendToSection(s.editor, heading, [{ type: "image", attrs: { src: url, alt } }]);
    s.notify(heading ? `Đã chèn ảnh cuối phần “${heading}”.` : "Đã chèn ảnh tại vị trí con trỏ.", "success");
  };

  return (
    <div className="flex flex-col gap-5 text-sm">
      <section>
        <h3 className="font-semibold text-heading">Ảnh bìa</h3>
        {s.cover.url ? (
          <div className="mt-2 flex flex-col gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element -- xem trước trong admin */}
            <img src={s.cover.url} alt="" className="aspect-[3/2] w-full rounded-md border border-border object-cover" />
            <label htmlFor="cover-alt" className="text-xs text-muted-foreground">
              Mô tả ảnh (alt)
            </label>
            <Input id="cover-alt" value={s.cover.alt} maxLength={200} onChange={(e) => s.setCover({ ...s.cover, alt: e.target.value })} placeholder="Mô tả ngắn nội dung ảnh" />
            <div className="flex gap-2">
              <Button size="sm" variant="secondary" onClick={() => setPicker({ kind: "cover" })}>
                Đổi ảnh
              </Button>
              <Button size="sm" variant="ghost" onClick={() => s.setCover({ url: "", alt: "" })}>
                Bỏ ảnh bìa
              </Button>
            </div>
          </div>
        ) : (
          <Button size="sm" variant="secondary" className="mt-2" onClick={() => setPicker({ kind: "cover" })}>
            <ImageIcon aria-hidden />
            Chọn hoặc tải ảnh lên
          </Button>
        )}
      </section>

      <section className="border-t border-border pt-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-semibold text-heading">Ảnh tạo bằng AI</h3>
          <Button size="sm" variant="secondary" disabled={!!running || !s.flags.configured} onClick={() => void s.run({ kind: "IMAGE_CONCEPTS" })}>
            {concepts.length ? "Đề xuất lại" : "Đề xuất ảnh"}
          </Button>
        </div>
        <p className="mt-1 text-[0.8125rem] text-muted-foreground">
          AI đọc bài rồi đề xuất ý tưởng ảnh. {s.brief.featuredImage ? "1 ảnh bìa" : "Không ảnh bìa"}, tối đa {s.brief.inlineImages} ảnh trong bài (đổi ở bước Chuẩn bị).
          {!s.flags.images && " Máy chủ chưa cấu hình tạo ảnh — bạn vẫn dùng được prompt hoặc tải ảnh lên."}
        </p>
        <JobStatus job={conceptsJob} className="mt-3" />
        <ul className="mt-3 flex flex-col gap-4">
          {concepts.map((c) => (
            <ConceptCard key={c.id} concept={c} assets={assets.filter((a) => a.conceptId === c.id)} onInsert={insertInline} onUpload={() => setPicker(c.placement === "featured" ? { kind: "cover" } : { kind: "inline", heading: c.afterHeading, alt: c.alt })} />
          ))}
        </ul>
      </section>

      <MediaPickerDialog
        open={!!picker}
        onOpenChange={(o) => !o && setPicker(null)}
        onPick={(a) => {
          if (picker?.kind === "cover") s.setCover({ url: a.url, alt: a.alt || s.cover.alt });
          else if (picker?.kind === "inline") insertInline(picker.heading, a.url, a.alt || picker.alt);
          setPicker(null);
        }}
      />
    </div>
  );
}

function ConceptCard({ concept, assets, onInsert, onUpload }: { concept: ImageConcept; assets: GeneratedAsset[]; onInsert: (heading: string, url: string, alt: string) => void; onUpload: () => void }) {
  const s = useStudio();
  const [prompt, setPrompt] = React.useState(concept.prompt);
  const [alt, setAlt] = React.useState(concept.alt);
  const [size, setSize] = React.useState(concept.size);
  const [feedback, setFeedback] = React.useState("");
  const [jobId, setJobId] = React.useState<string | null>(null);
  const mine = jobId ? (s.jobs[jobId] ?? null) : null;
  const busy = !!mine && (mine.status === "QUEUED" || mine.status === "RUNNING");
  const warnings = imagePromptWarnings(prompt);

  const generate = async (withFeedback: boolean) => {
    const res = await s.run({ kind: "IMAGE", conceptId: concept.id, prompt, alt, size, feedback: withFeedback ? feedback : "" }, { flush: false });
    if (res.ok) setJobId(res.data);
  };

  return (
    <li className="rounded-lg border border-border p-3">
      <p className="text-xs font-medium text-muted-foreground">
        {concept.placement === "featured" ? "Ảnh bìa" : concept.afterHeading ? `Trong bài — sau phần “${concept.afterHeading}”` : "Trong bài"} · {concept.medium === "photo" ? "Ảnh chụp" : "Minh hoạ"}
      </p>
      <p className="mt-1 text-foreground">{concept.concept}</p>
      {concept.purpose && <p className="mt-1 text-[0.8125rem] text-muted-foreground">{concept.purpose}</p>}

      {concept.useRealAsset ? (
        <div className="mt-2 rounded-md bg-tone-amber-soft p-2.5 text-[0.8125rem] text-heading">
          Nên dùng ảnh thật hoặc đồ hoạ chính xác ở vị trí này: {concept.realAssetNote || "nội dung cần độ chính xác cao."}
          <Button size="sm" variant="secondary" className="mt-2" onClick={onUpload}>
            Chọn hoặc tải ảnh lên
          </Button>
        </div>
      ) : (
        <>
          <details className="mt-2">
            <summary className="cursor-pointer text-[0.8125rem] text-muted-foreground">Art direction & prompt</summary>
            <dl className="mt-2 grid gap-1 text-[0.8125rem]">
              {concept.composition && (
                <div>
                  <dt className="inline text-muted-foreground">Bố cục: </dt>
                  <dd className="inline">{concept.composition}</dd>
                </div>
              )}
              {concept.lighting && (
                <div>
                  <dt className="inline text-muted-foreground">Ánh sáng: </dt>
                  <dd className="inline">{concept.lighting}</dd>
                </div>
              )}
              {concept.palette && (
                <div>
                  <dt className="inline text-muted-foreground">Màu sắc: </dt>
                  <dd className="inline">{concept.palette}</dd>
                </div>
              )}
            </dl>
            <label htmlFor={`p-${concept.id}`} className="mt-2 block text-xs text-muted-foreground">
              Prompt (gửi kèm hướng dẫn cố định: không chữ, không logo, không neon/3D)
            </label>
            <Textarea id={`p-${concept.id}`} rows={5} value={prompt} maxLength={3000} onChange={(e) => setPrompt(e.target.value)} className="mt-1 min-h-0 font-mono text-xs" />
          </details>
          {warnings.length > 0 && (
            <p className="mt-2 flex items-start gap-1.5 text-[0.8125rem] text-tone-amber">
              <AlertTriangle className="mt-0.5 size-3.5 shrink-0" aria-hidden />
              Prompt có mô-típ ảnh AI đại trà: {warnings.join(", ")}. Nên sửa trước khi tạo.
            </p>
          )}
          <div className="mt-2 grid grid-cols-[1fr_auto] gap-2">
            <label className="sr-only" htmlFor={`alt-${concept.id}`}>
              Mô tả ảnh
            </label>
            <Input id={`alt-${concept.id}`} value={alt} maxLength={200} onChange={(e) => setAlt(e.target.value)} placeholder="Alt" className="h-9" />
            <label className="sr-only" htmlFor={`size-${concept.id}`}>
              Tỷ lệ
            </label>
            <Select id={`size-${concept.id}`} value={size} onChange={(e) => setSize(e.target.value as ImageConcept["size"])} className="h-9 w-28 text-sm" disabled={concept.placement === "featured"}>
              <option value="1536x1024">3:2 ngang</option>
              <option value="1024x1024">Vuông</option>
              <option value="1024x1536">2:3 dọc</option>
            </Select>
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            <Button size="sm" disabled={busy || !s.flags.images || prompt.trim().length < 10} onClick={() => void generate(false)}>
              {assets.length ? "Tạo thêm" : "Tạo ảnh"}
            </Button>
            <Button size="sm" variant="ghost" onClick={onUpload}>
              Dùng ảnh khác
            </Button>
          </div>
          {mine && <JobStatus job={mine} className="mt-2" compact />}
        </>
      )}

      {assets.length > 0 && (
        <div className="mt-3 flex flex-col gap-3">
          {assets.map((a) => (
            <figure key={a.id} className="flex flex-col gap-2">
              {/* eslint-disable-next-line @next/next/no-img-element -- xem trước trong admin */}
              <img src={a.url} alt={a.alt} className="w-full rounded-md border border-border" loading="lazy" />
              <div className="flex flex-wrap gap-2">
                {concept.placement === "featured" ? (
                  <Button size="sm" variant={s.cover.url === a.url ? "secondary" : "primary"} disabled={s.cover.url === a.url} onClick={() => s.setCover({ url: a.url, alt: alt || a.alt })}>
                    {s.cover.url === a.url ? "Đang là ảnh bìa" : "Dùng làm ảnh bìa"}
                  </Button>
                ) : (
                  <Button size="sm" onClick={() => onInsert(concept.afterHeading, a.url, alt || a.alt)}>
                    Chèn vào bài
                  </Button>
                )}
              </div>
            </figure>
          ))}
          <div className="flex gap-2">
            <label className="sr-only" htmlFor={`fb-${concept.id}`}>
              Góp ý để tạo lại
            </label>
            <Input id={`fb-${concept.id}`} value={feedback} maxLength={800} onChange={(e) => setFeedback(e.target.value)} placeholder="Góp ý: vd ánh sáng ấm hơn, bớt người…" className="h-9" />
            <Button size="sm" variant="secondary" disabled={busy || !feedback.trim() || !s.flags.images} onClick={() => void generate(true)}>
              Tạo lại
            </Button>
          </div>
        </div>
      )}
    </li>
  );
}
