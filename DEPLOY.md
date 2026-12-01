# Triển khai KDigital lên Dokploy

Image được build từ `Dockerfile` (Next.js standalone, Node 24, chạy bằng user không phải root).
Lúc build **không cần database**. Khi container khởi động, entrypoint lần lượt:

1. `prisma migrate deploy`. Tắt bằng `SKIP_MIGRATIONS=1`.
2. Chạy seed nếu `RUN_SEED=1`: tạo admin đầu tiên và nội dung khởi tạo. Seed chỉ thêm khi bảng còn trống.
3. Chạy `node server.js` ở cổng 3000.
4. Gọi `/api/internal/revalidate` để xoá cache rỗng sinh lúc build, rồi tải trước các trang trong sitemap.

Healthcheck: `GET /api/health`. Trả 200 khi server và DB đều hoạt động, 503 khi mất kết nối DB.

## 1. Chuẩn bị

- Một server đã cài Dokploy, có domain trỏ về server (ví dụ `kdigital.vn`).
- Repository Git chứa mã nguồn (GitHub, GitLab hoặc Gitea), đã kết nối với Dokploy.
- Tuỳ chọn: bucket Cloudflare R2 và tài khoản SMTP.

## 2. Tạo database

Trong project Dokploy: **Create Service → Database → PostgreSQL** (bản 17).

- Đặt mật khẩu mạnh, rồi bấm Deploy.
- Ghi lại **Internal Connection URL**, dạng `postgresql://user:pass@<tên-service>:5432/<db>`, và thêm `?schema=public` vào cuối.
- Bật **Backups** (S3/R2) trong tab Backups của database.

## 3. Tạo ứng dụng

**Create Service → Application**:

- **Provider:** chọn repo và nhánh (ví dụ `main`).
- **Build Type:** `Dockerfile`, Docker File `Dockerfile`, Docker Context Path `.`.
- **Build Args** (được nhúng vào bản build):
  ```
  NEXT_PUBLIC_SITE_URL=https://kdigital.vn
  R2_PUBLIC_URL=https://media.kdigital.vn   # bỏ trống nếu chưa dùng R2
  ```
- **Environment:** khai báo các biến ở mục 4.
- **Domains:** thêm `kdigital.vn`, Container Port `3000`, bật HTTPS (Let's Encrypt). Nên thêm `www.kdigital.vn` và redirect về domain chính.
- **Advanced → Volumes:** thêm Volume Mount, đích `/app/storage/uploads`. Bước này chỉ cần khi chưa dùng R2, để ảnh không mất khi deploy lại.
- **Advanced → Health Check:** Dockerfile đã khai báo sẵn `HEALTHCHECK`. Nếu muốn deploy không gián đoạn, bật thêm Swarm health check với lệnh tương tự.

Bấm **Deploy**. Lần đầu nên đặt `RUN_SEED=1`. Sau khi đăng nhập admin thành công, xoá `RUN_SEED`, `ADMIN_PASSWORD` và deploy lại.

## 4. Biến môi trường

| Biến | Bắt buộc | Ghi chú |
|---|---|---|
| `DATABASE_URL` | ✔ | Internal URL ở bước 2, thêm `?schema=public` |
| `NEXT_PUBLIC_SITE_URL` | ✔ | Trùng với Build Arg |
| `REVALIDATE_SECRET` | ✔ | ≥ 16 ký tự, tạo bằng `openssl rand -hex 32`. Thiếu biến này thì trang công khai hiển thị dữ liệu rỗng tới khi cache hết hạn (khoảng 1 giờ) |
| `LEAD_IP_SALT` | ✔ | Chuỗi ngẫu nhiên, dùng để băm IP người gửi form. Không đổi sau khi đã chạy |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_NAME` | lần đầu | Dùng cùng `RUN_SEED=1`; mật khẩu ≥ 10 ký tự |
| `RUN_SEED` | lần đầu | `1` để chạy seed khi khởi động |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`, `ADMIN_NOTIFY_EMAIL` | nên có | Thiếu thì yêu cầu vẫn được lưu nhưng không có email thông báo |
| `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`, `R2_PUBLIC_URL` | nên có | Thiếu thì ảnh lưu trong volume `/app/storage/uploads` |
| `TOOLS_MAX_MB`, `TOOLS_CONCURRENCY`, `TOOLS_TIMEOUT_S` | không | Giới hạn công cụ PDF phía máy chủ: dung lượng mỗi file (mặc định 50), số tác vụ chạy cùng lúc (2), thời gian tối đa (120 giây) |
| `TOOLS_OCR_MAX_PAGES` | không | Số trang tối đa mỗi lần OCR (mặc định 50) |
| `SKIP_MIGRATIONS` | không | `1` để bỏ qua migrate khi khởi động |
| `ANTHROPIC_API_KEY` / `OPENAI_API_KEY` | cho AI Studio | Cần ít nhất một khoá để dùng AI Editorial Studio. Tạo ảnh cần `OPENAI_API_KEY`. Chi tiết: `docs/ai-editorial-studio.md` |
| `AI_TEXT_PROVIDER` | không | `anthropic` hoặc `openai`. Mặc định: nhà cung cấp có khoá (ưu tiên Anthropic) |
| `AI_MODEL_RESEARCH`, `AI_MODEL_OUTLINE`, `AI_MODEL_DRAFT`, `AI_MODEL_REVIEW`, `AI_MODEL_SEO`, `AI_MODEL_ASSIST`, `AI_MODEL_IMAGE_CONCEPT`, `AI_IMAGE_MODEL` | không | Model theo từng tác vụ, dạng `provider:model` (vd `openai:gpt-6.2-sol`) |
| `AI_MONTHLY_BUDGET_USD`, `AI_USER_MONTHLY_BUDGET_USD`, `AI_MONTHLY_IMAGE_LIMIT` | nên có | Ngân sách tháng toàn hệ thống (mặc định 50), mỗi người (20), số ảnh (60). `0` = chặn hẳn |
| `AI_USER_JOBS_PER_HOUR`, `AI_MAX_ACTIVE_JOBS_PER_USER`, `AI_WORKER_CONCURRENCY` | không | Giới hạn tác vụ AI: mỗi người/giờ (60), đang chạy cùng lúc mỗi người (3), worker chạy song song (2) |
| `AI_WEB_SEARCH`, `AI_WEB_SEARCH_MAX_USES`, `AI_IMAGE_QUALITY`, `AI_PRICING_OVERRIDES`, `AI_WORKER` | không | Xem `docs/ai-editorial-studio.md` |
| `STORAGE_LOCAL_DIR` | không | Thư mục lưu upload khi không dùng R2 (mặc định `storage/uploads`) |

`R2_PUBLIC_URL` phải được khai báo ở **cả** Build Args và Environment. Lúc build, nó được đưa vào `images.remotePatterns` và CSP `img-src`.

## 5. Cloudflare R2

1. Tạo bucket, ví dụ `kdigital-media`.
2. Gắn custom domain cho bucket (`media.kdigital.vn`) hoặc bật domain `r2.dev`. Giá trị này là `R2_PUBLIC_URL`.
3. Vào **R2 → Manage API Tokens**, tạo token quyền *Object Read & Write* giới hạn trong bucket. Lấy `Access Key ID` và `Secret Access Key`.
4. `R2_ACCOUNT_ID` là Account ID hiển thị ở trang R2.

## 6. Sau khi deploy

- Mở `https://kdigital.vn/api/health`, kết quả phải là `{"status":"ok"}`.
- Đăng nhập `/admin/login`, vào **Cài đặt** để điền thông tin liên hệ thật. Vào **SEO** để kiểm tra "Cho phép index".
- Đọc lại `/privacy` và `/terms` (nên nhờ người có chuyên môn pháp lý rà soát).
- Gửi sitemap `https://kdigital.vn/sitemap.xml` lên Google Search Console.
- Gửi thử form liên hệ để kiểm tra email thông báo.
- Kiểm tra log container. Các dòng `[entrypoint]` và `[warmup]` cho biết migrate, revalidate và warmup có thành công không.

## Chạy không cần Dokploy

```bash
cp .env.example .env.production    # điền giá trị thật, thêm POSTGRES_PASSWORD
docker compose -f docker-compose.prod.yml --env-file .env.production up -d --build
```

Compose tự tạo PostgreSQL. `DATABASE_URL` được ghép từ `POSTGRES_*`. App chạy ở cổng `APP_PORT` (mặc định 3000), nên đặt sau một reverse proxy có HTTPS.

## Lưu ý vận hành

- **Công cụ PDF:** image có thêm Ghostscript, qpdf, LibreOffice, Poppler, Tesseract (gói tiếng Việt + Anh), ImageMagick, img2pdf, libheif và font tiếng Việt, nên nặng hơn khoảng 0,8–1,1 GB. OCR dùng khoảng 1 nhân CPU mỗi tác vụ và có thời gian chờ riêng (tối đa 15 phút), không theo `TOOLS_TIMEOUT_S`. Mỗi tác vụ LibreOffice dùng khoảng 200–400 MB RAM, vì vậy nên cấp cho container ít nhất 2 GB RAM. File tải lên nằm trong thư mục tạm riêng và bị xoá ngay sau khi trả kết quả.
- **AI Editorial Studio:** tác vụ AI chạy nền trong chính process Next.js (bảng `AiJob`, khởi động từ `src/instrumentation.ts`). Deploy lại giữa chừng không mất việc: tác vụ đang chạy được đưa lại hàng đợi sau ~90 giây. Chi phí và hạn mức xem ở `/admin/ai-usage`. Trước khi bật cho người dùng, chạy một lượt thử với khoá thật (mục "Kiểm thử với API thật" trong `docs/ai-editorial-studio.md`).
- **Một instance:** giới hạn gửi form và giới hạn đăng nhập lưu trong bộ nhớ. Cache Next.js lưu trên đĩa của container. Nếu chạy nhiều replica, cần chuyển rate limit sang Redis và cấu hình cache handler dùng chung.
- **Deploy lại** xoá cache trong container. Entrypoint sẽ revalidate và làm nóng lại tự động.
- **Sao lưu:** bật backup cho PostgreSQL trong Dokploy. Nếu dùng volume uploads thay cho R2, cũng cần sao lưu volume đó.
- **Đổi domain:** sửa `NEXT_PUBLIC_SITE_URL` ở cả Build Args và Environment, rồi deploy lại (build lại).
