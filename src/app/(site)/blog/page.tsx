import { Hl } from "@/components/ui/highlight";
import type { Metadata } from "next";

import { Container, Section } from "@/components/ui/section";
import { PageHeader } from "@/components/marketing/page-header";
import { getBlogCategories, getPosts } from "@/server/content/queries";
import { CategoryNav } from "@/features/blog/category-nav";
import { PostCard } from "@/features/blog/post-card";

export const metadata: Metadata = {
  title: "Blog",
  description: "Kiến thức về thiết kế website, chi phí, SEO kỹ thuật và vận hành website cho doanh nghiệp.",
  alternates: { canonical: "/blog" },
};

export default async function BlogPage() {
  const [posts, categories] = await Promise.all([getPosts(), getBlogCategories()]);
  return (
    <>
      <PageHeader
        crumbs={[{ label: "Blog", href: "/blog" }]}
        title={<>Blog <Hl>KDigital</Hl></>}
        lede="Ghi chép thực tế về làm website: chọn giải pháp, đọc báo giá, chuẩn bị ra mắt và vận hành sau đó."
      />
      <Section className="pt-12 sm:pt-14">
        <Container>
          <CategoryNav categories={categories} />
          {posts.length > 0 ? (
            <div className="mt-12 grid gap-x-8 gap-y-14 md:grid-cols-2 lg:grid-cols-3">
              {posts.map((p) => (
                <PostCard key={p.slug} post={p} />
              ))}
            </div>
          ) : (
            <p className="mt-12 text-muted-foreground">Chưa có bài viết nào.</p>
          )}
        </Container>
      </Section>
    </>
  );
}
