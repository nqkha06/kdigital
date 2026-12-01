import type { Metadata, Viewport } from "next";

// Font tự host (hỗ trợ đầy đủ tiếng Việt), không phụ thuộc Google Fonts lúc build.
import "@fontsource/be-vietnam-pro/400.css";
import "@fontsource/be-vietnam-pro/500.css";
import "@fontsource/be-vietnam-pro/600.css";
import "@fontsource/be-vietnam-pro/700.css";
import "@fontsource-variable/bricolage-grotesque/wght.css";
import "./globals.css";

import { ThemeScript } from "@/components/theme/theme-script";
import { siteConfig } from "@/config/site";
import { getSettings } from "@/server/content/settings";

/** Metadata mặc định — tiêu đề, mô tả, ảnh chia sẻ và chế độ index lấy từ Admin › SEO. */
export async function generateMetadata(): Promise<Metadata> {
  const { seo } = await getSettings();
  return {
    metadataBase: new URL(siteConfig.url),
    title: { default: seo.siteTitle, template: `%s | ${siteConfig.name}` },
    description: seo.defaultDescription,
    applicationName: siteConfig.name,
    icons: {
      icon: [
        { url: "/favicon.svg", type: "image/svg+xml", sizes: "any" },
        { url: "/icon-192.png", type: "image/png", sizes: "192x192" },
        { url: "/icon-512.png", type: "image/png", sizes: "512x512" },
      ],
      apple: [{ url: "/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
    },
    alternates: { canonical: "/" },
    openGraph: {
      type: "website",
      locale: siteConfig.locale,
      url: siteConfig.url,
      siteName: siteConfig.name,
      title: seo.siteTitle,
      description: seo.defaultDescription,
      images: [{ url: seo.ogImageUrl ?? "/og-kdigital.png", width: 1200, height: 630, alt: "KDigital — Website chuyên nghiệp. Dấu ấn riêng." }],
    },
    twitter: {
      card: "summary_large_image",
      title: seo.siteTitle,
      description: seo.defaultDescription,
      images: [new URL(seo.ogImageUrl ?? "/og-kdigital.png", siteConfig.url).toString()],
    },
    formatDetection: { telephone: false },
    robots: seo.allowIndexing ? { index: true, follow: true } : { index: false, follow: false },
    ...(seo.googleVerification ? { verification: { google: seo.googleVerification } } : {}),
  };
}

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fafaf9" },
    { media: "(prefers-color-scheme: dark)", color: "#0a1020" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="vi" suppressHydrationWarning>
      <head>
        <ThemeScript />
      </head>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
