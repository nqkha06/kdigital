import type { JSONContent } from "@tiptap/core";

import type { Outline } from "./doc";
import type { EditorialIssue } from "./lint";

/** Hình dạng dữ liệu JSON lưu trong EditorialSession / AiJob (dùng chung client & server). */

export interface ResearchSource {
  /** S1, S2… — model dùng mã này để trích dẫn. */
  id: string;
  /** web = do công cụ tìm kiếm của nhà cung cấp trả về; url/file/note = người dùng cung cấp. */
  kind: "web" | "url" | "file" | "note";
  url: string;
  title: string;
  /** Đoạn trích hiển thị cho biên tập viên. */
  excerpt: string;
  /** Đoạn văn nguồn mà API trích dẫn (chỉ có với kind=web). */
  citedTexts: string[];
  publishedAt: string;
  fetchedAt: string;
  /** Phát hiện dấu hiệu chèn lệnh trong nội dung nguồn. */
  suspicious: boolean;
  /** Tải/đọc lỗi → không dùng trong bài. */
  error: string;
}

export interface ResearchFinding {
  claim: string;
  sourceIds: string[];
  /** sourced = có mã nguồn hợp lệ kèm theo (biên tập viên vẫn cần đối chiếu); unverified = không có nguồn. */
  status: "sourced" | "unverified";
}

export interface ResearchData {
  /** web = có tìm kiếm trực tuyến; provided = chỉ tài liệu người dùng đưa; none = chỉ kiến thức của model. */
  mode: "web" | "provided" | "none";
  intent: string;
  audienceNeeds: string[];
  angle: string;
  findings: ResearchFinding[];
  gaps: string[];
  limitations: string[];
  sources: ResearchSource[];
  createdAt: string;
}

export interface SessionMeta {
  seoTitle: string;
  seoDescription: string;
  slug: string;
  excerpt: string;
  categoryId: string;
  canonicalUrl: string;
}

export const emptyMeta = (): SessionMeta => ({ seoTitle: "", seoDescription: "", slug: "", excerpt: "", categoryId: "", canonicalUrl: "" });

export interface ReviewData {
  /** Phiên bản nội dung được kiểm tra — nếu khác phiên bản hiện tại, kết quả có thể đã cũ. */
  version: number;
  summary: string;
  issues: EditorialIssue[];
  createdAt: string;
}

export interface SeoSuggestions {
  version: number;
  seoTitle: string;
  seoDescription: string;
  slug: string;
  excerpt: string;
  primaryKeyword: string;
  secondaryKeywords: string[];
  headingNotes: { current: string; suggestion: string; reason: string }[];
  internalLinks: { postId: string; slug: string; title: string; anchorText: string; reason: string }[];
  externalRefs: { sourceId: string; url: string; title: string; reason: string }[];
  imageAlts: { src: string; alt: string }[];
  notes: string[];
  createdAt: string;
}

export interface ImageConcept {
  id: string;
  placement: "featured" | "inline";
  /** H2 mà ảnh nên đặt sau (ảnh trong bài). */
  afterHeading: string;
  purpose: string;
  concept: string;
  medium: "photo" | "illustration";
  composition: string;
  lighting: string;
  palette: string;
  prompt: string;
  alt: string;
  size: "1536x1024" | "1024x1024" | "1024x1536";
  /** true = vị trí cần ảnh thật/đồ hoạ chính xác, không tạo bằng AI. */
  useRealAsset: boolean;
  realAssetNote: string;
}

export interface GeneratedAsset {
  id: string;
  conceptId: string;
  mediaId: string;
  url: string;
  alt: string;
  prompt: string;
  model: string;
  width: number;
  height: number;
  createdAt: string;
}

export interface MediaData {
  concepts: ImageConcept[];
  assets: GeneratedAsset[];
  conceptsCreatedAt: string;
}

/* ------------------------------------------------------------------ Kết quả job */

export interface DraftResult {
  op: "write" | "rewrite" | "improve";
  doc: JSONContent;
  /** Câu có số liệu/khẳng định cần kiểm chứng do model tự đánh dấu. */
  claimsToVerify: { section: string; excerpt: string; reason: string }[];
  appliedAt?: string;
}

export interface DraftProgress {
  sections: { id: string; heading: string; nodes: JSONContent[]; claims: { excerpt: string; reason: string }[] }[];
}

export interface SectionResult {
  op: "regenerate" | "expand" | "rewrite" | "improve";
  heading: string;
  /** Hash nội dung section lúc gửi — client chỉ thay khi section chưa bị sửa. */
  baseHash: string;
  nodes: JSONContent[];
  claimsToVerify: { excerpt: string; reason: string }[];
  appliedAt?: string;
}

export interface AssistResult {
  op: AssistOp;
  original: string;
  alternatives: string[];
  note: string;
}

export const ASSIST_OPS = {
  rewrite: "Viết lại",
  shorten: "Rút gọn",
  expand: "Mở rộng",
  simplify: "Đơn giản hoá",
  tone: "Đổi giọng điệu",
  grammar: "Sửa ngữ pháp, chính tả",
  seo: "Tối ưu SEO",
  alternatives: "Gợi ý phương án khác",
} as const;
export type AssistOp = keyof typeof ASSIST_OPS;

export interface OutlineResult {
  outline: Outline;
  appliedAt?: string;
}

/** Trạng thái job trả về cho client (không lộ dữ liệu nội bộ). */
export interface JobView {
  id: string;
  kind: string;
  status: "QUEUED" | "RUNNING" | "SUCCEEDED" | "FAILED" | "CANCELLED";
  progress: number;
  stage: string | null;
  attempts: number;
  maxAttempts: number;
  errorCode: string | null;
  errorMessage: string | null;
  result: unknown;
  costUsd: number | null;
  createdAt: string;
  finishedAt: string | null;
}
