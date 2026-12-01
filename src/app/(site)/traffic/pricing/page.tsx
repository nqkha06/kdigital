import { Hl } from "@/components/ui/highlight";
import type { Metadata } from "next";

import { PageHeader } from "@/components/marketing/page-header";
import { TrafficPackages, TrafficSignup } from "@/features/traffic/sections";

export const metadata: Metadata = {
  title: "Bảng giá Traffic User",
  description: "Các gói dịch vụ Traffic User theo khối lượng và mức độ cấu hình. Báo giá sau khi rà soát website.",
  alternates: { canonical: "/traffic/pricing" },
};

export default function TrafficPricingPage() {
  return (
    <>
      <PageHeader
        crumbs={[
          { label: "Traffic User", href: "/traffic" },
          { label: "Bảng giá", href: "/traffic/pricing" },
        ]}
        title={<>Bảng giá <Hl>Traffic User</Hl></>}
        lede="Chi phí phụ thuộc khối lượng lượt truy cập, số trang đích và mức độ cấu hình. Chúng tôi rà soát website trước, sau đó gửi báo giá cụ thể."
      />
      <TrafficPackages withHeader={false} />
      <TrafficSignup />
    </>
  );
}
