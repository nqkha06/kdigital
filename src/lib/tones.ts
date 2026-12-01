/**
 * Màu phụ theo nhóm nội dung. Class viết đầy đủ để Tailwind quét được.
 * - soft: nền nhạt; fg: chữ/icon; ring: viền nhấn; bar: thanh màu đặc.
 */
export type Tone = "blue" | "teal" | "amber" | "violet" | "coral";

export const tones: Record<Tone, { soft: string; fg: string; ring: string; bar: string }> = {
  blue: { soft: "bg-tone-blue-soft", fg: "text-tone-blue", ring: "group-hover:border-tone-blue/50", bar: "bg-tone-blue" },
  teal: { soft: "bg-tone-teal-soft", fg: "text-tone-teal", ring: "group-hover:border-tone-teal/50", bar: "bg-tone-teal" },
  amber: { soft: "bg-tone-amber-soft", fg: "text-tone-amber", ring: "group-hover:border-tone-amber/50", bar: "bg-tone-amber-solid" },
  violet: { soft: "bg-tone-violet-soft", fg: "text-tone-violet", ring: "group-hover:border-tone-violet/50", bar: "bg-tone-violet" },
  coral: { soft: "bg-tone-coral-soft", fg: "text-tone-coral", ring: "group-hover:border-tone-coral/50", bar: "bg-tone-coral" },
};

/** Vòng màu dùng cho danh sách có thứ tự (quy trình, bước…). */
export const toneCycle: Tone[] = ["blue", "teal", "amber", "violet", "coral"];
