/** Chụp website Nếp Wear đang chạy để cập nhật kho template KDigital. */
import { chromium } from "playwright";
import sharp from "sharp";
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const base = process.env.NEP_WEAR_URL ?? "http://localhost:3010";
const output = new URL("../public/templates/nep-wear/", import.meta.url);
await mkdir(output, { recursive: true });

const browser = await chromium.launch({ headless: true });
const desktop = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });

async function ready(page) {
  await page.evaluate(async () => {
    await document.fonts.ready;
    const visible = [...document.images].filter(image => {
      const rect = image.getBoundingClientRect();
      return rect.bottom > 0 && rect.top < innerHeight;
    });
    await Promise.race([
      Promise.all(visible.map(image => image.decode().catch(() => {}))),
      new Promise(resolve => setTimeout(resolve, 3500)),
    ]);
  });
  await page.waitForTimeout(350);
}

async function capture(page, name, fullPage = false) {
  await ready(page);
  const png = await page.screenshot({ fullPage, animations: "disabled", style: "nextjs-portal{display:none!important}" });
  const info = await sharp(png).webp({ quality: fullPage ? 76 : 86, effort: 5 }).toFile(fileURLToPath(new URL(name, output)));
  console.log(`${name}: ${info.width}×${info.height}, ${Math.round(info.size / 1024)} KB`);
}

try {
  const page = await desktop.newPage();
  await page.goto(base, { waitUntil: "networkidle" });
  await capture(page, "home-desktop-v3.webp");
  await capture(page, "home-full-desktop-v3.webp", true);
  await page.locator("#season-heading").evaluate(element => window.scrollTo(0, element.getBoundingClientRect().top + window.scrollY - 110));
  await capture(page, "products-desktop-v3.webp");
  await page.goto(`${base}/catalog/all`, { waitUntil: "networkidle" });
  await capture(page, "catalog-desktop-v3.webp");
  const productHref = await page.locator('a[href^="/product/"]').first().getAttribute("href");
  if (!productHref) throw new Error("Không tìm thấy sản phẩm trong danh mục.");
  await page.goto(new URL(productHref, base).toString(), { waitUntil: "networkidle" });
  await capture(page, "product-desktop-v3.webp");
  await page.getByRole("radio", { name: "L", exact: true }).first().click();
  await page.getByRole("button", { name: "Thêm vào giỏ", exact: true }).first().click();
  await page.goto(`${base}/cart`, { waitUntil: "networkidle" });
  await capture(page, "cart-desktop-v3.webp");

  const phone = await mobile.newPage();
  await phone.goto(base, { waitUntil: "networkidle" });
  await capture(phone, "home-mobile-v3.webp");
  await phone.goto(`${base}/catalog/all`, { waitUntil: "networkidle" });
  await capture(phone, "catalog-mobile-v3.webp");
} finally {
  await browser.close();
}
