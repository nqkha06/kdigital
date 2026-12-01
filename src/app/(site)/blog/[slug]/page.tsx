import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Container, Section } from "@/components/ui/section";
import { CtaBand } from "@/components/marketing/cta-band";
import { JsonLd } from "@/components/marketing/json-ld";
import { Breadcrumbs } from "@/components/marketing/page-header";
import { siteConfig } from "@/config/site";
import { formatDateVN } from "@/features/blog/format";
import { PostCard } from "@/features/blog/post-card";
import { getPostBySlug, getPosts, getRelatedPosts } from "@/server/content/queries";

export async function generateStaticParams() {
  const posts = await getPosts();
  return posts.length ? posts.map((p) => ({ slug: p.slug })) : [{ slug: "_" }];
}

export async function generateMetadata({ params }: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) return {};
  const title = post.seoTitle || post.title;
  const description = post.seoDescription || post.excerpt;
  return {
    title,
    description,
    alternates: { canonical: post.canonicalUrl || `/blog/${post.slug}` },
    openGraph: {
      type: "article",
      title,
      description,
      publishedTime: post.publishedAt?.toISOString(),
      modifiedTime: post.updatedAt.toISOString(),
      ...(post.coverUrl ? { images: [post.coverUrl] } : {}),
    },
  };
}

export default async function BlogPostPage({ params }: PageProps<"/blog/[slug]">) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) notFound();
  const related = await getRelatedPosts(post.id, post.category?.id ?? null);
  const url = new URL(`/blog/${post.slug}`, siteConfig.url).toString();

  return (
    <>
      <article>
        <header className="border-b border-border pb-12 pt-10 sm:pt-14">
          <Container className="max-w-[820px]">
            <Breadcrumbs
              items={[
                { label: "Blog", href: "/blog" },
                ...(post.category ? [{ label: post.category.name, href: `/blog/category/${post.category.slug}` }] : []),
                { label: post.title, href: `/blog/${post.slug}` },
              ]}
            />
            <h1 className="mt-8 text-[clamp(2rem,1.5rem+2vw,3rem)] font-semibold leading-[1.12] tracking-[-0.03em]">{post.title}</h1>
            <p className="mt-5 text-lede text-muted-foreground">{post.excerpt}</p>
            <p className="mt-6 text-sm text-muted-foreground">
              {post.author?.name ?? siteConfig.name}
              {post.publishedAt && (
                <>
                  <span className="mx-2" aria-hidden>
                    /
                  </span>
                  <time dateTime={post.publishedAt.toISOString()}>{formatDateVN(post.publishedAt)}</time>
                </>
              )}
              <span className="mx-2" aria-hidden>
                /
              </span>
              {post.readingMinutes} phút đọc
            </p>
          </Container>
        </header>

        <Container className="max-w-[820px] py-14">
          {post.coverUrl && (
            <div className="relative mb-12 aspect-[16/9] overflow-hidden rounded-xl border border-border">
              <Image src={post.coverUrl} alt={post.coverAlt || post.title} fill priority sizes="(min-width: 820px) 820px, 100vw" className="object-cover" />
            </div>
          )}
          {/* HTML được sinh phía server từ tài liệu Tiptap với danh sách node/mark cố định (xem lib/tiptap/extensions). */}
          <div className="kd-prose" dangerouslySetInnerHTML={{ __html: post.contentHtml }} />
          <div className="mt-14 border-t border-border pt-8">
            <Link href="/blog" className="text-sm font-medium text-primary underline-offset-4 hover:underline">
              Tất cả bài viết
            </Link>
          </div>
        </Container>
      </article>

      {related.length > 0 && (
        <Section tone="surface" aria-labelledby="related-title">
          <Container>
            <h2 id="related-title" className="text-h3 font-semibold">
              Bài viết liên quan
            </h2>
            <div className="mt-8 grid gap-8 md:grid-cols-3">
              {related.map((p) => (
                <PostCard key={p.slug} post={p} />
              ))}
            </div>
          </Container>
        </Section>
      )}

      <CtaBand />

      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BlogPosting",
          headline: post.title,
          description: post.excerpt,
          datePublished: post.publishedAt?.toISOString(),
          dateModified: post.updatedAt.toISOString(),
          author: { "@type": post.author ? "Person" : "Organization", name: post.author?.name ?? siteConfig.name },
          publisher: { "@type": "Organization", name: siteConfig.name, url: siteConfig.url },
          mainEntityOfPage: url,
          inLanguage: "vi",
          ...(post.coverUrl ? { image: post.coverUrl } : {}),
        }}
      />
    </>
  );
}
