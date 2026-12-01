import { Hl } from "@/components/ui/highlight";
import type { Metadata } from "next";

import { PageHeader } from "@/components/marketing/page-header";
import { TrafficDistribution, TrafficMeasurement, TrafficSignup, TrafficSteps } from "@/features/traffic/sections";

export const metadata: Metadata = {
  title: "Traffic User hoạt động thế nào",
  description: "Cơ chế phân phối lượt truy cập theo cấu hình, quy trình đăng ký chiến dịch và phương pháp đo lường của Traffic User.",
  alternates: { canonical: "/traffic/how-it-works" },
};

export default function TrafficHowItWorksPage() {
  return (
    <>
      <PageHeader
        crumbs={[
          { label: "Traffic User", href: "/traffic" },
          { label: "Cách hoạt động", href: "/traffic/how-it-works" },
        ]}
        title={<>Cách Traffic User <Hl>hoạt động</Hl></>}
        lede="Lượt truy cập được phân phối theo cấu hình bạn duyệt trước: trang đích, khung giờ, khu vực, thiết bị và hành vi trên trang. Báo cáo dựa trên đúng cấu hình đó."
      />
      <TrafficSteps />
      <TrafficDistribution />
      <TrafficMeasurement />
      <TrafficSignup />
    </>
  );
}
