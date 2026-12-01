# Lumora Studio trong kho website mẫu

`/templates/lumora` là bài trưng bày website mẫu Lumora Studio trong kho KDigital và trên landing page. Đây không phải case study khách hàng ở `/projects`.

14 ảnh trong `public/templates/lumora/` được chụp ngày 25/11/2026 bằng Playwright từ ứng dụng Next.js độc lập tại `do-an-cnpm/frontend/`, chạy cục bộ trên cổng 3100. Ảnh gồm trang chủ, dịch vụ, chi tiết gói chụp, thư viện, chi tiết bộ ảnh và bài viết; có viewport desktop 1440×900, mobile 390×844 và ảnh toàn trang chủ. Ảnh toàn trang mobile dùng JPEG vì cao 18.859px, vượt giới hạn chiều cao của WebP.

Lumora là website mẫu, chưa có URL demo công khai. Ứng dụng có hệ thống gói chụp, portfolio, bài viết, xác thực và luồng đặt lịch riêng; local dùng thanh toán cọc sandbox. Biểu mẫu tư vấn trên landing page và biểu mẫu đặt lịch ở trang mẫu dịch vụ chỉ minh họa giao diện, chưa gửi hoặc lưu dữ liệu. Dữ liệu studio, ảnh, tên người và giá trong bản xem trước là dữ liệu mẫu.

Nguồn ảnh được ghi trong `do-an-cnpm/docs/demo-image-sources.md`: ảnh tạo bằng AI, ảnh tham khảo từ Unsplash và một số ảnh K-BLACK trong demo local. Ảnh K-BLACK chưa có quyền tái sử dụng công khai; thay hoặc xin phép trước khi triển khai website kinh doanh. Nếu chuyển mẫu vào bảng `Template` trong Admin, bỏ bản trưng bày tĩnh để tránh trùng slug.
