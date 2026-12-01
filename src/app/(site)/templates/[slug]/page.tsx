import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { upcomingTemplates } from "@/content/upcoming-templates";
import type { ShowcaseImage, TemplateShowcaseData } from "@/content/template-showcases";
import { demoHref, showcase } from "@/features/demos/showcase";
import { TemplatePreview } from "@/features/templates/template-preview";
import { TemplateShowcase, type RelatedShowcase } from "@/features/templates/template-showcase";
import { formatVnd } from "@/lib/utils";
import { getOptionalFeatures, getTemplateBySlug, getTemplates } from "@/server/content/queries";

export async function generateStaticParams() {
  const templates = await getTemplates();
  return templates.length ? templates.map((t) => ({ slug: t.slug })) : [{ slug: "_" }];
}

export async function generateMetadata({ params }: PageProps<"/templates/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const t = await getTemplateBySlug(slug);
  if (!t) return {};
  const title = t.seoTitle || `Mẫu website ${t.name.toLowerCase()} — ${t.category.name}`;
  return {
    title,
    description: t.seoDescription || t.summary,
    alternates: { canonical: `/templates/${t.slug}` },
    openGraph: { title, description: t.summary, ...(showcase[slug] ? { images: [{ url: showcase[slug].image, width: showcase[slug].width, height: showcase[slug].height, alt: `Ảnh chụp mẫu website ${t.name}` }] } : {}) },
  };
}

export default async function TemplateDetailPage({ params }: PageProps<"/templates/[slug]">) {
  const { slug } = await params;
  const t = await getTemplateBySlug(slug);
  if (!t) notFound();

  const [templates, optionalFeatures] = await Promise.all([getTemplates(), getOptionalFeatures()]);
  const demo = demoHref(t);
  const captured = showcase[t.slug];
  const desktop: ShowcaseImage | null = captured
    ? { src: captured.image, alt: `Trang chủ mẫu ${t.name}`, label: "Trang chủ", width: captured.width, height: captured.height }
    : t.images[0]
      ? { src: t.images[0].url, alt: t.images[0].alt || `Ảnh chụp ${t.name}`, label: "Trang chủ", width: 1440, height: 900 }
      : null;
  const mobile: ShowcaseImage | null = captured
    ? { src: captured.mobile, alt: `Giao diện ${t.name} trên điện thoại`, label: "Trang chủ mobile", width: 390, height: 844 }
    : null;
  const gallery: ShowcaseImage[] = t.images.length > 1
    ? t.images.slice(1).map((image, index) => ({ src: image.url, alt: image.alt || `Giao diện ${t.name} ${index + 2}`, label: `Giao diện ${index + 2}`, width: 1440, height: 900 }))
    : captured && desktop
      ? [{ ...desktop, label: "Nội dung giữa trang", position: "center" }, { ...desktop, label: "Phần cuối trang", position: "bottom" }]
      : [];

  const scopeParts = [
    "Bản demo minh họa giao diện. Chức năng vận hành, nội dung cần nhập và phạm vi bàn giao được xác nhận trong báo giá trước khi triển khai.",
    t.deliveryNotes,
    optionalFeatures.length ? `Có thể yêu cầu thêm: ${optionalFeatures.map((feature) => feature.name.toLowerCase()).join(", ")}. Chi phí phụ thuộc lựa chọn và phạm vi thực tế.` : null,
  ].filter(Boolean);
  const data: TemplateShowcaseData = {
    slug: t.slug,
    name: t.name,
    summary: t.summary,
    category: t.category.name,
    industry: t.industry,
    status: "Website mẫu",
    price: t.priceFrom !== null ? `Từ ${formatVnd(t.priceFrom)}` : "Báo giá theo yêu cầu",
    demoUrl: demo,
    desktop,
    mobile,
    fullDesktop: captured && desktop ? desktop : null,
    gallery,
    mobileGallery: [],
    features: t.features,
    featuresHeading: "Trong bản demo",
    customization: t.customizationScope.length ? t.customizationScope : ["Phạm vi tùy chỉnh được trao đổi khi nhận yêu cầu."],
    pages: t.pages,
    scope: scopeParts.join(" "),
  };
  const related: RelatedShowcase[] = [
    ...templates.filter((item) => item.slug !== t.slug).map((item) => ({ slug: item.slug, name: item.name, category: item.category.name, image: item.images[0]?.url ?? showcase[item.slug]?.image ?? null })),
    ...upcomingTemplates.map((item) => ({ slug: item.slug, name: item.name, category: item.category.name, image: item.screenshots.homeDesktop })),
  ].slice(0, 3);

  return <TemplateShowcase data={data} related={related} previewFallback={<TemplatePreview layout={t.layout} accent={t.accent} className="rounded-md border border-border p-5" />} />;
}
