import type { Metadata } from "next";

import { Hl } from "@/components/ui/highlight";
import { Container, Section } from "@/components/ui/section";
import { PageHeader } from "@/components/marketing/page-header";
import { SeoPreview } from "@/features/tools/seo-preview";

export const metadata: Metadata = {
  title: "Xem trước kết quả tìm kiếm Google",
  description: "Kiểm tra tiêu đề và meta description có bị cắt trên Google không. Đo theo độ rộng hiển thị thay vì chỉ đếm ký tự.",
  alternates: { canonical: "/tools/seo-preview" },
};

export default function SeoPreviewPage() {
  return (
    <>
      <PageHeader
        crumbs={[
          { label: "Công cụ", href: "/tools" },
          { label: "Xem trước kết quả Google", href: "/tools/seo-preview" },
        ]}
        title={<>Xem trước <Hl>kết quả Google</Hl></>}
        lede="Google cắt tiêu đề và mô tả theo độ rộng hiển thị, không theo số ký tự. Công cụ đo bằng đúng font hiển thị để bạn biết phần nào sẽ bị cắt."
      />
      <Section className="pt-12 sm:pt-14">
        <Container>
          <SeoPreview />
        </Container>
      </Section>
    </>
  );
}
