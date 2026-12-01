// Chụp ảnh toàn trang các bản demo (/demo/[slug]) để làm ảnh trưng bày trên trang chủ và thư viện mẫu.
// Cần server đang chạy và Playwright:  npx -y playwright@latest install chromium
//   BASE_URL=http://localhost:3877 node scripts/capture-showcase.mjs
// Sau khi chạy, cập nhật width/height trong src/features/demos/showcase.ts theo kết quả in ra.
import { chromium } from "playwright";
import sharp from "sharp";

const base = process.env.BASE_URL ?? "http://localhost:3877";
const slugs = ["phong-kham-nha-khoa", "ra-mat-ung-dung"];

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
for (const slug of slugs) {
  await page.goto(`${base}/demo/${slug}`, { waitUntil: "networkidle" });
  await page.evaluate(() => document.querySelector("[data-demo-bar]")?.remove());
  await page.evaluate(() => document.fonts.ready);
  const png = await page.screenshot({ fullPage: true });
  const out = `public/showcase/${slug}.jpg`;
  const info = await sharp(png).jpeg({ quality: 84, mozjpeg: true }).toFile(out);
  console.log(`${out}: ${info.width}x${info.height}`);
}
await browser.close();
