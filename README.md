# KDigital.vn — Next.js

Nền tảng website của KDigital: giới thiệu & bán dịch vụ thiết kế/phát triển web, website mẫu, báo giá, blog, khu vực Traffic User và Admin.

## Chạy dự án

```bash
cp .env.example .env                              # rồi chỉnh giá trị
docker compose -f docker-compose.dev.yml up -d --wait   # PostgreSQL 17 (cổng 54329)
npm install                                       # tự chạy `prisma generate`
npm run db:migrate                                # áp dụng migrations trong prisma/migrations
npm run db:seed                                   # tạo admin đầu tiên + nội dung khởi tạo (chỉ khi bảng còn trống)
npm run dev                                       # http://localhost:3877
npm run check                                     # lint + typecheck + build
```

## Khu vực quản trị (/admin)

- Đăng nhập email + mật khẩu (scrypt), phiên lưu trong bảng `Session` (cookie httpOnly, SameSite=Lax, 7 ngày, tự gia hạn).
- `src/proxy.ts` chặn sớm khi chưa có cookie; xác thực và phân quyền thật nằm ở `requireUser()` (trang) và trong từng Server Action.
- Vai trò: **ADMIN** (toàn quyền), **EDITOR** (nội dung, media, SEO), **SALES** (leads, Traffic). Bảng quyền: `src/server/auth/permissions.ts`.
- Giới hạn đăng nhập: 5 lần / 15 phút / email, 10 lần / 15 phút / IP.
- Nhật ký (`AuditLog`): đăng nhập/đăng xuất, đăng nhập sai, tạo/sửa người dùng, đổi mật khẩu, đổi trạng thái và xoá lead.
- Đã có: Tổng quan, Leads / Báo giá, Traffic Inquiries (lọc, tìm kiếm, sắp xếp, phân trang tại DB; đổi trạng thái; ghi chú), Người dùng & phân quyền, Nhật ký, Tài khoản của tôi.
- Nội dung: Dịch vụ, Website mẫu + Danh mục, Dự án, Bài viết (Tiptap) + Danh mục, Gói giá (website & Traffic), Thư viện media, SEO, Cài đặt website.
- **AI Editorial Studio** (`/admin/studio`, quyền `ai.use` — ADMIN, EDITOR): nghiên cứu → dàn ý → viết → biên tập → SEO → ảnh → lưu nháp/xuất bản qua Blog. Tài liệu: `docs/ai-editorial-studio.md`. Chi phí: `/admin/ai-usage` (ADMIN).

## Kiểm thử

`npm test` — unit test và integration test (Node test runner qua `tsx`). Integration test cần một database riêng trong `TEST_DATABASE_URL`; xem `tests/README.md`.

## Nội dung & cache

- Trang công khai đọc dữ liệu qua `src/server/content/queries.ts` và `settings.ts` (`"use cache"` + `cacheTag`, `cacheLife("hours")`).
- Server Action trong Admin gọi `updateTag()` sau khi ghi → trang công khai cập nhật ngay ở request tiếp theo.
- Build thường (`npm run build`) đọc database để prerender. Build không cần DB: `KD_BUILD_SKIP_DB=1 npm run build` (dùng trong Docker) — truy vấn trả về rỗng, sau khi chạy gọi `POST /api/internal/revalidate` (header `Authorization: Bearer $REVALIDATE_SECRET`) để nạp dữ liệu thật. Container làm việc này tự động.
- `src/content/*.ts` là dữ liệu khởi tạo cho `npm run db:seed` và nội dung tĩnh của trang chủ (quy trình, điểm khác biệt, FAQ trang chủ, cấu hình công cụ ước tính, nội dung Traffic).
- Bài viết: lưu JSON Tiptap + HTML sinh phía server. HTML chỉ gồm node/mark khai báo trong `src/lib/tiptap/extensions.ts`; link/ảnh có URL không an toàn bị loại bỏ (`server/content/render-html.ts`).
- Tiêu đề có phần nhấn: đánh dấu bằng `*dấu sao*` trong dữ liệu, hoặc `<Hl>` trong JSX.

## Media

- Upload qua Server Action, mỗi lần 1 ảnh ≤ 5MB; nhận diện định dạng bằng magic bytes (JPG, PNG, WebP, GIF, AVIF; từ chối SVG).
- Có cấu hình `R2_*` → lưu Cloudflare R2 (thêm domain R2 vào `images.remotePatterns` tự động). Không có → lưu `storage/uploads`, phục vụ qua `/media/...`.
- Không xoá được ảnh đang dùng trong mẫu, dự án hoặc bài viết.

Form báo giá / liên hệ / Traffic User ghi vào PostgreSQL (`QuoteRequest`, `TrafficInquiry`).
Email thông báo cho quản trị viên gửi qua SMTP (`SMTP_*`, `ADMIN_NOTIFY_EMAIL`); nếu chưa cấu hình, yêu cầu vẫn được lưu và log ghi `mail.skipped`.
Chống spam: honeypot, thời gian điền tối thiểu 3 giây, giới hạn 5 lần / 10 phút / IP / loại form (bộ nhớ trong — đổi sang Redis nếu chạy nhiều instance).

Yêu cầu Node.js 24 (xem `.nvmrc`; tối thiểu 22.13). Dự án dùng **npm** (`package-lock.json`); không dùng pnpm/yarn để tránh hai lockfile lệch nhau.

Script phụ (`scripts/*`) dùng các gói trong `devDependencies`: `esbuild` (đóng gói seed cho Docker), `fontkit` + `@fontsource-variable/inter` (tạo logo), `playwright` (chụp ảnh website mẫu, cần `npx playwright install chromium` trước lần đầu), `sharp`.

## Công nghệ

Next.js 16 (App Router, Cache Components, Turbopack) · React 19 · TypeScript strict · Tailwind CSS v4 · Radix UI (component viết theo chuẩn shadcn/ui trong `src/components/ui`) · Lucide · Motion · font Be Vietnam Pro tự host qua `@fontsource`.

PostgreSQL + Prisma 7 (driver adapter `@prisma/adapter-pg`, client sinh vào `src/generated/prisma`), Zod 4, React Hook Form, Nodemailer.
Tiptap 3, Cloudflare R2 (`@aws-sdk/client-s3`), `qrcode` cho công cụ tạo mã QR.

## Trang khác

- `/tools`: bộ công cụ PDF (tham khảo PDF24). Danh mục, tìm kiếm, yêu thích (localStorage). Danh sách ở `src/features/pdf-tools/catalog.ts` (mục `planned` hiện nhãn "Sắp có").
  - Trình duyệt (pdf-lib, pdf.js, jszip): ghép, tách, xoay/xoá/xuất/sắp xếp trang, ảnh↔PDF, watermark, số trang, chỉnh sửa/ký/chú thích, cắt lề, đổi khổ, n-up, cắt đôi, metadata, thông tin, PDF↔văn bản, làm phẳng, nén/đổi ảnh, tạo mật khẩu, bôi đen, điền biểu mẫu, dấu trang, tập sách, poster, lớp phủ, xuất ảnh, đảo màu, raster hoá, xem/in, tìm kiếm, so sánh, tạo hoá đơn PDF (không phải hoá đơn điện tử). Font PDF có dấu tiếng Việt: `public/fonts/pdf` (DejaVu, đã cắt bớt).
  - Máy chủ (`/api/tools/[op]`, `src/server/tools`): nén (Ghostscript), thang xám, tối ưu web/sửa lỗi/bảo vệ/mở khoá (qpdf), Office/PS → PDF (LibreOffice), OCR tiếng Việt/Anh (Tesseract), PDF/A, PDF → TIFF/SVG (Ghostscript, Poppler), HEIC/TIFF/AVIF → JPG/PNG/PDF (ImageMagick, img2pdf). PDF → Word/DOCX (PyMuPDF + python-docx, script `scripts/tools/pdf_to_docx.py` + engine bố cục `kd_pdf2docx.py`; bản scan OCR bằng Tesseract). Cần các gói này trên máy chạy (Dockerfile đã cài; macOS: `brew install ghostscript qpdf poppler tesseract tesseract-lang imagemagick libheif img2pdf` và `brew install --cask libreoffice`). Hàng đợi giới hạn `TOOLS_CONCURRENCY`, file xoá ngay.
  - PDF sang Word cần Python 3.10+ có `pymupdf` và `python-docx`. Máy dev: `python3 -m venv .venv-tools && .venv-tools/bin/pip install pymupdf==2.2 python-docx==1.2.0` (tự nhận `.venv-tools`; hoặc đặt `TOOLS_PYTHON`). Docker đã cài sẵn ở `/opt/pdf2docx`.
  - Tài nguyên pdf.js được sao chép vào `public/pdfjs` khi `npm install` (postinstall).
  - Tạo mã QR (`/tools/qr-code`), Xem trước kết quả Google (`/tools/seo-preview`) giữ trang riêng.
- `/privacy`, `/terms`: nội dung viết theo dữ liệu website thật sự thu thập; ngày cập nhật ở `src/features/legal/legal-layout.tsx`. **Cần người có chuyên môn pháp lý rà soát trước khi chạy thật.**
- `/sitemap.xml`, `/robots.txt` sinh tự động; tắt index toàn site ở Admin → SEO.
- `/api/health`: kiểm tra server + DB (dùng cho healthcheck).
- Header bảo mật (CSP, HSTS, X-Frame-Options...) khai báo trong `next.config.ts`.

## Triển khai

Docker + Dokploy: xem [DEPLOY.md](DEPLOY.md).

## Cấu trúc thư mục

```
src/
  app/
    layout.tsx            Root layout: <html lang="vi">, font, metadata, ThemeScript
    not-found.tsx         404 dùng chung
    (site)/               Website công khai (header + footer)
      layout.tsx
      page.tsx            Trang chủ
      loading.tsx         Skeleton khi tải
      error.tsx           Trạng thái lỗi
    (site)/traffic/...    [Phase 2] Landing Traffic User
    (admin)/admin/...     [Phase 3] Dashboard quản trị, layout riêng
  components/
    ui/                   Primitive dùng chung: Button, Badge, Accordion, Sheet, Skeleton, Section/Container
    layout/               SiteHeader (mega menu), MobileNav, SiteFooter, AnnouncementBar, Logo
    theme/                ThemeScript (chống nháy), ThemeToggle
  features/
    home/                 Các section trang chủ + HeroBuildPreview
    templates/            TemplatePreview (dùng lại ở /templates)
  config/
    site.ts               Thông tin website, liên hệ, thanh thông báo (→ SiteSetting ở Phase 3)
    navigation.ts         Menu chính & footer
  content/                Dữ liệu khởi tạo có kiểu (services, templates, projects, home) → seed Prisma ở Phase 3
  features/leads/         Form báo giá, liên hệ, Traffic (schema Zod dùng chung + Server Actions)
  features/traffic/       Section khu vực /traffic
  features/blog/          PostCard, CategoryNav
  components/marketing/   PageHeader + Breadcrumbs (JSON-LD), FaqBlock, CtaBand, JsonLd
  server/                 db (Prisma), rate-limit, mailer, logger, request-meta — chỉ chạy phía server
  lib/utils.ts            cn(), formatVnd()
prisma/
  schema.prisma           Phase 2: QuoteRequest, TrafficInquiry (+ enum LeadType, LeadStatus)
  migrations/             Migrations có quản lý — không chỉnh tay migration đã áp dụng
```

## Design system

Token màu, chữ, bo góc, bóng đổ nằm trong `src/app/globals.css` (`:root` cho light, `.dark` cho dark).
Dùng qua class Tailwind: `bg-background`, `bg-surface`, `bg-stage` (nền đặt ảnh sản phẩm), `text-heading`, `text-muted-foreground`, `bg-primary`, `bg-navy`,
thang chữ `text-display-xl`, `text-display`, `text-h2`, `text-h3`, `text-lede`, `text-caption` (Bricolage Grotesque cho tiêu đề, Be Vietnam Pro cho nội dung), `shadow-frame`, `shadow-lift`.

- Bố cục: `Container` rộng tối đa 1320px (lề 20/32/40px), lưới 12 cột; `Section` cách dọc 64/96px (`compact` 48/64px); `SectionHeader` tiêu đề trái, đoạn dẫn phải.
- Nút (`components/ui/button.tsx`): `primary` (một hành động chính mỗi khu vực), `dark`, `secondary`, `ghost`, `inverse*`, `link`; cao 36/44/52px, bo 8px.
- Phân cách bằng đường kẻ mảnh thay vì thẻ lồng nhau; bóng chỉ cho lớp nổi (menu, dialog, khung thiết bị). Ảnh website đặt trong `BrowserFrame` / `PhoneFrame` trên nền `stage` (`features/templates/frames.tsx`).
- Breakpoint mặc định của Tailwind: `sm` 640, `md` 768, `lg` 1024 (menu desktop bật từ `lg`), `xl` 1280.

- Light mode là mặc định; dark mode bật bằng nút trên header (lưu ở `localStorage: kd-theme`).
- Tôn trọng `prefers-reduced-motion`: animation hero hiển thị ngay trạng thái cuối.

## Nguyên tắc nội dung

- Không dùng số liệu, khách hàng hay dự án giả. `content/projects.ts` để trống; `/projects` chỉ hiển thị case study đã ra mắt từ bảng `Project`. Tầng Nắng Studio, Nếp Wear, Oak & Home và Lumora Studio được trưng bày trong `/templates` bằng ảnh chụp từ các ứng dụng Next.js độc lập, tách khỏi dữ liệu dự án khách hàng (dữ liệu nằm trong bảng `Template`, xem `docs/website-templates.md`). Xem `docs/tang-nang-studio-showcase.md`, `docs/nep-wear-showcase.md`, `docs/oak-home-showcase.md` và `docs/lumora-showcase.md` về nguồn ảnh và giới hạn của từng bản xem trước.
- Website mẫu (bảng `Template`, quản lý ở Admin › Website mẫu) là mẫu do KDigital tự thiết kế, không phải dự án khách hàng. Database là nguồn dữ liệu duy nhất; dữ liệu khởi tạo nằm trong `prisma/seed-data/templates.ts` và chỉ dùng khi seed.
- Giá để `null` khi chưa xác nhận → UI hiển thị "Báo giá theo phạm vi".
