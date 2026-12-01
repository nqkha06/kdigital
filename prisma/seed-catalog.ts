/** Seed catalog thương mại trên database development, giữ nguyên bản chỉnh sửa trong Admin. */
import "dotenv/config";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "../src/generated/prisma/client";
import { templates } from "../src/content/templates";
import { homepageFaqs } from "../src/content/home";
import { showcase } from "../src/features/demos/showcase";

const url = new URL(process.env.DATABASE_URL ?? "postgres://invalid@invalid/invalid");
if (!["localhost", "127.0.0.1", "::1"].includes(url.hostname) || process.env.NODE_ENV === "production") {
  throw new Error("Catalog seed chỉ được chạy với database development trên máy cục bộ.");
}

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: url.toString() }) });

const catalog = [
  { slug: "ra-mat-ung-dung", code: "KD-LP-01", price: 4_900_000, summary: "Giao diện giới thiệu ứng dụng, bảng giá và biểu mẫu đăng ký.", description: "Mẫu landing page một trang cho sản phẩm phần mềm. Bản demo thể hiện bố cục giới thiệu tính năng, bảng giá và biểu mẫu đăng ký; cách lưu và xử lý thông tin đăng ký được xác định khi báo giá.", scope: ["Thay logo, màu sắc và nội dung trên bố cục mẫu", "Cấu hình thông tin liên hệ và biểu mẫu theo phạm vi thống nhất"], features: ["Bố cục giới thiệu sản phẩm một trang", "Khối giới thiệu tính năng và bảng giá", "Biểu mẫu đăng ký trong giao diện mẫu"] },
  { slug: "phong-kham-nha-khoa", code: "KD-SVC-01", price: 8_900_000, summary: "Giao diện dịch vụ, bác sĩ và biểu mẫu yêu cầu lịch hẹn.", description: "Mẫu giới thiệu phòng khám, dịch vụ và đội ngũ bác sĩ. Bản demo minh họa cách khách gửi yêu cầu lịch hẹn; quy trình xác nhận, quản lý lịch và thông báo được báo giá theo nhu cầu thực tế.", scope: ["Thay bộ nhận diện, thông tin dịch vụ và đội ngũ", "Cấu hình biểu mẫu yêu cầu đặt lịch theo phạm vi thống nhất"], features: ["Giao diện giới thiệu dịch vụ và đội ngũ", "Bảng thông tin dịch vụ", "Biểu mẫu yêu cầu đặt lịch"] },
] as const;

const optionalFeatures = [
  { key: "content-page", name: "Trang nội dung bổ sung", description: "Thêm một trang theo bố cục hiện có; nội dung và hình ảnh do khách cung cấp.", priceType: "FIXED" as const, price: 600_000, sortOrder: 0 },
  { key: "second-language", name: "Thêm ngôn ngữ", description: "Cần xác định số trang, bản dịch và cách quản lý trước khi báo giá.", priceType: "QUOTE" as const, price: null, sortOrder: 1 },
  { key: "booking", name: "Đặt lịch trực tuyến", description: "Chi phí phụ thuộc lịch trống, thông báo và cách xác nhận lịch.", priceType: "QUOTE" as const, price: null, sortOrder: 2 },
  { key: "payment", name: "Thanh toán trực tuyến", description: "Báo giá sau khi xác định cổng thanh toán và quy trình đơn hàng.", priceType: "QUOTE" as const, price: null, sortOrder: 3 },
  { key: "integration", name: "Kết nối phần mềm khác", description: "Cần xem tài liệu hệ thống hiện có và phạm vi dữ liệu cần đồng bộ.", priceType: "QUOTE" as const, price: null, sortOrder: 4 },
];

async function main() {
  let templatesUpdated = 0;
  let templatesSkipped = 0;
  let contentUpdated = 0;
  let featuresCreated = 0;
  let featuresSkipped = 0;
  let faqCreated = 0;
  let faqSkipped = 0;
  let settingsCreated = 0;

  for (const item of catalog) {
    const source = templates.find((template) => template.slug === item.slug);
    const image = showcase[item.slug]?.image;
    if (!source || !image || !existsSync(join(process.cwd(), "public", image.slice(1)))) {
      throw new Error(`Thiếu source hoặc ảnh chụp thật cho mẫu ${item.slug}.`);
    }
    const row = await db.template.findUnique({ where: { slug: item.slug } });
    if (!row) throw new Error(`Chưa có mẫu ${item.slug}; chạy seed nội dung gốc trước.`);
    // Chỉ cập nhật bản seed nguyên trạng. Chỉnh sửa bất kỳ trong Admin sẽ đổi updatedAt.
    if (row.priceFrom !== null || row.createdAt.getTime() !== row.updatedAt.getTime()) {
      templatesSkipped++;
    } else {
      const result = await db.template.updateMany({
      where: { id: row.id, priceFrom: null, updatedAt: row.updatedAt },
      data: {
        code: item.code,
        priceFrom: item.price,
        priceStatus: "PROPOSED",
        demoUrl: `/demo/${item.slug}`,
        customizationScope: [...item.scope],
        deliveryNotes: "Giá triển khai tham khảo cho giao diện và phạm vi tùy chỉnh nêu trên. Hosting, tên miền, bảo trì, nội dung bổ sung và chức năng nghiệp vụ được báo riêng. Chức năng trong bản demo chỉ minh họa giao diện; phạm vi vận hành được chốt trong báo giá.",
        features: [...item.features],
      },
      });
      templatesUpdated += result.count;
    }
    // Chỉ biên tập câu chữ cũ nếu Admin chưa sửa chính các trường nội dung này.
    const revised = await db.template.updateMany({
      where: { id: row.id, summary: source.summary, description: source.description },
      data: { summary: item.summary, description: item.description },
    });
    contentUpdated += revised.count;
  }

  for (const feature of optionalFeatures) {
    const existing = await db.optionalFeature.findUnique({ where: { key: feature.key }, select: { id: true } });
    if (existing) { featuresSkipped++; continue; }
    await db.optionalFeature.create({ data: { ...feature, priceStatus: "PROPOSED" } });
    featuresCreated++;
  }
  const faqKeys = ["duration", "pricing-scope", "manage-content", "existing-hosting", "mobile", "maintenance", "custom-features"];
  for (const [index, faq] of homepageFaqs.entries()) {
    const key = faqKeys[index];
    if (!key || !faq.q || !faq.a) throw new Error(`FAQ không hợp lệ ở vị trí ${index}.`);
    const existing = await db.faqEntry.findUnique({ where: { key }, select: { id: true } });
    if (existing) { faqSkipped++; continue; }
    await db.faqEntry.create({ data: { key, question: faq.q, answer: faq.a, isPublished: true, sortOrder: index } });
    faqCreated++;
  }
  const seoSetting = await db.siteSetting.findUnique({ where: { key: "seo" }, select: { key: true } });
  if (!seoSetting) {
    await db.siteSetting.create({ data: { key: "seo", value: {
      siteTitle: "KDigital — Website chuyên nghiệp. Dấu ấn riêng.",
      defaultDescription: "KDigital thiết kế website theo mẫu và theo yêu cầu, phù hợp với thương hiệu và mục tiêu của bạn.",
      ogImageUrl: null,
      allowIndexing: true,
      googleVerification: null,
    } } });
    settingsCreated++;
  }
  console.log(JSON.stringify({ templatesUpdated, templatesSkipped, contentUpdated, featuresCreated, featuresSkipped, faqCreated, faqSkipped, settingsCreated }, null, 2));
}

main().catch((error) => { console.error(error); process.exitCode = 1; }).finally(() => db.$disconnect());
