// Sau khi server khởi động: xoá cache sinh lúc build (khi không có DB) rồi tải trước các trang trong sitemap.
const base = `http://127.0.0.1:${process.env.PORT || 3000}`;
const secret = process.env.REVALIDATE_SECRET;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitHealthy(timeoutMs = 60_000) {
  const end = Date.now() + timeoutMs;
  while (Date.now() < end) {
    try {
      const r = await fetch(`${base}/api/health`);
      if (r.ok) return true;
    } catch {}
    await sleep(1000);
  }
  return false;
}

if (!(await waitHealthy())) {
  console.error("[warmup] Server chưa sẵn sàng sau 60 giây");
  process.exit(1);
}

if (!secret) {
  console.warn("[warmup] Chưa đặt REVALIDATE_SECRET: trang có thể hiển thị dữ liệu rỗng tới khi cache hết hạn hoặc admin lưu nội dung.");
} else {
  const r = await fetch(`${base}/api/internal/revalidate`, { method: "POST", headers: { authorization: `Bearer ${secret}` } });
  console.log(`[warmup] revalidate: ${r.status}`);
}

let paths = ["/"];
try {
  const xml = await (await fetch(`${base}/sitemap.xml`)).text();
  paths = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
} catch (e) {
  console.warn("[warmup] Không đọc được sitemap", e);
}

let ok = 0;
for (let i = 0; i < paths.length; i += 4) {
  const batch = paths.slice(i, i + 4);
  const res = await Promise.allSettled(batch.map((p) => fetch(base + p).then((r) => r.arrayBuffer().then(() => r.status))));
  ok += res.filter((r) => r.status === "fulfilled" && r.value < 400).length;
}
console.log(`[warmup] Đã tải trước ${ok}/${paths.length} trang`);
