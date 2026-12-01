import { z } from "zod";

/**
 * Cấu hình nội dung (brief) của một phiên biên tập. Mọi trường đều có mặc định hợp lý để
 * người dùng chỉ cần nhập chủ đề. Dùng chung cho client (form) và server (kiểm tra).
 */
export const EDITORIAL_MODES = ["TOPIC", "OUTLINE", "REWRITE", "EXPAND", "IMPROVE", "SEO", "REFERENCES"] as const;
export type EditorialModeKey = (typeof EDITORIAL_MODES)[number];

export const modeInfo: Record<EditorialModeKey, { label: string; description: string; needsPost: boolean }> = {
  TOPIC: { label: "Viết từ chủ đề", description: "Nghiên cứu, lập dàn ý rồi viết bài từ một chủ đề hoặc từ khoá.", needsPost: false },
  OUTLINE: { label: "Viết từ dàn ý", description: "Dán dàn ý có sẵn (H2/H3), duyệt lại rồi viết từng phần.", needsPost: false },
  REFERENCES: { label: "Tổng hợp từ tài liệu", description: "Viết dựa trên các URL, tệp hoặc ghi chú bạn cung cấp.", needsPost: false },
  REWRITE: { label: "Viết lại bài", description: "Viết lại bài có sẵn, giữ nguyên ý và dữ kiện.", needsPost: true },
  EXPAND: { label: "Mở rộng nội dung", description: "Chọn một phần của bài có sẵn để viết sâu hơn.", needsPost: true },
  IMPROVE: { label: "Cải thiện câu chữ", description: "Sửa diễn đạt, ngữ pháp và độ mạch lạc của bài có sẵn.", needsPost: true },
  SEO: { label: "Tối ưu SEO", description: "Đề xuất metadata, cấu trúc heading và liên kết nội bộ cho bài có sẵn.", needsPost: true },
};

export const toneOptions = {
  professional: "Chuyên nghiệp, điềm đạm",
  friendly: "Gần gũi, dễ hiểu",
  expert: "Chuyên gia, đi thẳng vào kỹ thuật",
  direct: "Ngắn gọn, thẳng thắn",
  conversational: "Trò chuyện, kể chuyện",
} as const;

export const intentOptions = {
  auto: "Để AI phân tích",
  informational: "Tìm hiểu thông tin",
  commercial: "So sánh trước khi mua",
  transactional: "Sẵn sàng mua/đăng ký",
  navigational: "Tìm một trang cụ thể",
} as const;

export const lengthOptions = {
  short: { label: "Ngắn (~800 từ)", words: [700, 900] },
  medium: { label: "Vừa (~1.500 từ)", words: [1300, 1700] },
  long: { label: "Dài (~2.500 từ)", words: [2200, 2800] },
} as const;

export const depthOptions = {
  basic: "Cơ bản — người mới",
  intermediate: "Trung cấp — đã có nền tảng",
  expert: "Chuyên sâu — người trong nghề",
} as const;

export const imageStyleOptions = {
  auto: "Để AI chọn theo nội dung",
  photo: "Ảnh chụp tư liệu/editorial",
  illustration: "Minh hoạ tối giản",
} as const;

const keyOf = <T extends Record<string, unknown>>(o: T) => Object.keys(o) as [keyof T & string, ...(keyof T & string)[]];

const httpUrl = z
  .string()
  .trim()
  .max(500)
  .refine((u) => /^https?:\/\/[^\s]+$/i.test(u), "URL phải bắt đầu bằng http:// hoặc https://");

export const briefSchema = z.object({
  topic: z.string().trim().max(300, "Chủ đề tối đa 300 ký tự.").default(""),
  primaryKeyword: z.string().trim().max(120).default(""),
  secondaryKeywords: z.array(z.string().trim().min(1).max(80)).max(12).default([]),
  language: z.enum(["vi", "en"]).default("vi"),
  audience: z.string().trim().max(300).default(""),
  searchIntent: z.enum(keyOf(intentOptions)).default("auto"),
  tone: z.enum(keyOf(toneOptions)).default("professional"),
  toneNote: z.string().trim().max(300).default(""),
  length: z.enum(keyOf(lengthOptions)).default("medium"),
  depth: z.enum(keyOf(depthOptions)).default("intermediate"),
  categoryId: z.string().max(40).default(""),
  mustInclude: z.string().trim().max(2000).default(""),
  avoid: z.string().trim().max(2000).default(""),
  cta: z.string().trim().max(500).default(""),
  featuredImage: z.boolean().default(true),
  inlineImages: z.number().int().min(0).max(4).default(1),
  imageStyle: z.enum(keyOf(imageStyleOptions)).default("auto"),
  webResearch: z.boolean().default(true),
  referenceUrls: z.array(httpUrl).max(10, "Tối đa 10 URL.").default([]),
  referenceNotes: z.string().max(20_000, "Ghi chú tham khảo tối đa 20.000 ký tự.").default(""),
  outlineText: z.string().max(10_000).default(""),
});

export type Brief = z.infer<typeof briefSchema>;

export const defaultBrief = (): Brief => briefSchema.parse({});
