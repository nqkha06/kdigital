"use client";

import { useStudio } from "./context";
import { htmlOf } from "./side-panels";

/** Xem trước gần giống trang blog công khai (cùng CSS kd-prose, cùng bộ extension sinh HTML). */
export function Preview() {
  const s = useStudio();
  const doc = s.editor?.getJSON();
  return (
    <article className="mx-auto max-w-[820px] px-4 py-10 sm:px-6">
      <p className="text-sm text-muted-foreground">Xem trước · chưa phải trang công khai</p>
      <h1 className="mt-6 text-[clamp(2rem,1.5rem+2vw,3rem)] font-semibold leading-[1.12] tracking-[-0.03em] text-heading">{s.title || "Chưa có tiêu đề"}</h1>
      {(s.meta.excerpt || s.meta.seoDescription) && <p className="mt-4 text-lg text-muted-foreground">{s.meta.excerpt || s.meta.seoDescription}</p>}
      {s.cover.url && (
        // eslint-disable-next-line @next/next/no-img-element -- xem trước trong admin
        <img src={s.cover.url} alt={s.cover.alt || s.title} className="mt-8 aspect-[16/9] w-full rounded-2xl border border-border object-cover" />
      )}
      <div className="kd-prose mt-10" dangerouslySetInnerHTML={{ __html: doc ? htmlOf(doc.content ?? []) : "" }} />
    </article>
  );
}
