import type { ServiceSlug } from "./services";

/**
 * Nội dung trang chi tiết dịch vụ (/services/[slug]).
 * Cấu trúc thống nhất: giới thiệu, tính năng, đối tượng phù hợp, công nghệ, FAQ.
 * Phase 3: chuyển sang bảng Service (các trường JSON hoặc nội dung Tiptap).
 */
export interface ServiceDetail {
  /** Đánh dấu phần nhấn bằng *dấu sao*. */
  headline: string;
  intro: string;
  features: { title: string; body: string }[];
  audiences: { title: string; body: string }[];
  tech: string[];
  faqs: { q: string; a: string }[];
  seoTitle: string;
  seoDescription: string;
}

export const serviceDetails: Record<ServiceSlug, ServiceDetail> = {
  "website-design": {
    headline: "Website doanh nghiệp rõ ràng, dễ quản trị, *sẵn sàng cho tìm kiếm*",
    intro:
      "Website là nơi khách hàng kiểm tra bạn trước khi gọi điện. Chúng tôi sắp xếp lại thông tin về công ty, dịch vụ và năng lực thành một hệ thống trang dễ đọc, dễ cập nhật và đúng chuẩn kỹ thuật để công cụ tìm kiếm hiểu được.",
    features: [
      { title: "Giao diện thiết kế riêng", body: "Thiết kế theo màu sắc, kiểu chữ và hình ảnh thương hiệu, duyệt trên Figma trước khi lập trình." },
      { title: "Trang quản trị nội dung", body: "Tự cập nhật tin tức, dịch vụ, hình ảnh, thông tin liên hệ mà không cần biết code." },
      { title: "SEO kỹ thuật từ đầu", body: "Cấu trúc tiêu đề, metadata, sơ đồ trang, dữ liệu có cấu trúc và đường dẫn thân thiện." },
      { title: "Tốc độ trên di động", body: "Ảnh được tối ưu, trang được render sẵn, đạt chỉ số Core Web Vitals tốt trên mạng 4G." },
      { title: "Form liên hệ & đo lường", body: "Form gửi về email và lưu lại trong hệ thống, gắn sẵn Google Analytics để theo dõi nguồn khách." },
      { title: "Đa ngôn ngữ khi cần", body: "Kiến trúc hỗ trợ thêm tiếng Anh hoặc ngôn ngữ khác mà không phải làm lại website." },
    ],
    audiences: [
      { title: "Doanh nghiệp vừa và nhỏ", body: "Cần website giới thiệu chuyên nghiệp thay cho trang Facebook hoặc website cũ đã lỗi thời." },
      { title: "Công ty dịch vụ B2B", body: "Cần trình bày năng lực, quy trình và hồ sơ dự án để đối tác đánh giá." },
      { title: "Thương hiệu mới thành lập", body: "Cần hiện diện trực tuyến bài bản ngay từ đầu, dễ mở rộng khi phát triển." },
    ],
    tech: ["Next.js", "TypeScript", "Tailwind CSS", "PostgreSQL", "WordPress (tuỳ chọn)"],
    faqs: [
      { q: "Website doanh nghiệp thường có bao nhiêu trang?", a: "Phổ biến từ 5 đến 15 trang: trang chủ, giới thiệu, dịch vụ, dự án, tin tức, liên hệ và các trang chi tiết. Chúng tôi đề xuất số trang dựa trên nội dung thực tế bạn có." },
      { q: "Tôi chưa có nội dung, có làm được không?", a: "Được. Chúng tôi cung cấp khung nội dung cho từng trang để bạn bổ sung, hoặc đăng ký thêm hạng mục biên tập nội dung." },
      { q: "Có dùng WordPress không?", a: "Mặc định chúng tôi xây dựng bằng Next.js để website nhanh và an toàn hơn. Nếu đội ngũ của bạn đã quen WordPress, chúng tôi vẫn có thể triển khai trên WordPress." },
    ],
    seoTitle: "Thiết kế website doanh nghiệp",
    seoDescription: "Thiết kế website doanh nghiệp giao diện riêng, trang quản trị nội dung, chuẩn SEO kỹ thuật và tối ưu tốc độ trên di động.",
  },
  "landing-page": {
    headline: "Landing page tập trung vào *một mục tiêu duy nhất*",
    intro:
      "Mỗi landing page chỉ phục vụ một hành động: để lại số điện thoại, đăng ký sự kiện hay mua một sản phẩm. Bố cục, nội dung và tốc độ tải đều được thiết kế quanh hành động đó, kèm công cụ đo lường để bạn biết quảng cáo nào đang hiệu quả.",
    features: [
      { title: "Bố cục theo phễu", body: "Vấn đề – giải pháp – bằng chứng – kêu gọi hành động, sắp xếp theo hành trình của người xem quảng cáo." },
      { title: "Form thu lead", body: "Form ngắn, kiểm tra dữ liệu, chống spam, gửi về email và lưu lại để không mất khách." },
      { title: "Tải nhanh", body: "Trang nhẹ, ảnh tối ưu, hiển thị nội dung chính trong khoảng 1–2 giây trên di động." },
      { title: "Đo lường đầy đủ", body: "Gắn Google Analytics, Meta Pixel, TikTok Pixel và sự kiện chuyển đổi cho từng nút bấm." },
      { title: "Biến thể A/B", body: "Chuẩn bị sẵn 2 phiên bản tiêu đề hoặc bố cục để thử nghiệm khi chạy quảng cáo." },
    ],
    audiences: [
      { title: "Chạy quảng cáo trả phí", body: "Cần trang đích riêng cho từng chiến dịch Google Ads, Meta Ads, TikTok Ads." },
      { title: "Ra mắt sản phẩm, sự kiện", body: "Cần trang giới thiệu nhanh, có hạn chót và form đăng ký." },
      { title: "Khoá học, dịch vụ cá nhân", body: "Cần một trang bán hàng gọn, thanh toán hoặc đặt lịch trực tiếp." },
    ],
    tech: ["Next.js", "Tailwind CSS", "Google Tag Manager", "Meta Pixel"],
    faqs: [
      { q: "Landing page khác website thế nào?", a: "Website giới thiệu toàn bộ doanh nghiệp, có nhiều trang. Landing page chỉ có một trang và một mục tiêu, thường dùng kèm quảng cáo." },
      { q: "Mất bao lâu để hoàn thành?", a: "Thường từ 1 đến 2 tuần, tuỳ việc bạn đã có nội dung và hình ảnh hay chưa." },
      { q: "Tôi có tự sửa nội dung được không?", a: "Có. Các khối chữ, hình ảnh, giá và hạn chót có thể chỉnh trong trang quản trị." },
    ],
    seoTitle: "Thiết kế landing page",
    seoDescription: "Thiết kế landing page cho quảng cáo và ra mắt sản phẩm: bố cục chuyển đổi, form thu lead, tải nhanh, gắn sẵn công cụ đo lường.",
  },
  ecommerce: {
    headline: "Website bán hàng quản lý được *sản phẩm, đơn hàng và tồn kho*",
    intro:
      "Một cửa hàng trực tuyến cần nhiều hơn danh sách sản phẩm. Chúng tôi xây dựng luồng mua hàng từ tìm kiếm, giỏ hàng, thanh toán đến xử lý đơn, kết nối với các đơn vị thanh toán và vận chuyển mà bạn đang dùng.",
    features: [
      { title: "Danh mục & biến thể", body: "Sản phẩm nhiều màu, size, giá theo biến thể; lọc theo danh mục, giá, thuộc tính." },
      { title: "Giỏ hàng & thanh toán", body: "Thanh toán chuyển khoản, ví điện tử, thẻ nội địa qua cổng thanh toán bạn chọn; hỗ trợ COD." },
      { title: "Quản lý đơn hàng", body: "Trạng thái đơn, ghi chú nội bộ, in phiếu giao hàng, gửi email xác nhận cho khách." },
      { title: "Tồn kho", body: "Trừ tồn khi có đơn, cảnh báo sắp hết hàng, nhập xuất từ file Excel." },
      { title: "Khuyến mãi", body: "Mã giảm giá, giảm theo danh mục, miễn phí vận chuyển theo giá trị đơn." },
      { title: "Báo cáo bán hàng", body: "Doanh thu theo ngày, sản phẩm bán chạy, nguồn khách hàng." },
    ],
    audiences: [
      { title: "Cửa hàng đang bán trên sàn", body: "Muốn có kênh bán riêng, không phụ thuộc phí và chính sách của sàn thương mại điện tử." },
      { title: "Thương hiệu có hệ thống cửa hàng", body: "Cần đồng bộ sản phẩm, tồn kho giữa website và cửa hàng." },
      { title: "Nhà sản xuất bán sỉ", body: "Cần bảng giá theo nhóm khách hàng và đặt hàng số lượng lớn." },
    ],
    tech: ["Next.js", "PostgreSQL", "Prisma", "Cổng thanh toán nội địa", "API vận chuyển"],
    faqs: [
      { q: "Có kết nối được với đơn vị vận chuyển không?", a: "Có thể kết nối API với các đơn vị vận chuyển phổ biến tại Việt Nam để tạo vận đơn và tra cứu trạng thái. Phạm vi tích hợp được xác định trong báo giá." },
      { q: "Tôi có nhiều sản phẩm, nhập liệu thế nào?", a: "Chúng tôi hỗ trợ nhập sản phẩm hàng loạt từ file Excel theo mẫu, kèm ảnh." },
      { q: "Có ứng dụng di động không?", a: "Website được thiết kế ưu tiên di động. Ứng dụng di động riêng là một dự án khác, có thể tính đến khi cửa hàng ổn định." },
    ],
    seoTitle: "Thiết kế website bán hàng",
    seoDescription: "Thiết kế website bán hàng: quản lý sản phẩm, đơn hàng, tồn kho, thanh toán trực tuyến và kết nối đơn vị vận chuyển.",
  },
  "web-development": {
    headline: "Ứng dụng web xây dựng theo *đúng quy trình* của doanh nghiệp bạn",
    intro:
      "Khi bảng tính và phần mềm đóng gói không còn đáp ứng được, một ứng dụng web riêng giúp đội ngũ làm việc trên cùng một dữ liệu. Chúng tôi bắt đầu từ việc hiểu quy trình, sau đó mới thiết kế màn hình và viết code.",
    features: [
      { title: "Phân tích nghiệp vụ", body: "Làm việc với người dùng thực tế, vẽ lại quy trình và viết đặc tả chức năng trước khi lập trình." },
      { title: "Phân quyền nhiều vai trò", body: "Quản trị, quản lý, nhân viên, khách hàng — mỗi vai trò chỉ thấy và làm được đúng phần việc của mình." },
      { title: "Tích hợp hệ thống sẵn có", body: "Kết nối API với CRM, kế toán, ERP, Google Workspace hoặc hệ thống nội bộ." },
      { title: "Báo cáo & xuất dữ liệu", body: "Bảng điều khiển theo chỉ số bạn quan tâm, xuất Excel/CSV." },
      { title: "Lịch sử thao tác", body: "Ghi lại ai đã thay đổi gì, khi nào — cần thiết cho dữ liệu quan trọng." },
      { title: "Triển khai & vận hành", body: "Đóng gói bằng Docker, triển khai lên máy chủ của bạn hoặc cloud, có sao lưu tự động." },
    ],
    audiences: [
      { title: "Quy trình đang chạy bằng Excel", body: "Nhiều người cùng sửa một file, khó kiểm soát phiên bản và quyền truy cập." },
      { title: "Cổng thông tin khách hàng", body: "Khách tự tra cứu đơn hàng, hợp đồng, hồ sơ thay vì gọi điện hỏi." },
      { title: "Startup cần sản phẩm đầu tiên", body: "Cần MVP chạy được để thử nghiệm với người dùng thật." },
    ],
    tech: ["Next.js", "TypeScript", "PostgreSQL", "Prisma", "Docker", "REST API"],
    faqs: [
      { q: "Làm sao biết chi phí khi yêu cầu chưa rõ?", a: "Chúng tôi đề xuất một giai đoạn phân tích ngắn có phí cố định. Kết quả là tài liệu đặc tả và báo giá chi tiết — bạn có thể dùng tài liệu này kể cả khi không tiếp tục với KDigital." },
      { q: "Mã nguồn thuộc về ai?", a: "Bạn sở hữu toàn bộ mã nguồn và dữ liệu sau khi thanh toán đủ theo hợp đồng." },
      { q: "Có làm theo từng giai đoạn được không?", a: "Có. Chúng tôi chia dự án thành các bản phát hành nhỏ, mỗi bản có thể đưa vào sử dụng thật." },
    ],
    seoTitle: "Phát triển ứng dụng web & phần mềm theo yêu cầu",
    seoDescription: "Phát triển ứng dụng web, hệ thống quản trị, cổng thông tin khách hàng theo yêu cầu: phân tích nghiệp vụ, phân quyền, tích hợp API.",
  },
  maintenance: {
    headline: "Bảo trì website để luôn *an toàn, nhanh và ổn định*",
    intro:
      "Website cần được chăm sóc sau khi ra mắt: cập nhật bảo mật, sao lưu, sửa lỗi phát sinh và điều chỉnh nhỏ theo nhu cầu kinh doanh. Chúng tôi nhận bảo trì cả website do KDigital làm lẫn website do đơn vị khác xây dựng.",
    features: [
      { title: "Kiểm tra định kỳ", body: "Theo dõi thời gian hoạt động, chứng chỉ SSL, tên miền và dung lượng máy chủ." },
      { title: "Sao lưu tự động", body: "Sao lưu mã nguồn và dữ liệu theo lịch, lưu trữ tách biệt với máy chủ chính." },
      { title: "Cập nhật bảo mật", body: "Cập nhật thư viện, nền tảng và plugin; vá lỗ hổng khi có cảnh báo." },
      { title: "Tối ưu tốc độ", body: "Đo Core Web Vitals, tối ưu ảnh, bộ nhớ đệm và truy vấn chậm." },
      { title: "Chỉnh sửa nhỏ hằng tháng", body: "Cập nhật nội dung, thêm trang, đổi banner trong số giờ của gói bảo trì." },
    ],
    audiences: [
      { title: "Website không còn người phụ trách", body: "Đơn vị cũ ngừng hỗ trợ, cần người tiếp nhận và kiểm tra lại toàn bộ." },
      { title: "Website chạy chậm hoặc từng bị tấn công", body: "Cần rà soát, khắc phục và thiết lập lại quy trình an toàn." },
      { title: "Doanh nghiệp không có đội IT", body: "Cần một đầu mối kỹ thuật để gọi khi có sự cố." },
    ],
    tech: ["Next.js", "WordPress", "Laravel", "Docker", "Cloudflare"],
    faqs: [
      { q: "Website do đơn vị khác làm có nhận không?", a: "Có. Trước khi nhận, chúng tôi kiểm tra mã nguồn, hosting và quyền truy cập để đánh giá rủi ro và báo phí phù hợp." },
      { q: "Khi website bị lỗi thì xử lý trong bao lâu?", a: "Thời gian phản hồi và khắc phục được ghi rõ trong gói bảo trì, phân theo mức độ nghiêm trọng của sự cố." },
      { q: "Tôi cần cung cấp những gì?", a: "Quyền truy cập hosting/máy chủ, tên miền, trang quản trị và mã nguồn (nếu có)." },
    ],
    seoTitle: "Bảo trì & nâng cấp website",
    seoDescription: "Dịch vụ bảo trì website: sao lưu tự động, cập nhật bảo mật, tối ưu tốc độ và chỉnh sửa nhỏ hằng tháng.",
  },
};
