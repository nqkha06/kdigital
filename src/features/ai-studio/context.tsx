"use client";

import * as React from "react";
import type { Editor } from "@tiptap/react";

import type { Brief } from "@/lib/editorial/brief";
import type { Outline } from "@/lib/editorial/doc";
import type { AssistResult, DraftResult, JobView, MediaData, OutlineResult, ResearchData, ReviewData, SectionResult, SeoSuggestions, SessionMeta } from "@/lib/editorial/types";
import type { ActionResult } from "./actions";

export type MainView = "prepare" | "outline" | "write" | "preview";
export type SideTab = "assistant" | "review" | "seo" | "media" | "sources";

export interface Proposals {
  draft: { jobId: string; result: DraftResult } | null;
  outline: { jobId: string; result: OutlineResult & { titleAlternatives?: string[] } } | null;
  sections: { jobId: string; result: SectionResult }[];
  assists: { jobId: string; result: AssistResult; range: { from: number; to: number }; links: string[] }[];
}

export interface StudioFlags {
  webSearch: boolean;
  images: boolean;
  configured: boolean;
  canPublish: boolean;
}

export interface StudioCtx {
  sessionId: string;
  mode: string;
  flags: StudioFlags;
  editor: Editor | null;
  categories: { id: string; name: string }[];
  title: string;
  setTitle: (t: string) => void;
  brief: Brief;
  setBrief: (b: Brief) => void;
  meta: SessionMeta;
  setMeta: (m: SessionMeta) => void;
  cover: { url: string; alt: string };
  setCover: (c: { url: string; alt: string }) => void;
  outline: Outline | null;
  setOutline: (o: Outline | null) => void;
  outlineApprovedAt: string | null;
  setOutlineApprovedAt: (v: string | null) => void;
  research: ResearchData | null;
  review: ReviewData | null;
  seo: SeoSuggestions | null;
  media: MediaData | null;
  version: () => number;
  setView: (v: MainView) => void;
  setTab: (t: SideTab) => void;
  /** Bắt đầu tác vụ AI (tự lưu bản làm việc trước nếu cần). */
  run: (params: Record<string, unknown> & { kind: string }, opts?: { flush?: boolean }) => Promise<ActionResult<string>>;
  jobs: Record<string, JobView>;
  latest: (kind: string) => JobView | null;
  cancel: (id: string) => Promise<unknown>;
  retry: (id: string) => Promise<unknown>;
  proposals: Proposals;
  setProposals: React.Dispatch<React.SetStateAction<Proposals>>;
  flush: () => Promise<boolean>;
  markDirty: () => void;
  notify: (msg: string, tone?: "info" | "error" | "success") => void;
  refreshState: () => Promise<void>;
  /** Ghi nhớ vùng chọn đã gửi cho trợ lý để áp dụng kết quả đúng chỗ. */
  registerAssist: (jobId: string, meta: { range: { from: number; to: number }; links: string[] }) => void;
  /** Thay toàn bộ nội dung editor bằng bản đã lưu trên server (sau áp dụng bản nháp/khôi phục). */
  loadContent: (content: unknown, version: number) => void;
}

export const StudioContext = React.createContext<StudioCtx | null>(null);

export function useStudio() {
  const ctx = React.useContext(StudioContext);
  if (!ctx) throw new Error("useStudio phải nằm trong StudioContext");
  return ctx;
}
