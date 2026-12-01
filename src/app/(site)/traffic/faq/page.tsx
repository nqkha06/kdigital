import { Hl } from "@/components/ui/highlight";
import type { Metadata } from "next";

import { FaqBlock } from "@/components/marketing/faq-block";
import { PageHeader } from "@/components/marketing/page-header";
import { trafficFaqs } from "@/content/traffic";
import { TrafficSignup } from "@/features/traffic/sections";

export const metadata: Metadata = {
  title: "Câu hỏi thường gặp về Traffic User",
  description: "Giải đáp về Traffic User: tác động đến SEO, bản chất lượt truy cập, cách đo lường, chính sách nội dung.",
  alternates: { canonical: "/traffic/faq" },
};

export default function TrafficFaqPage() {
  return (
    <>
      <PageHeader
        crumbs={[
          { label: "Traffic User", href: "/traffic" },
          { label: "Câu hỏi thường gặp", href: "/traffic/faq" },
        ]}
        title={<>Câu hỏi thường gặp về <Hl>Traffic User</Hl></>}
        lede="Những điều nên biết trước khi đăng ký — kể cả những điều dịch vụ không làm được."
      />
      <FaqBlock items={trafficFaqs} title="Giải đáp" tone="default" contactHref="/traffic#dang-ky" />
      <TrafficSignup />
    </>
  );
}
