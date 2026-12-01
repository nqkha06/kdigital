import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/section";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";

export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main id="main">
        <Container className="flex min-h-[60vh] flex-col items-start justify-center py-24">
          <p className="text-sm font-medium text-primary">Lỗi 404</p>
          <h1 className="mt-3 text-h2 font-semibold">Không tìm thấy trang bạn cần.</h1>
          <p className="mt-4 max-w-[52ch] text-muted-foreground">
            Đường dẫn có thể đã thay đổi, hoặc trang này đang được xây dựng. Bạn có thể quay về trang chủ hoặc xem các
            dịch vụ của KDigital.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild>
              <Link href="/">Về trang chủ</Link>
            </Button>
            <Button asChild variant="secondary">
              <Link href="/quote">Yêu cầu báo giá</Link>
            </Button>
          </div>
        </Container>
      </main>
      <SiteFooter />
    </>
  );
}
