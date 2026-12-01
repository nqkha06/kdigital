import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Monitor, Server } from "lucide-react";

import { Breadcrumbs } from "@/components/marketing/page-header";
import { LpContainer } from "@/features/landing/primitives";
import { categories, getTool, routableTools, toolHref, tools } from "@/features/pdf-tools/catalog";
import { ToolIcon } from "@/features/pdf-tools/icons";
import { ToolMount } from "@/features/pdf-tools/registry";

/** Trang công cụ tĩnh hoàn toàn (danh sách cố định), không cần khung chờ. */
export const instant = false;

export function generateStaticParams() {
  return routableTools.map((t) => ({ slug: t.slug }));
}

export async function generateMetadata({ params }: PageProps<"/tools/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const t = getTool(slug);
  if (!t || t.status !== "ready" || t.href) return {};
  return {
    title: `${t.name} miễn phí`,
    description: `${t.description} Miễn phí, không cần đăng ký${t.engine === "browser" ? ", xử lý ngay trên trình duyệt" : ""}.`,
    alternates: { canonical: `/tools/${t.slug}` },
  };
}

export default async function ToolPage({ params }: PageProps<"/tools/[slug]">) {
  const { slug } = await params;
  const t = getTool(slug);
  if (!t || t.status !== "ready" || !t.component || t.href) notFound();
  const cat = categories.find((c) => c.id === t.categories[0]);
  const related = tools.filter((x) => x.status === "ready" && x.slug !== t.slug && x.categories.some((c) => t.categories.includes(c))).slice(0, 8);
  const browser = t.engine === "browser";

  return (
    <LpContainer className="pb-24 pt-10 sm:pt-12">
      <Breadcrumbs items={[{ label: "Công cụ", href: "/tools" }, { label: t.name, href: `/tools/${t.slug}` }]} />
      <header className="mt-6 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex items-start gap-4">
          <span className="inline-flex size-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
            <ToolIcon name={t.icon} className="size-7" />
          </span>
          <div>
            <h1 className="font-display text-[clamp(1.875rem,1.3rem+2vw,2.75rem)] font-semibold leading-[1.05] tracking-[-0.035em]">{t.name}</h1>
            <p className="mt-2 max-w-[60ch] leading-relaxed text-muted-foreground">{t.description}</p>
          </div>
        </div>
        <p className="inline-flex shrink-0 items-center gap-2 self-start rounded-full border border-border bg-surface px-3.5 py-1.5 text-[13px] text-heading sm:self-auto">
          {browser ? <Monitor className="size-4 text-success" aria-hidden /> : <Server className="size-4 text-primary" aria-hidden />}
          {browser ? "Xử lý trên trình duyệt, file không rời máy bạn" : "Xử lý trên máy chủ, xoá file ngay sau khi xong"}
        </p>
      </header>

      <div className="mt-10">
        <ToolMount component={t.component} preset={t.preset ?? {}} slug={t.slug} />
      </div>

      {related.length > 0 && (
        <section aria-labelledby="related" className="mt-24 border-t border-border pt-12">
          <h2 id="related" className="font-display text-2xl font-semibold tracking-[-0.025em]">
            Công cụ khác{cat ? ` trong "${cat.name}"` : ""}
          </h2>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((r) => (
              <li key={r.slug}>
                <Link href={toolHref(r)} className="group flex h-full items-center gap-3 rounded-xl border border-border bg-surface p-3.5 hover:border-primary/40">
                  <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
                    <ToolIcon name={r.icon} className="size-[18px]" />
                  </span>
                  <span className="text-sm font-medium text-heading group-hover:text-primary">{r.name}</span>
                </Link>
              </li>
            ))}
          </ul>
          <Link href="/tools" className="mt-6 inline-block text-sm font-medium text-primary hover:underline">
            Xem tất cả công cụ
          </Link>
        </section>
      )}
    </LpContainer>
  );
}
