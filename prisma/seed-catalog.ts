/**
 * Tính năng bổ sung, câu hỏi thường gặp (trang chủ) và SEO mặc định — gọi từ seed chính (`npm run db:seed`,
 * hoặc RUN_SEED=1 trong Docker). Mỗi nhóm chỉ được tạo khi bảng/khoá tương ứng còn trống, nên chạy lại không
 * ghi đè và không tạo lại mục đã xoá trong Admin.
 */
import type { PrismaClient } from "../src/generated/prisma/client";
import { homepageFaqs } from "../src/content/home";

const optionalFeatures = [
  { key: "content-page", name: "Trang nội dung bổ sung", description: "Thêm một trang theo bố cục hiện có; nội dung và hình ảnh do khách cung cấp.", priceType: "FIXED" as const, price: 600_000, sortOrder: 0 },
  { key: "second-language", name: "Thêm ngôn ngữ", description: "Cần xác định số trang, bản dịch và cách quản lý trước khi báo giá.", priceType: "QUOTE" as const, price: null, sortOrder: 1 },
  { key: "booking", name: "Đặt lịch trực tuyến", description: "Chi phí phụ thuộc lịch trống, thông báo và cách xác nhận lịch.", priceType: "QUOTE" as const, price: null, sortOrder: 2 },
  { key: "payment", name: "Thanh toán trực tuyến", description: "Báo giá sau khi xác định cổng thanh toán và quy trình đơn hàng.", priceType: "QUOTE" as const, price: null, sortOrder: 3 },
  { key: "integration", name: "Kết nối phần mềm khác", description: "Cần xem tài liệu hệ thống hiện có và phạm vi dữ liệu cần đồng bộ.", priceType: "QUOTE" as const, price: null, sortOrder: 4 },
];

const faqKeys = ["duration", "pricing-scope", "manage-content", "existing-hosting", "mobile", "maintenance", "custom-features"];

export async function seedCatalogExtras(db: PrismaClient) {
  if ((await db.optionalFeature.count()) === 0) {
    await db.optionalFeature.createMany({ data: optionalFeatures.map((f) => ({ ...f, priceStatus: "PROPOSED" as const })) });
    console.log(`Seed: ${optionalFeatures.length} tính năng bổ sung.`);
  }

  if ((await db.faqEntry.count()) === 0) {
    await db.faqEntry.createMany({
      data: homepageFaqs.map((faq, index) => {
        const key = faqKeys[index];
        if (!key || !faq.q || !faq.a) throw new Error(`FAQ không hợp lệ ở vị trí ${index}.`);
        return { key, question: faq.q, answer: faq.a, isPublished: true, sortOrder: index };
      }),
    });
    console.log(`Seed: ${homepageFaqs.length} câu hỏi thường gặp.`);
  }

  if (!(await db.siteSetting.findUnique({ where: { key: "seo" }, select: { key: true } }))) {
    await db.siteSetting.create({
      data: {
        key: "seo",
        value: {
          siteTitle: "KDigital — Website chuyên nghiệp. Dấu ấn riêng.",
          defaultDescription: "KDigital thiết kế website theo mẫu và theo yêu cầu, phù hợp với thương hiệu và mục tiêu của bạn.",
          ogImageUrl: null,
          allowIndexing: true,
          googleVerification: null,
        },
      },
    });
    console.log("Seed: cài đặt SEO mặc định.");
  }
}
