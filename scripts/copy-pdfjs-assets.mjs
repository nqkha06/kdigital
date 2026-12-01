// Sao chép tài nguyên pdf.js (wasm giải mã ảnh, cmaps, font chuẩn) vào public/pdfjs để trình duyệt tải.
// Chạy tự động sau `npm install` (postinstall). Thư mục public/pdfjs không đưa vào git.
import { cp, mkdir } from "node:fs/promises";

await mkdir("public/pdfjs", { recursive: true });
for (const dir of ["wasm", "cmaps", "standard_fonts"]) {
  await cp(`node_modules/pdfjs-dist/${dir}`, `public/pdfjs/${dir}`, { recursive: true });
}
console.log("pdf.js assets → public/pdfjs");
