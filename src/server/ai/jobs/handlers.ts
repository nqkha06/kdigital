import "server-only";

import { runAssist } from "../stages/assist";
import { runDraft, runSection } from "../stages/draft";
import { runImage, runImageConcepts } from "../stages/images";
import { runOutline } from "../stages/outline";
import { runResearch } from "../stages/research";
import { runReview } from "../stages/review";
import { runSeo } from "../stages/seo";
import type { JobHandler } from "./context";

/** Bảng handler theo loại job (worker tra theo AiJob.kind). */
export const jobHandlers: Record<string, JobHandler> = {
  RESEARCH: runResearch,
  OUTLINE: runOutline,
  DRAFT: runDraft,
  SECTION: runSection,
  REVIEW: runReview,
  SEO: runSeo,
  IMAGE_CONCEPTS: runImageConcepts,
  IMAGE: runImage,
  ASSIST: runAssist,
};
