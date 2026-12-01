"use client";

import dynamic from "next/dynamic";
import type { ComponentType } from "react";
import { Loader2 } from "lucide-react";

import type { ComponentKey } from "./catalog";
import type { ToolProps } from "./tools/types";

const loading = () => (
  <div className="flex h-64 items-center justify-center rounded-2xl border border-dashed border-border-strong">
    <Loader2 className="size-6 animate-spin text-muted-foreground" aria-hidden />
  </div>
);

/** Mỗi công cụ là một chunk riêng, chỉ tải khi mở trang công cụ đó. */
export const toolComponents: Record<ComponentKey, ComponentType<ToolProps>> = {
  merge: dynamic(() => import("./tools/merge"), { ssr: false, loading }),
  split: dynamic(() => import("./tools/split"), { ssr: false, loading }),
  pages: dynamic(() => import("./tools/pages"), { ssr: false, loading }),
  "images-to-pdf": dynamic(() => import("./tools/images-to-pdf"), { ssr: false, loading }),
  "pdf-to-images": dynamic(() => import("./tools/pdf-to-images"), { ssr: false, loading }),
  watermark: dynamic(() => import("./tools/watermark"), { ssr: false, loading }),
  "page-numbers": dynamic(() => import("./tools/page-numbers"), { ssr: false, loading }),
  editor: dynamic(() => import("./tools/editor"), { ssr: false, loading }),
  crop: dynamic(() => import("./tools/crop"), { ssr: false, loading }),
  resize: dynamic(() => import("./tools/resize"), { ssr: false, loading }),
  metadata: dynamic(() => import("./tools/metadata"), { ssr: false, loading }),
  info: dynamic(() => import("./tools/info"), { ssr: false, loading }),
  nup: dynamic(() => import("./tools/nup"), { ssr: false, loading }),
  "split-half": dynamic(() => import("./tools/split-half"), { ssr: false, loading }),
  "pdf-to-text": dynamic(() => import("./tools/pdf-to-text"), { ssr: false, loading }),
  "text-to-pdf": dynamic(() => import("./tools/text-to-pdf"), { ssr: false, loading }),
  flatten: dynamic(() => import("./tools/flatten"), { ssr: false, loading }),
  password: dynamic(() => import("./tools/password"), { ssr: false, loading }),
  "image-convert": dynamic(() => import("./tools/image-convert"), { ssr: false, loading }),
  "to-pdf": dynamic(() => import("./tools/to-pdf"), { ssr: false, loading }),
  compress: dynamic(() => import("./tools/server-tools").then((m) => m.CompressTool), { ssr: false, loading }),
  grayscale: dynamic(() => import("./tools/server-tools").then((m) => m.GrayscaleTool), { ssr: false, loading }),
  linearize: dynamic(() => import("./tools/server-tools").then((m) => m.LinearizeTool), { ssr: false, loading }),
  repair: dynamic(() => import("./tools/server-tools").then((m) => m.RepairTool), { ssr: false, loading }),
  protect: dynamic(() => import("./tools/server-tools").then((m) => m.ProtectTool), { ssr: false, loading }),
  unlock: dynamic(() => import("./tools/server-tools").then((m) => m.UnlockTool), { ssr: false, loading }),
  ocr: dynamic(() => import("./tools/server-tools").then((m) => m.OcrTool), { ssr: false, loading }),
  pdfa: dynamic(() => import("./tools/server-tools").then((m) => m.PdfaTool), { ssr: false, loading }),
  "pdf-to-tiff": dynamic(() => import("./tools/server-tools").then((m) => m.PdfToTiffTool), { ssr: false, loading }),
  "pdf-to-svg": dynamic(() => import("./tools/server-tools").then((m) => m.PdfToSvgTool), { ssr: false, loading }),
  "server-image": dynamic(() => import("./tools/server-tools").then((m) => m.ServerImageTool), { ssr: false, loading }),
  raster: dynamic(() => import("./tools/raster"), { ssr: false, loading }),
  redact: dynamic(() => import("./tools/redact"), { ssr: false, loading }),
  "fill-form": dynamic(() => import("./tools/fill-form"), { ssr: false, loading }),
  bookmarks: dynamic(() => import("./tools/bookmarks"), { ssr: false, loading }),
  booklet: dynamic(() => import("./tools/booklet"), { ssr: false, loading }),
  poster: dynamic(() => import("./tools/poster"), { ssr: false, loading }),
  overlay: dynamic(() => import("./tools/overlay"), { ssr: false, loading }),
  "extract-images": dynamic(() => import("./tools/extract-images"), { ssr: false, loading }),
  viewer: dynamic(() => import("./tools/viewer"), { ssr: false, loading }),
  search: dynamic(() => import("./tools/search"), { ssr: false, loading }),
  compare: dynamic(() => import("./tools/compare"), { ssr: false, loading }),
  invoice: dynamic(() => import("./tools/invoice"), { ssr: false, loading }),
  "pdf-to-word": dynamic(() => import("./tools/server-tools").then((m) => m.PdfToWordTool), { ssr: false, loading }),
};

export function ToolMount({ component, preset, slug }: { component: ComponentKey; preset: ToolProps["preset"]; slug: string }) {
  const C = toolComponents[component];
  return <C preset={preset} slug={slug} />;
}
