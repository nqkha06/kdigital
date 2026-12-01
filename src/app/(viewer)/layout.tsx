/** Layout toàn màn hình cho trình xem demo website mẫu (không có header/footer của site). */
export default function ViewerLayout({ children }: { children: React.ReactNode }) {
  return <main className="flex min-h-dvh flex-col bg-stage">{children}</main>;
}
