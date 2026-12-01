import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

/** Domain công khai của bucket R2 (nếu dùng) — cho phép next/image tối ưu ảnh từ đó. */
const r2PublicUrl = process.env.R2_PUBLIC_URL ? new URL(process.env.R2_PUBLIC_URL) : null;

/**
 * Content Security Policy.
 * Next.js chèn script inline để hydrate nên cần 'unsafe-inline' (dùng nonce sẽ buộc mọi trang render động
 * và mất prerender tĩnh). Các nguồn khác bị giới hạn ở chính domain.
 */
const csp = [
  "default-src 'self'",
  // 'wasm-unsafe-eval': pdf.js dùng WebAssembly để giải mã ảnh JPEG 2000/JBIG2 trong PDF.
  `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'${isDev ? " 'unsafe-eval'" : ""}`,
  "worker-src 'self' blob:",
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' data: blob:${r2PublicUrl ? ` ${r2PublicUrl.origin}` : ""}`,
  "font-src 'self' data:",
  `connect-src 'self' blob: data:${isDev ? " ws: wss:" : ""}`,
  // Trình xem /templates/[slug]/demo nhúng link demo https do Admin nhập.
  "frame-src 'self' https:",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  ...(isDev ? [] : [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" }]),
];

const nextConfig: NextConfig = {
  // Đóng gói tối giản cho Docker (xem Dockerfile).
  output: "standalone",
  poweredByHeader: false,
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // Cho phép forbidden() khi người dùng admin thiếu quyền.
    authInterrupts: true,
    // Upload ảnh qua Server Action (mỗi lần 1 ảnh ≤ 5MB + phần đầu multipart).
    serverActions: { bodySizeLimit: "6mb" },
  },
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: r2PublicUrl
      ? [{ protocol: r2PublicUrl.protocol.replace(":", "") as "https" | "http", hostname: r2PublicUrl.hostname, pathname: "/**" }]
      : [],
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // Khu vực quản trị và API nội bộ: không cache ở trình duyệt/proxy.
      { source: "/admin/:path*", headers: [{ key: "Cache-Control", value: "private, no-store" }, { key: "X-Robots-Tag", value: "noindex, nofollow" }] },
      { source: "/api/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex" }] },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
