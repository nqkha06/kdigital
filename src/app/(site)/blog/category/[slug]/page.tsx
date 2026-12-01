import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Container, Section } from "@/components/ui/section";
import { PageHeader } from "@/components/marketing/page-header";
import { getBlogCategories, getPosts } from "@/server/content/queries";
import { CategoryNav } from "@/features/blog/category-nav";
import { PostCard } from "@/features/blog/post-card";

export async function generateStaticParams() {
  const categories = await getBlogCategories();
  return categories.length ? categories.map((c) => ({ slug: c.slug })) : [{ slug: "_" }];
}

async function getCategory(slug: string) {
  return (await getBlogCategories()).find((c) => c.slug === slug) ?? null;
}

export async function generateMetadata({ params }: PageProps<"/blog/category/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const c = await getCategory(slug);
  if (!c) return {};
  return { title: `${c.name} — Blog`, description: c.description, alternates: { canonical: `/blog/category/${c.slug}` } };
}

export default async function BlogCategoryPage({ params }: PageProps<"/blog/category/[slug]">) {
  const { slug } = await params;
  const category = await getCategory(slug);
  if (!category) notFound();
  const [posts, categories] = await Promise.all([getPosts(category.slug), getBlogCategories()]);

  return (
    <>
      <PageHeader
        crumbs={[
          { label: "Blog", href: "/blog" },
          { label: category.name, href: `/blog/category/${category.slug}` },
        ]}
        title={category.name}
        lede={category.description}
      />
      <Section className="pt-12 sm:pt-14">
        <Container>
          <CategoryNav categories={categories} active={category.slug} />
          {posts.length > 0 ? (
            <div className="mt-12 grid gap-x-8 gap-y-14 md:grid-cols-2 lg:grid-cols-3">
              {posts.map((p) => (
                <PostCard key={p.slug} post={p} />
              ))}
            </div>
          ) : (
            <p className="mt-12 text-muted-foreground">Danh mục này chưa có bài viết.</p>
          )}
        </Container>
      </Section>
    </>
  );
}
