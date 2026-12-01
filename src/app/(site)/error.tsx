"use client";

import * as React from "react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Container } from "@/components/ui/section";

export default function SiteError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  React.useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <Container className="flex min-h-[60vh] flex-col items-start justify-center py-20">
      <p className="text-sm font-medium text-danger">Không tải được trang</p>
      <h1 className="mt-3 text-h2 font-semibold">Trang này đang gặp sự cố khi tải dữ liệu.</h1>
      <p className="mt-4 max-w-[52ch] text-muted-foreground">
        Hãy thử tải lại. Nếu lỗi vẫn tiếp diễn, bạn có thể quay về trang chủ hoặc liên hệ trực tiếp với chúng tôi.
        {error.digest && <span className="mt-2 block text-xs">Mã lỗi: {error.digest}</span>}
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Button onClick={reset}>Tải lại trang</Button>
        <Button asChild variant="secondary">
          <Link href="/">Về trang chủ</Link>
        </Button>
      </div>
    </Container>
  );
}
