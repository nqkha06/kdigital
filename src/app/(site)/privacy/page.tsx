import type { Metadata } from "next";
import Link from "next/link";

import { Hl } from "@/components/ui/highlight";
import { LegalLayout } from "@/features/legal/legal-layout";

export const metadata: Metadata = {
  title: "Chính sách bảo mật",
  description: "KDigital thu thập dữ liệu gì khi bạn gửi biểu mẫu, dùng để làm gì, lưu bao lâu và cách yêu cầu xoá.",
  alternates: { canonical: "/privacy" },
};

const toc = [
  { id: "pham-vi", label: "Phạm vi" },
  { id: "du-lieu", label: "Dữ liệu chúng tôi thu thập" },
  { id: "muc-dich", label: "Mục đích sử dụng" },
  { id: "cookie", label: "Cookie và lưu trữ trình duyệt" },
  { id: "chia-se", label: "Chia sẻ với bên thứ ba" },
  { id: "luu-tru", label: "Thời gian lưu trữ" },
  { id: "quyen", label: "Quyền của bạn" },
  { id: "bao-mat", label: "Bảo mật" },
  { id: "thay-doi", label: "Thay đổi chính sách" },
  { id: "lien-he", label: "Liên hệ" },
];

export default function PrivacyPage() {
  return (
    <LegalLayout
      title={<>Chính sách <Hl>bảo mật</Hl></>}
      label="Chính sách bảo mật"
      path="/privacy"
      lede="Chúng tôi chỉ thu thập những gì cần để trả lời yêu cầu của bạn. Trang này liệt kê cụ thể từng loại dữ liệu và cách chúng được dùng."
      toc={toc}
    >
      <h2 id="pham-vi">Phạm vi</h2>
      <p>
        Chính sách này áp dụng cho website kdigital.vn và các biểu mẫu trên đó. Các website chúng tôi xây dựng cho khách hàng có chính sách riêng do chủ
        website đó công bố.
      </p>

      <h2 id="du-lieu">Dữ liệu chúng tôi thu thập</h2>
      <p>Bạn có thể xem toàn bộ website mà không cần cung cấp thông tin cá nhân. Chúng tôi chỉ nhận dữ liệu khi bạn chủ động gửi biểu mẫu:</p>
      <ul>
        <li>
          <strong>Biểu mẫu liên hệ và yêu cầu báo giá:</strong> họ tên, email, số điện thoại (nếu nhập), tên công ty (nếu nhập), loại website, tính năng,
          thời gian và ngân sách dự kiến bạn chọn, nội dung tin nhắn, và kết quả ước tính hiển thị lúc gửi.
        </li>
        <li>
          <strong>Biểu mẫu tư vấn Traffic User:</strong> họ tên, email, số điện thoại (nếu nhập), địa chỉ website, mục tiêu, khối lượng dự kiến và nội dung
          tin nhắn.
        </li>
        <li>
          <strong>Thông tin kỹ thuật đi kèm mỗi lần gửi:</strong> trang bạn gửi biểu mẫu, chuỗi user agent của trình duyệt, và một mã băm một chiều của địa
          chỉ IP. Chúng tôi không lưu địa chỉ IP gốc; mã băm chỉ dùng để giới hạn số lần gửi và chống spam.
        </li>
      </ul>
      <p>
        Các <Link href="/tools">công cụ miễn phí</Link> (tạo mã QR, xem trước kết quả Google) chạy hoàn toàn trên trình duyệt của bạn. Nội dung bạn nhập vào
        không được gửi lên máy chủ.
      </p>

      <h2 id="muc-dich">Mục đích sử dụng</h2>
      <ul>
        <li>Liên hệ lại để tư vấn, làm rõ yêu cầu và gửi báo giá.</li>
        <li>Theo dõi trạng thái trao đổi trong hệ thống quản lý nội bộ.</li>
        <li>Chống spam và lạm dụng biểu mẫu.</li>
      </ul>
      <p>Chúng tôi không dùng dữ liệu của bạn để gửi email quảng cáo hàng loạt và không bán dữ liệu cho bất kỳ ai.</p>

      <h2 id="cookie">Cookie và lưu trữ trình duyệt</h2>
      <ul>
        <li>
          Website <strong>không dùng</strong> cookie quảng cáo, cookie theo dõi hay công cụ phân tích của bên thứ ba.
        </li>
        <li>
          Lựa chọn giao diện sáng/tối được lưu trong bộ nhớ trình duyệt (localStorage) trên máy bạn và không gửi về máy chủ.
        </li>
        <li>Khu vực quản trị dùng một cookie phiên đăng nhập, chỉ áp dụng cho nhân sự của KDigital.</li>
      </ul>

      <h2 id="chia-se">Chia sẻ với bên thứ ba</h2>
      <p>Dữ liệu chỉ đi qua các nhà cung cấp hạ tầng cần thiết để vận hành website:</p>
      <ul>
        <li>Máy chủ và cơ sở dữ liệu nơi website được triển khai.</li>
        <li>Nhà cung cấp dịch vụ email dùng để gửi thông báo khi có yêu cầu mới.</li>
        <li>Dịch vụ lưu trữ tệp (hình ảnh của website). Dữ liệu biểu mẫu không được lưu ở đây.</li>
      </ul>
      <p>Chúng tôi chỉ cung cấp dữ liệu cho cơ quan nhà nước khi có yêu cầu hợp lệ theo quy định pháp luật.</p>

      <h2 id="luu-tru">Thời gian lưu trữ</h2>
      <p>
        Dữ liệu yêu cầu được giữ trong thời gian trao đổi và thực hiện dự án, sau đó được giữ lại để tra cứu lịch sử làm việc cho đến khi bạn yêu cầu xoá.
        Khi một yêu cầu bị xoá khỏi hệ thống quản trị, các ghi chú nội bộ liên quan cũng bị xoá theo.
      </p>

      <h2 id="quyen">Quyền của bạn</h2>
      <p>
        Bạn có quyền yêu cầu xem, sửa hoặc xoá dữ liệu bạn đã gửi, và rút lại sự đồng ý cho việc xử lý dữ liệu. Gửi yêu cầu qua thông tin liên hệ bên dưới;
        chúng tôi sẽ xác minh rằng bạn là người đã gửi dữ liệu trước khi thực hiện.
      </p>

      <h2 id="bao-mat">Bảo mật</h2>
      <p>
        Website dùng kết nối mã hoá HTTPS. Khu vực quản trị yêu cầu đăng nhập, phân quyền theo vai trò, và ghi nhật ký các thao tác quan trọng. Không có hệ
        thống nào an toàn tuyệt đối; nếu phát hiện sự cố ảnh hưởng đến dữ liệu của bạn, chúng tôi sẽ thông báo cho bạn.
      </p>

      <h2 id="thay-doi">Thay đổi chính sách</h2>
      <p>Khi chính sách thay đổi, chúng tôi cập nhật trang này và ngày cập nhật ở đầu trang.</p>
    </LegalLayout>
  );
}
