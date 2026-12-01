import type { Metadata } from "next";

import { FaqBlock } from "@/components/marketing/faq-block";
import { trafficFaqs } from "@/content/traffic";
import {
  TrafficDistribution,
  TrafficHero,
  TrafficMeasurement,
  TrafficPackages,
  TrafficSignup,
  TrafficSteps,
  TrafficUseCases,
} from "@/features/traffic/sections";

export const metadata: Metadata = {
  title: "Traffic User — phân phối lượt truy cập có kiểm soát",
  description:
    "Dịch vụ phân phối lượt truy cập theo cấu hình: trang đích, khung giờ, khu vực, thiết bị. Dùng để kiểm tra website, cấu hình đo lường và hỗ trợ chiến dịch.",
  alternates: { canonical: "/traffic" },
};

export default function TrafficPage() {
  return (
    <>
      <TrafficHero />
      <TrafficUseCases />
      <TrafficDistribution />
      <TrafficSteps />
      <TrafficMeasurement />
      <TrafficPackages />
      <FaqBlock items={trafficFaqs.slice(0, 4)} tone="default" contactHref="/traffic#dang-ky" withJsonLd={false} />
      <TrafficSignup />
    </>
  );
}
