import Link from "next/link";

import { cn } from "@/lib/utils";
import { brandArtwork } from "./brand-artwork";

export type BrandLogoVariant = "auto" | "light" | "dark" | "monochrome";

export interface BrandLogoProps {
  variant?: BrandLogoVariant;
  size?: number;
  showTagline?: boolean;
  className?: string;
}

/** The same vector paths are used by the generated standalone brand assets. */
export function BrandLogo({ variant = "auto", size = 48, showTagline = true, className }: BrandLogoProps) {
  const { markPaths, textX, wordmarkBaseline, taglineBaseline, wordmark, tagline, height, fullWidth, compactWidth } = brandArtwork;

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${showTagline ? fullWidth : compactWidth} ${height}`}
      width={(showTagline ? fullWidth : compactWidth) * size / height}
      height={size}
      className={cn("brand-logo h-auto max-w-full shrink-0", `brand-logo--${variant}`, className)}
      role="img"
      aria-label={showTagline ? "KDigital — Professional Web Solutions" : "KDigital"}
    >
      {markPaths.map((d, index) => <path key={index} d={d} fill="var(--brand-mark)" />)}
      <g fill="var(--brand-word)" transform={`translate(${textX} ${wordmarkBaseline}) scale(${wordmark.scale} ${-wordmark.scale})`}>
        {wordmark.glyphs.map((glyph, index) => (
          <path key={index} transform={`translate(${glyph.x} 0)`} d={glyph.d} />
        ))}
      </g>
      {showTagline && (
        <g fill="var(--brand-tag)" transform={`translate(${textX} ${taglineBaseline}) scale(${tagline.scale} ${-tagline.scale})`}>
          {tagline.glyphs.map((glyph, index) => (
            <path key={index} transform={`translate(${glyph.x} 0)`} d={glyph.d} />
          ))}
        </g>
      )}
    </svg>
  );
}

export function Logo({
  className,
  variant = "auto",
  size = 48,
  showTagline = false,
}: Omit<BrandLogoProps, "showTagline"> & { showTagline?: boolean | "responsive" }) {
  return (
    <Link href="/" aria-label="KDigital — Trang chủ" className={cn("inline-flex shrink-0 items-center rounded-md", className)}>
      {showTagline === "responsive" ? (
        <>
          <BrandLogo variant={variant} size={Math.min(size, 48)} showTagline className="sm:hidden" />
          <BrandLogo variant={variant} size={size} showTagline className="hidden sm:block" />
        </>
      ) : (
        <BrandLogo variant={variant} size={size} showTagline={showTagline} />
      )}
    </Link>
  );
}
