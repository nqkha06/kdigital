import type { Tone } from "@/lib/tones";

/**
 * Bài viết blog. Phase 3: chuyển sang bảng BlogPost/BlogCategory, nội dung soạn bằng Tiptap.
 * Nội dung hiện lưu dạng khối đơn giản để render an toàn (không dùng HTML thô).
 */

export type BlogBlock =
  | { type: "p"; text: string }
  | { type: "h2"; text: string }
  | { type: "ul"; items: string[] }
  | { type: "ol"; items: string[] };

export interface BlogCategory {
  slug: string;
  name: string;
  description: string;
  tone: Tone;
}

export interface BlogPost {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  publishedAt: string;
  updatedAt?: string;
  readingMinutes: number;
  author: string;
  body: BlogBlock[];
}

export const blogCategories: BlogCategory[] = [
  { slug: "kien-thuc-website", name: "Kiến thức website", description: "Hiểu đúng trước khi đầu tư làm website.", tone: "violet" },
  { slug: "van-hanh", name: "Vận hành & tối ưu", description: "Giữ website nhanh, an toàn và đo lường được.", tone: "teal" },
];

export const blogPosts: BlogPost[] = [
  {
    slug: "landing-page-hay-website-doanh-nghiep",
    title: "Landing page hay website doanh nghiệp: chọn cái nào trước?",
    excerpt:
      "Hai loại website giải quyết hai bài toán khác nhau. Chọn sai không làm mất tiền ngay, nhưng làm mất thời gian và khách hàng tiềm năng.",
    category: "kien-thuc-website",
    publishedAt: "2026-11-18",
    readingMinutes: 5,
    author: "KDigital",
    body: [
      { type: "p", text: "Câu hỏi này thường đến từ những doanh nghiệp sắp chạy quảng cáo lần đầu hoặc vừa thành lập. Câu trả lời phụ thuộc vào việc bạn cần khách hàng làm gì khi vào website." },
      { type: "h2", text: "Landing page: một trang, một hành động" },
      { type: "p", text: "Landing page được thiết kế để người xem làm đúng một việc: để lại số điện thoại, đăng ký sự kiện hoặc mua một sản phẩm. Mọi khối nội dung đều dẫn về nút hành động đó, không có menu dẫn sang trang khác." },
      { type: "ul", items: ["Phù hợp khi bạn chạy quảng cáo cho một sản phẩm hoặc một chương trình cụ thể.", "Dễ đo lường: biết chính xác bao nhiêu người xem, bao nhiêu người để lại thông tin.", "Làm nhanh, thường trong 1–2 tuần."] },
      { type: "h2", text: "Website doanh nghiệp: nơi khách hàng kiểm tra bạn" },
      { type: "p", text: "Website doanh nghiệp trả lời câu hỏi “công ty này có đáng tin không?”. Khách hàng xem giới thiệu, dịch vụ, dự án, tin tức và cách liên hệ. Đây cũng là nền tảng để xuất hiện trên Google khi ai đó tìm tên thương hiệu hoặc dịch vụ của bạn." },
      { type: "ul", items: ["Phù hợp khi bạn bán nhiều dịch vụ hoặc làm việc với khách hàng doanh nghiệp.", "Cần thời gian chuẩn bị nội dung cho nhiều trang.", "Là tài sản lâu dài, được cập nhật liên tục."] },
      { type: "h2", text: "Cách chọn" },
      { type: "ol", items: ["Nếu tháng tới bạn sẽ chạy quảng cáo cho một sản phẩm cụ thể: làm landing page trước.", "Nếu khách hàng thường tìm hiểu kỹ trước khi liên hệ, hoặc bạn tham gia đấu thầu, gửi hồ sơ năng lực: làm website doanh nghiệp trước.", "Nếu có cả hai nhu cầu: làm website doanh nghiệp, sau đó thêm các landing page riêng cho từng chiến dịch trên cùng tên miền."] },
      { type: "p", text: "Phương án thứ ba thường tiết kiệm nhất về lâu dài, vì các landing page dùng lại hệ thống giao diện và trang quản trị của website chính." },
    ],
  },
  {
    slug: "chi-phi-lam-website-gom-nhung-gi",
    title: "Chi phí làm website gồm những gì? Cách đọc một bảng báo giá",
    excerpt:
      "Hai báo giá có thể chênh nhau nhiều lần cho cùng một yêu cầu. Lý do thường nằm ở những hạng mục không được ghi rõ.",
    category: "kien-thuc-website",
    publishedAt: "2026-11-12",
    readingMinutes: 6,
    author: "KDigital",
    body: [
      { type: "p", text: "Khi so sánh báo giá làm website, đừng chỉ nhìn con số cuối cùng. Hãy kiểm tra từng hạng mục bên dưới đã được ghi rõ hay chưa." },
      { type: "h2", text: "Chi phí một lần" },
      { type: "ul", items: ["Thiết kế giao diện: dùng mẫu có sẵn hay thiết kế riêng, bao nhiêu trang được thiết kế, được chỉnh sửa mấy lần.", "Lập trình: các chức năng cụ thể (form, giỏ hàng, đặt lịch, đa ngôn ngữ, tích hợp hệ thống khác).", "Nhập nội dung: ai viết, ai nhập, bao nhiêu sản phẩm hoặc bài viết.", "Cài đặt và bàn giao: cấu hình tên miền, SSL, hướng dẫn sử dụng, bàn giao mã nguồn."] },
      { type: "h2", text: "Chi phí định kỳ" },
      { type: "ul", items: ["Tên miền: gia hạn hằng năm.", "Hosting hoặc máy chủ: phụ thuộc lưu lượng truy cập và dung lượng.", "Email doanh nghiệp, cổng thanh toán, dịch vụ gửi email tự động nếu có.", "Bảo trì: cập nhật bảo mật, sao lưu, sửa lỗi."] },
      { type: "h2", text: "Những câu nên hỏi trước khi ký" },
      { type: "ol", items: ["Tên miền và hosting đứng tên ai?", "Tôi có nhận được mã nguồn không?", "Sau khi bàn giao, chỉnh sửa nhỏ có tính phí không?", "Nếu muốn thêm chức năng sau này, có phải làm lại từ đầu không?"] },
      { type: "p", text: "Một báo giá tốt trả lời được cả bốn câu này mà bạn không cần hỏi. Tại KDigital, chúng tôi liệt kê từng hạng mục riêng để bạn có thể bỏ bớt hoặc bổ sung theo ngân sách." },
    ],
  },
  {
    slug: "checklist-truoc-khi-ra-mat-website",
    title: "Checklist 12 điểm trước khi ra mắt website",
    excerpt: "Những lỗi nhỏ trong ngày ra mắt — form không gửi được, thiếu HTTPS, chưa gắn đo lường — thường tốn nhiều chi phí nhất.",
    category: "van-hanh",
    publishedAt: "2026-11-05",
    readingMinutes: 4,
    author: "KDigital",
    body: [
      { type: "p", text: "Dù website do ai làm, hãy tự kiểm tra danh sách dưới đây trước khi công bố hoặc chạy quảng cáo." },
      { type: "h2", text: "Kỹ thuật" },
      { type: "ol", items: ["Website chạy bằng HTTPS, không có cảnh báo bảo mật trên trình duyệt.", "Phiên bản có www và không có www dẫn về cùng một địa chỉ.", "Trang 404 có hướng dẫn quay lại, không hiển thị lỗi kỹ thuật.", "Tốc độ tải trên điện thoại chấp nhận được khi dùng mạng 4G."] },
      { type: "h2", text: "Nội dung & SEO" },
      { type: "ol", items: ["Mỗi trang có tiêu đề và mô tả riêng, không trùng nhau.", "Ảnh có mô tả (alt) và đã được nén.", "Có sơ đồ trang (sitemap.xml) và đã gửi lên Google Search Console.", "Thông tin liên hệ, địa chỉ, số điện thoại thống nhất ở mọi nơi."] },
      { type: "h2", text: "Chuyển đổi & đo lường" },
      { type: "ol", items: ["Gửi thử từng form và kiểm tra email thông báo có đến không.", "Nút gọi điện và Zalo hoạt động trên điện thoại.", "Google Analytics ghi nhận lượt xem và sự kiện gửi form.", "Có trang cảm ơn hoặc thông báo rõ ràng sau khi khách gửi thông tin."] },
      { type: "p", text: "Nếu bạn cần một bên kiểm tra độc lập, đội ngũ KDigital có thể rà soát website hiện tại và gửi danh sách việc cần làm theo mức độ ưu tiên." },
    ],
  },
];

export function getPost(slug: string) {
  return blogPosts.find((p) => p.slug === slug) ?? null;
}

export function getCategory(slug: string) {
  return blogCategories.find((c) => c.slug === slug) ?? null;
}

export function sortedPosts() {
  return [...blogPosts].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}

/** Định dạng ngày cố định (không phụ thuộc múi giờ máy chủ): 2026-11-18 -> 18/11/2026. */
export function formatDate(iso: string) {
  const [y, m, d] = iso.split("-");
  return `${d}/${m}/${y}`;
}
