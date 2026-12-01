import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { demoComponents } from "@/features/demos/demo-map";
import { demoSlugs, showcase } from "@/features/demos/showcase";

/** Trang tĩnh hoàn toàn; chặn tới khi render xong thay vì hiển thị khung chờ. */
export const instant = false;

export function generateStaticParams() {
  return demoSlugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/demo/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const s = showcase[slug];
  if (!s) return {};
  return {
    title: `Demo ${s.brand}`,
    description: `Bản demo website mẫu do KDigital thiết kế. ${s.brand} là thương hiệu hư cấu dùng để minh hoạ.`,
    robots: { index: false, follow: true },
  };
}

export default async function DemoPage({ params }: PageProps<"/demo/[slug]">) {
  const { slug } = await params;
  const Demo = demoComponents[slug];
  if (!Demo) notFound();
  return (
    <>
      <div data-demo-bar className="sticky top-0 z-50 bg-[#0b1730] text-[13px] text-white/85">
        <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-x-6 gap-y-1 px-5 py-2.5">
          <Link href={`/templates/${slug}`} className="inline-flex items-center gap-1.5 font-medium text-white hover:underline">
            <ArrowLeft className="size-3.5" aria-hidden />
            KDigital · Website mẫu
          </Link>
          <p className="hidden md:block">Bản demo. Tên thương hiệu, sản phẩm, giá và hình minh hoạ là hư cấu.</p>
          <Link href={`/quote?template=${slug}`} className="rounded-full bg-white px-3.5 py-1 font-medium text-[#0b1730] hover:bg-white/90">
            Dùng mẫu này
          </Link>
        </div>
      </div>
      <div className="kd-demo">
        <Demo />
      </div>
    </>
  );
}
