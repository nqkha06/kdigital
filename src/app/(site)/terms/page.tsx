import type { Metadata } from "next";
import Link from "next/link";

import { Hl } from "@/components/ui/highlight";
import { LegalLayout } from "@/features/legal/legal-layout";

export const metadata: Metadata = {
  title: "Điều khoản sử dụng",
  description: "Điều khoản khi sử dụng website KDigital, công cụ miễn phí và biểu mẫu báo giá.",
  alternates: { canonical: "/terms" },
};

const toc = [
  { id: "chap-nhan", label: "Chấp nhận điều khoản" },
  { id: "noi-dung", label: "Nội dung trên website" },
  { id: "bao-gia", label: "Báo giá và ước tính" },
  { id: "hop-dong", label: "Hợp đồng dịch vụ" },
  { id: "traffic", label: "Dịch vụ Traffic User" },
  { id: "cong-cu", label: "Công cụ miễn phí" },
  { id: "hanh-vi", label: "Hành vi không được phép" },
  { id: "so-huu", label: "Sở hữu trí tuệ" },
  { id: "gioi-han", label: "Giới hạn trách nhiệm" },
  { id: "thay-doi", label: "Thay đổi điều khoản" },
  { id: "lien-he", label: "Liên hệ" },
];

export default function TermsPage() {
  return (
    <LegalLayout
      title={<>Điều khoản <Hl>sử dụng</Hl></>}
      label="Điều khoản sử dụng"
      path="/terms"
      lede="Các điều khoản khi bạn sử dụng website, công cụ miễn phí và gửi yêu cầu cho KDigital."
      toc={toc}
    >
      <h2 id="chap-nhan">Chấp nhận điều khoản</h2>
      <p>Khi truy cập và sử dụng website này, bạn đồng ý với các điều khoản dưới đây. Nếu không đồng ý, vui lòng ngừng sử dụng website.</p>

      <h2 id="noi-dung">Nội dung trên website</h2>
      <p>
        Thông tin về dịch vụ, mẫu giao diện, dự án và bài viết được cung cấp để bạn tham khảo. Chúng tôi cố gắng giữ thông tin chính xác và cập nhật, nhưng
        có thể thay đổi mà không báo trước.
      </p>

      <h2 id="bao-gia">Báo giá và ước tính</h2>
      <p>
        Kết quả từ <Link href="/quote">công cụ ước tính</Link> và giá trên trang <Link href="/pricing">Bảng giá</Link> là tham khảo, chưa phải báo giá chính
        thức. Giá và thời gian thực hiện chỉ được xác nhận sau khi hai bên trao đổi phạm vi công việc và thống nhất bằng văn bản.
      </p>

      <h2 id="hop-dong">Hợp đồng dịch vụ</h2>
      <p>
        Phạm vi, chi phí, tiến độ, nghiệm thu, bảo hành và quyền sở hữu sản phẩm của từng dự án được quy định trong hợp đồng hoặc thoả thuận riêng. Khi có
        khác biệt, hợp đồng riêng được ưu tiên áp dụng.
      </p>

      <h2 id="traffic">Dịch vụ Traffic User</h2>
      <p>
        <Link href="/traffic">Traffic User</Link> là dịch vụ phụ, được cung cấp theo thoả thuận riêng sau khi tư vấn. Chúng tôi không cam kết thứ hạng tìm
        kiếm, doanh thu hay chuyển đổi từ dịch vụ này. Bạn chịu trách nhiệm đảm bảo việc sử dụng phù hợp với điều khoản của các nền tảng liên quan
        (công cụ tìm kiếm, mạng quảng cáo, công cụ phân tích).
      </p>

      <h2 id="cong-cu">Công cụ miễn phí</h2>
      <p>
        Các <Link href="/tools">công cụ miễn phí</Link> được cung cấp nguyên trạng, không kèm bảo đảm. Bạn nên kiểm tra kết quả (ví dụ quét thử mã QR) trước
        khi in ấn hoặc sử dụng chính thức. Mã QR bạn tạo thuộc về bạn và không bị giới hạn sử dụng.
      </p>

      <h2 id="hanh-vi">Hành vi không được phép</h2>
      <ul>
        <li>Gửi thông tin giả mạo, spam hoặc nội dung vi phạm pháp luật qua biểu mẫu.</li>
        <li>Cố truy cập trái phép khu vực quản trị hoặc hệ thống máy chủ.</li>
        <li>Thu thập nội dung tự động với tần suất gây ảnh hưởng đến hoạt động của website.</li>
      </ul>

      <h2 id="so-huu">Sở hữu trí tuệ</h2>
      <p>
        Thiết kế, mã nguồn, văn bản và hình ảnh trên website thuộc về KDigital hoặc được sử dụng với sự cho phép của chủ sở hữu. Hình ảnh dự án khách hàng
        được hiển thị với sự đồng ý của khách hàng. Bạn không được sao chép để sử dụng cho mục đích thương mại khi chưa có sự đồng ý bằng văn bản.
      </p>

      <h2 id="gioi-han">Giới hạn trách nhiệm</h2>
      <p>
        Trong phạm vi pháp luật cho phép, KDigital không chịu trách nhiệm cho thiệt hại gián tiếp phát sinh từ việc sử dụng thông tin hoặc công cụ miễn phí
        trên website. Liên kết đến website bên ngoài được cung cấp để tiện tham khảo; chúng tôi không kiểm soát nội dung của các website đó.
      </p>

      <h2 id="thay-doi">Thay đổi điều khoản</h2>
      <p>
        Chúng tôi có thể cập nhật điều khoản này. Phiên bản mới có hiệu lực từ ngày cập nhật ghi ở đầu trang. Xem thêm{" "}
        <Link href="/privacy">Chính sách bảo mật</Link>.
      </p>
    </LegalLayout>
  );
}
