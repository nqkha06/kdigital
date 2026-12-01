import "server-only";

import type { AiJob } from "@/generated/prisma/client";
import type { RunContext } from "../usage";

/** Ngữ cảnh truyền cho handler của từng loại job. */
export interface JobContext extends RunContext {
  job: AiJob;
  input: Record<string, unknown>;
  /** Cập nhật tiến độ (0–100) và mô tả bước hiện tại cho giao diện. */
  progress(pct: number, stage: string): Promise<void>;
  /** Lưu kết quả trung gian (vd các phần đã viết xong) để retry có thể tiếp tục. */
  checkpoint(partial: unknown): Promise<void>;
  /** Ném lỗi CANCELLED nếu người dùng đã yêu cầu huỷ. */
  throwIfCancelled(): void;
}

export type JobHandler = (ctx: JobContext) => Promise<unknown>;
