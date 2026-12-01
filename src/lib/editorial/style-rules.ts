/**
 * Quy tắc văn phong dùng chung: đưa vào prompt (để AI tránh) và kiểm tra cứng sau khi viết
 * (lint.ts) — không phụ thuộc vào việc model có làm theo hay không.
 */

/** Cụm từ sáo rỗng thường gặp trong văn bản máy viết. So khớp không phân biệt hoa thường. */
export const CLICHE_PHRASES: { phrase: string; lang: "vi" | "en" }[] = [
  { phrase: "trong thời đại công nghệ số", lang: "vi" },
  { phrase: "trong thời đại số", lang: "vi" },
  { phrase: "trong thời đại 4.0", lang: "vi" },
  { phrase: "trong bối cảnh hiện nay", lang: "vi" },
  { phrase: "ngày nay, hơn bao giờ hết", lang: "vi" },
  { phrase: "hơn bao giờ hết", lang: "vi" },
  { phrase: "không thể phủ nhận", lang: "vi" },
  { phrase: "đóng vai trò vô cùng quan trọng", lang: "vi" },
  { phrase: "vô cùng quan trọng", lang: "vi" },
  { phrase: "chìa khoá vàng", lang: "vi" },
  { phrase: "chìa khóa vàng", lang: "vi" },
  { phrase: "bí quyết thành công", lang: "vi" },
  { phrase: "nâng tầm", lang: "vi" },
  { phrase: "bứt phá", lang: "vi" },
  { phrase: "cách mạng hoá", lang: "vi" },
  { phrase: "cách mạng hóa", lang: "vi" },
  { phrase: "hãy cùng tìm hiểu", lang: "vi" },
  { phrase: "hãy cùng khám phá", lang: "vi" },
  { phrase: "cùng tìm hiểu nhé", lang: "vi" },
  { phrase: "bài viết này sẽ giúp bạn", lang: "vi" },
  { phrase: "tóm lại, có thể thấy", lang: "vi" },
  { phrase: "nhìn chung, có thể thấy", lang: "vi" },
  { phrase: "điều này cho thấy", lang: "vi" },
  { phrase: "đây là một trong những", lang: "vi" },
  { phrase: "một cách hiệu quả nhất", lang: "vi" },
  { phrase: "tối ưu hoá trải nghiệm", lang: "vi" },
  { phrase: "giải pháp toàn diện", lang: "vi" },
  { phrase: "in today's digital age", lang: "en" },
  { phrase: "in today's fast-paced world", lang: "en" },
  { phrase: "in the ever-evolving", lang: "en" },
  { phrase: "it's important to note", lang: "en" },
  { phrase: "it is important to note", lang: "en" },
  { phrase: "delve into", lang: "en" },
  { phrase: "unlock the power", lang: "en" },
  { phrase: "game-changer", lang: "en" },
  { phrase: "a testament to", lang: "en" },
  { phrase: "navigating the", lang: "en" },
  { phrase: "in conclusion", lang: "en" },
  { phrase: "seamless", lang: "en" },
  { phrase: "elevate your", lang: "en" },
  { phrase: "100% human-written", lang: "en" },
  { phrase: "undetectable ai", lang: "en" },
];

/** Ngưỡng kiểm tra cứng. */
export const STYLE_LIMITS = {
  /** "không chỉ … mà còn" tối đa trong cả bài. */
  notOnlyButAlso: 2,
  /** Câu hỏi tu từ tối đa trong thân bài. */
  rhetoricalQuestions: 3,
  /** Độ dài heading tối đa (ký tự). */
  headingChars: 70,
  /** Đoạn văn dài hơn → nên tách. */
  paragraphWords: 120,
  /** Tỷ lệ % từ khoá chính trên tổng số từ coi là nhồi. */
  keywordDensityPct: 2.5,
  /** Tỷ lệ section dùng danh sách vượt mức này → lạm dụng bullet. */
  listSectionRatio: 0.6,
};

/** Mô-típ ảnh AI đại trà cần tránh — dùng trong prompt ảnh và kiểm tra prompt người dùng sửa. */
export const IMAGE_AVOID_MOTIFS: { pattern: RegExp; label: string }[] = [
  { pattern: /\bneon\b|cyberpunk|synthwave/i, label: "màu neon / cyberpunk" },
  { pattern: /hologra/i, label: "hologram" },
  { pattern: /\brobot|android\b|humanoid/i, label: "robot" },
  { pattern: /glowing brain|brain.*glow|neural network visual/i, label: "não phát sáng" },
  { pattern: /handshake/i, label: "bắt tay" },
  { pattern: /futuristic (ui|interface|dashboard)|floating (ui|screens?|interface)/i, label: "giao diện tương lai lơ lửng" },
  { pattern: /(showing|with|displaying) (a |an )?(dashboard|analytics|charts?|graphs?|code)|lines of code/i, label: "màn hình/dashboard giả" },
  { pattern: /cinematic lighting|dramatic lighting|volumetric light|god rays/i, label: "ánh sáng cinematic giả" },
  { pattern: /glossy 3d|3d render|plastic|octane render|unreal engine/i, label: "3D bóng nhựa" },
  { pattern: /gradient background|abstract gradient/i, label: "nền gradient vô nghĩa" },
  { pattern: /(with|showing|featuring|displaying|bearing) (an? |the )?(brand )?(logo|wordmark|headline|slogan)|text that (says|reads)|caption reading|sign reading/i, label: "chữ hoặc logo do AI tạo" },
  { pattern: /stock photo|corporate team smiling|business people in suits/i, label: "ảnh stock doanh nghiệp sáo rỗng" },
  { pattern: /\bglow(ing)?\b.*(laptop|screen)|(laptop|screen).*\bglow/i, label: "laptop phát sáng" },
];

export function imagePromptWarnings(prompt: string) {
  return IMAGE_AVOID_MOTIFS.filter((m) => m.pattern.test(prompt)).map((m) => m.label);
}
