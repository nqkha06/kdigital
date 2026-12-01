"use client";

import * as React from "react";

import { Button } from "@/components/ui/button";

export default function AdminError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  React.useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="flex flex-col items-start gap-3 py-16">
      <p className="text-sm font-medium text-danger">Có lỗi xảy ra</p>
      <h1 className="text-2xl font-semibold tracking-[-0.02em]">Không tải được dữ liệu.</h1>
      <p className="text-muted-foreground">
        Kiểm tra kết nối cơ sở dữ liệu rồi thử lại.
        {error.digest && <span className="mt-1 block text-xs">Mã lỗi: {error.digest}</span>}
      </p>
      <Button onClick={reset}>Thử lại</Button>
    </div>
  );
}
