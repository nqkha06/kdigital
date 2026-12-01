# Nếp Wear trong kho website mẫu

`/templates/nep-wear` là bài trưng bày bản demo storefront Nếp Wear. Thẻ mẫu xuất hiện trên landing page và trong `/templates` ngay cả khi database chưa có bản ghi. Đây không phải case study của khách hàng ở `/projects`.

Bảy ảnh WebP trong `public/templates/nep-wear/` được chụp bằng Playwright từ ứng dụng Next.js độc lập ở `du-an-maaa/clients/nep-wear/` tại 1440×900 và 390×844. Chúng thể hiện trang chủ, dãy sản phẩm, danh mục, chi tiết và giỏ hàng demo.

Ứng dụng Nếp Wear dùng một số ảnh từ Coolmate để tái hiện bố cục tham khảo. Danh sách URL nguồn nằm ở `asset-provenance.json` trong dự án Nếp Wear. Nếp Wear là thương hiệu mẫu, không liên quan đến Coolmate và không nhận đơn hàng thật. Trước khi dùng cho khách hàng, thay ảnh hoặc xác nhận quyền sử dụng, sau đó tích hợp dữ liệu sản phẩm, tồn kho, thanh toán, vận chuyển và chính sách bán hàng.

Khi mẫu có bản demo công khai và được phép thương mại hóa, cập nhật URL, trạng thái và ảnh chụp. Nếu chuyển mẫu sang bảng `Template` trong Admin, bỏ bản trưng bày tĩnh để tránh trùng slug.
