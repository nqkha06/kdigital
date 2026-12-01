import Link from "next/link";

import type { PostCardView } from "@/server/content/queries";
import { tones } from "@/lib/tones";
import { cn } from "@/lib/utils";
import { formatDateVN } from "./format";

export function PostCard({ post }: { post: PostCardView }) {
  const category = post.category;
  return (
    <article className="group relative flex h-full flex-col rounded-xl border border-border bg-surface p-6 transition-colors hover:border-border-strong">
      <p className="text-[0.8125rem] text-muted-foreground">
        {category && (
          <>
            <Link
              href={`/blog/category/${category.slug}`}
              className={cn("relative z-10 inline-flex rounded-full px-2.5 py-0.5 font-medium hover:underline underline-offset-4", tones[category.tone].soft, tones[category.tone].fg)}
            >
              {category.name}
            </Link>
            <span className="mx-2" aria-hidden>
              /
            </span>
          </>
        )}
        {post.publishedAt && <time dateTime={post.publishedAt.toISOString()}>{formatDateVN(post.publishedAt)}</time>}
      </p>
      <h2 className="mt-3 text-xl font-semibold leading-snug tracking-[-0.015em] group-hover:text-primary">
        <Link href={`/blog/${post.slug}`} className="after:absolute after:inset-0">
          {post.title}
        </Link>
      </h2>
      <p className="mt-3 flex-1 leading-relaxed text-muted-foreground">{post.excerpt}</p>
      <p className="mt-5 text-[0.8125rem] text-muted-foreground">{post.readingMinutes} phút đọc</p>
    </article>
  );
}
