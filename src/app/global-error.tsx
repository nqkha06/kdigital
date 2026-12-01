"use client";

import * as React from "react";

/** Lỗi ở root layout — thay toàn bộ trang nên phải tự có <html>/<body> và style tối thiểu. */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  React.useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="vi">
      <body style={{ margin: 0, fontFamily: "system-ui, -apple-system, Segoe UI, sans-serif", background: "#f7f8fa", color: "#2b303a" }}>
        <main style={{ maxWidth: 560, margin: "15vh auto", padding: "0 24px" }}>
          <p style={{ color: "#c2362b", fontSize: 14, fontWeight: 600 }}>KDigital đang gặp sự cố</p>
          <h1 style={{ color: "#0b1b36", fontSize: 28, lineHeight: 1.2, margin: "12px 0" }}>Trang không tải được.</h1>
          <p style={{ lineHeight: 1.6 }}>
            Vui lòng thử lại sau ít phút. Nếu cần gấp, hãy gửi email cho chúng tôi.
            {error.digest && <span style={{ display: "block", marginTop: 8, fontSize: 12, color: "#5e6778" }}>Mã lỗi: {error.digest}</span>}
          </p>
          <button
            onClick={reset}
            style={{ marginTop: 16, background: "#2d5bff", color: "#fff", border: 0, borderRadius: 10, padding: "12px 20px", fontSize: 15, cursor: "pointer" }}
          >
            Tải lại trang
          </button>
        </main>
      </body>
    </html>
  );
}
