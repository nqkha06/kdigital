# Chiến lược giá KDigital — bản đề xuất 21/11/2026

## Định vị

Sản phẩm chính là **website theo mẫu có demo**: khách xem mẫu, chọn giao diện, yêu cầu tùy chỉnh và nhận báo giá. Thiết kế riêng và ứng dụng web luôn báo giá theo phạm vi. Không tạo nhiều gói Starter/Pro/Premium cho mỗi loại.

Hai mẫu trong catalog có giá triển khai tham khảo từ database: landing page 4,9 triệu và website dịch vụ 8,9 triệu. Mẫu studio kiến trúc và cửa hàng mỹ phẩm đã được gỡ khỏi catalog ngày 25/11/2026; các con số cũ trong [nghiên cứu giá](market-research/website-pricing-vn.md) chỉ còn là tư liệu nghiên cứu. Các mức giá còn hiển thị vẫn là **đề xuất**, chưa xác nhận bằng bảng giờ công nội bộ hoặc phê duyệt kinh doanh.

## Giả định chi phí để thẩm định

Giá triển khai cần trang trải: rà soát nội dung khách cung cấp, thay logo/màu/ảnh, điều chỉnh bố cục trong phạm vi mẫu, cấu hình chức năng đã thống nhất, kiểm tra thiết bị, triển khai và hướng dẫn bàn giao. Chưa có số giờ hoặc đơn giá nhân sự đáng tin cậy trong repository; không trình bày biên lợi nhuận giả. Trước khi duyệt giá, ghi nhận giờ công của vài dự án thực tế và tính chi phí trực tiếp + dự phòng hỗ trợ.

## Quy tắc hiển thị và tính giá

1. Tiền lưu bằng số nguyên VND; `null` nghĩa là báo giá riêng. Không hiển thị giá gạch ngang, giảm giá hay “đã gồm VAT” khi chưa được xác nhận.
2. Giá mẫu là **giá triển khai từ** trong phạm vi tùy chỉnh ghi tại chi tiết mẫu. Giá `PROPOSED` luôn gắn nhãn tham khảo; giá `APPROVED` có thể dùng làm mức công bố sau khi admin duyệt.
3. Chọn thêm trang nội dung theo bố cục hiện có: **600.000đ/trang, đề xuất**. Công việc vượt định nghĩa này phải báo riêng. Đa ngôn ngữ, đặt lịch, thanh toán và tích hợp phần mềm: **cần tư vấn**, không gán tiền cố định.
4. Công cụ ước tính chỉ cộng giá mẫu và hạng mục có giá cố định/giá từ trong database. Nếu chọn thay đổi nhiều hoặc hạng mục cần tư vấn, hiển thị “báo riêng” và mức tối thiểu tham khảo, không hiển thị tổng như giá chốt.
5. Server xác thực mẫu đã xuất bản và tính lại giá từ database khi lưu yêu cầu; không nhận giá tiền từ trình duyệt. Snapshot giúp sales xem căn cứ tại thời điểm gửi.
6. Thiết kế riêng, web application và bảo trì: liên hệ báo giá theo phạm vi. Không tự đặt mức “từ” khi chưa có cơ sở thực tế.
7. Admin có thể lưu giá khởi điểm cho từng dịch vụ khi đã có điều kiện áp dụng rõ ràng; các dịch vụ hiện tại giữ `null` và tiếp tục báo giá theo phạm vi. Giá dịch vụ không được tự suy ra từ giá mẫu.

## Các khoản phải ghi riêng trong báo giá

Hosting/máy chủ, tên miền, gia hạn, bảo trì, dịch vụ bên thứ ba, nhập liệu lớn, dịch thuật, mua mã nguồn/quyền sử dụng và VAT (nếu áp dụng). Không mặc định những khoản này đã gồm trong giá triển khai.

## Chính sách cần xác nhận

Chủ sở hữu cần xác nhận: phạm vi chức năng vận hành của mỗi mẫu, số trang/nội dung/hình ảnh được nhập, quyền mã nguồn, thời gian bảo hành/hỗ trợ, phí bảo trì và vận hành, trách nhiệm tên miền/hosting, VAT và điều kiện nghiệm thu. Bản demo hiện là minh họa giao diện; báo giá phải chốt chức năng thực tế trước khi ký.
