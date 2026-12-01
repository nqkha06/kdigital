import type { Metadata } from "next";

export const metadata: Metadata = {
  title: { default: "Quản trị", template: "%s | Quản trị KDigital" },
  robots: { index: false, follow: false },
};

/** Khu vực quản trị: không dùng header/footer của website công khai. */
export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return <div className="min-h-dvh bg-background">{children}</div>;
}
