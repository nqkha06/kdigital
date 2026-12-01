import type { Metadata } from "next";

import { Hl } from "@/components/ui/highlight";
import { Container, Section } from "@/components/ui/section";
import { PageHeader } from "@/components/marketing/page-header";
import { QrGenerator } from "@/features/tools/qr-generator";

export const metadata: Metadata = {
  title: "Tạo mã QR miễn phí",
  description: "Tạo mã QR cho đường dẫn, văn bản, số điện thoại, email, Wi-Fi. Tuỳ chỉnh màu, tải PNG độ phân giải cao hoặc SVG để in.",
  alternates: { canonical: "/tools/qr-code" },
};

export default function QrCodePage() {
  return (
    <>
      <PageHeader
        crumbs={[
          { label: "Công cụ", href: "/tools" },
          { label: "Tạo mã QR", href: "/tools/qr-code" },
        ]}
        title={<>Tạo <Hl>mã QR</Hl> miễn phí</>}
        lede="Chọn loại nội dung, nhập thông tin và tải mã về. Mã được tạo ngay trên trình duyệt, kể cả mật khẩu Wi-Fi cũng không rời khỏi máy bạn."
      />
      <Section className="pt-12 sm:pt-14">
        <Container>
          <QrGenerator />
        </Container>
      </Section>
    </>
  );
}
