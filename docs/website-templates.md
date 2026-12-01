# Kho website mẫu

Database (bảng `Template`, `TemplateImage`, `TemplateCategory`) là nguồn dữ liệu duy nhất cho mọi nơi hiển thị mẫu:
trang chủ (mẫu nổi bật, danh mục, bảng giá), `/templates`, `/templates/[slug]`, `/templates/[slug]/demo`, `/pricing`, `/quote`, sitemap.
Không có dữ liệu mẫu cứng hay dữ liệu giả làm phương án dự phòng; khi chưa có mẫu nào được xuất bản, các trang hiển thị trạng thái trống.

## Quản trị (Admin › Website mẫu)

- Tạo mới → lưu dạng **bản nháp**; nút **Xuất bản** / **Chuyển về bản nháp** / **Lưu thay đổi**.
- **Xem trước** (`/admin/templates/[id]/preview`): giao diện công khai, đọc trực tiếp DB, xem được cả bản nháp.
- **Nhân bản**: tạo bản nháp mới (slug `…-ban-sao`, bỏ mã mẫu và cờ nổi bật), sao chép toàn bộ ảnh.
- **Xoá**: xoá mẫu và ảnh gắn kèm; yêu cầu báo giá đã gửi vẫn giữ (khoá ngoại SET NULL).
- Trường quản lý: danh mục, ngành nghề, tên, slug, mã, nhãn trạng thái, tóm tắt, mô tả, tính năng, các trang, phạm vi tùy chỉnh,
  giá + trạng thái giá, ghi chú chi phí, link demo, ghi chú bản xem trước, nguồn ảnh, SEO, thứ tự, nổi bật.
- Ảnh: mỗi ảnh có **loại** (Ảnh đại diện / Trang–khối / Toàn trang), **thiết bị** (Desktop / Mobile), nhãn và alt.
  Ảnh đại diện desktop dùng cho thẻ mẫu và ảnh chia sẻ; ảnh Trang–khối tạo gallery trong trình xem; ảnh Toàn trang dùng ở “Xem toàn trang” và trình xem demo khi không có link demo.
  Kích thước ảnh nội bộ (`/templates/...`, `/media/...`) được đọc tự động khi lưu.

## Cache

Truy vấn công khai (`src/server/content/templates.ts`) dùng `"use cache"` + tag `templates` / `template:<slug>`.
Mọi thao tác ghi trong Admin gọi `updateTag`, nên thay đổi hiển thị ngay ở request tiếp theo, không cần build lại.

## Tìm kiếm, lọc, phân trang

`/templates?q=&category=&industry=&page=` xử lý phía máy chủ (12 mẫu/trang). Tìm kiếm không dấu trên cột `searchText`
(cập nhật khi lưu; migration và seed tính lại cho dữ liệu cũ).

## Trình xem demo

`/templates/[slug]/demo`: có link demo → nhúng iframe với khổ Desktop / Tablet / Mobile (website demo bên ngoài có thể chặn nhúng,
khi đó có liên kết mở tab mới). Không có link demo → cuộn ảnh chụp toàn trang.

## Dữ liệu khởi tạo

`prisma/seed-data/templates.ts` (chỉ dùng cho seed) chứa 4 mẫu hiện có và ảnh trong `public/templates/<slug>/`.
`npm run db:seed` gọi `prisma/seed-templates.ts`: tạo mẫu còn thiếu theo slug, chỉ điền trường đang trống ở mẫu đã có,
thêm ảnh khi mẫu chưa có ảnh nào, không ghi đè chỉnh sửa trong Admin, không tự xuất bản lại mẫu đã ẩn.

Mẫu đã ngừng trưng bày (`kien-truc-noi-that`, `my-pham-thuan-chay`, `phong-kham-nha-khoa`, `ra-mat-ung-dung`) bị seed xoá nếu bản ghi
được tạo trước 2026-12-02 (giờ VN); bản demo dựng bằng mã của chúng (`/demo/*`) đã được gỡ khỏi dự án.
