/**
 * Nội dung khu vực Traffic User (/traffic).
 * Nguyên tắc: không tuyên bố traffic cải thiện SEO, không cam kết người truy cập là người thật
 * khi chưa có cơ chế xác minh. Giá để null cho tới khi được xác nhận (Phase 3: quản lý trong Admin).
 */

export const trafficGoals = [
  { id: "test-site", label: "Kiểm tra tải & trải nghiệm website" },
  { id: "campaign", label: "Hỗ trợ chiến dịch ra mắt" },
  { id: "analytics", label: "Kiểm tra cấu hình đo lường" },
  { id: "other", label: "Mục tiêu khác" },
] as const;

export const trafficVolumes = [
  { id: "lt10k", label: "Dưới 10.000 lượt/tháng" },
  { id: "10k-50k", label: "10.000 – 50.000 lượt/tháng" },
  { id: "50k-200k", label: "50.000 – 200.000 lượt/tháng" },
  { id: "gt200k", label: "Trên 200.000 lượt/tháng" },
] as const;

export const trafficNav = [
  { label: "Tổng quan", href: "/traffic" },
  { label: "Cách hoạt động", href: "/traffic/how-it-works" },
  { label: "Bảng giá", href: "/traffic/pricing" },
  { label: "Câu hỏi thường gặp", href: "/traffic/faq" },
] as const;

export const trafficUseCases = [
  {
    title: "Kiểm tra website trước ngày ra mắt",
    body: "Tạo lượng truy cập có kiểm soát để xem máy chủ, bộ nhớ đệm và các trang nặng phản ứng ra sao trước khi chạy quảng cáo thật.",
  },
  {
    title: "Kiểm tra cấu hình đo lường",
    body: "Xác nhận Google Analytics, Tag Manager, pixel quảng cáo ghi nhận đúng nguồn, trang đích và sự kiện trước khi chi ngân sách.",
  },
  {
    title: "Hỗ trợ giai đoạn đầu của chiến dịch",
    body: "Phân phối lượt truy cập theo khung giờ và trang đích bạn chọn trong thời gian chạy chiến dịch ra mắt sản phẩm hoặc sự kiện.",
  },
] as const;

export const trafficSteps = [
  {
    title: "Gửi thông tin chiến dịch",
    body: "Địa chỉ website, các trang đích, mục tiêu và khối lượng dự kiến mỗi tháng.",
  },
  {
    title: "Rà soát & xác nhận",
    body: "Chúng tôi kiểm tra website, nội dung và mục tiêu. Các website vi phạm pháp luật, cờ bạc, lừa đảo hoặc nội dung người lớn sẽ bị từ chối.",
  },
  {
    title: "Cấu hình phân phối",
    body: "Thống nhất trang đích, nguồn giới thiệu, khung giờ, khu vực, loại thiết bị và thời lượng xem trang cho từng chiến dịch.",
  },
  {
    title: "Chạy & theo dõi",
    body: "Chiến dịch chạy theo cấu hình đã duyệt. Bạn nhận báo cáo định kỳ và đối chiếu với công cụ phân tích của chính mình.",
  },
] as const;

export const trafficDistribution = [
  { title: "Trang đích", body: "Chọn một hoặc nhiều URL nhận lượt truy cập, kèm tỉ lệ phân bổ cho từng trang." },
  { title: "Khung giờ", body: "Phân bổ theo giờ trong ngày để mô phỏng nhịp truy cập tự nhiên của website bạn." },
  { title: "Khu vực & thiết bị", body: "Giới hạn theo tỉnh/thành và tỉ lệ máy tính – điện thoại." },
  { title: "Hành vi trên trang", body: "Thời lượng xem và số trang mỗi phiên được cấu hình theo mục tiêu kiểm tra." },
] as const;

export const measurementPoints = [
  {
    title: "Số liệu từ hệ thống phân phối",
    body: "Số phiên đã phân phối theo ngày, trang đích, khu vực và thiết bị — đúng với cấu hình chiến dịch.",
  },
  {
    title: "Đối chiếu với công cụ của bạn",
    body: "Bạn có thể so sánh với Google Analytics hoặc công cụ phân tích riêng. Chênh lệch là bình thường do trình chặn quảng cáo, bộ lọc bot và cách mỗi công cụ tính phiên.",
  },
  {
    title: "Minh bạch về bản chất lượt truy cập",
    body: "Lượt truy cập được phân phối theo cấu hình, không phải khách hàng tiềm năng. Chúng tôi không cam kết tỉ lệ chuyển đổi hay thứ hạng tìm kiếm.",
  },
] as const;

export interface TrafficPackage {
  id: string;
  name: string;
  volume: string;
  /** null = chưa công bố giá. */
  pricePerMonth: number | null;
  features: string[];
  highlighted: boolean;
}

export const trafficPackages: TrafficPackage[] = [
  {
    id: "traffic-starter",
    name: "Khởi đầu",
    volume: "Phù hợp kiểm tra cấu hình đo lường",
    pricePerMonth: null,
    features: ["1 website, tối đa 3 trang đích", "Phân bổ theo khung giờ", "Báo cáo hằng tuần"],
    highlighted: false,
  },
  {
    id: "traffic-growth",
    name: "Chiến dịch",
    volume: "Phù hợp hỗ trợ một chiến dịch ra mắt",
    pricePerMonth: null,
    features: ["1 website, tối đa 10 trang đích", "Khu vực & tỉ lệ thiết bị", "Báo cáo hằng ngày", "Điều chỉnh cấu hình trong tháng"],
    highlighted: true,
  },
  {
    id: "traffic-custom",
    name: "Theo yêu cầu",
    volume: "Nhiều website hoặc khối lượng lớn",
    pricePerMonth: null,
    features: ["Nhiều website / tên miền", "Cấu hình riêng theo từng chiến dịch", "Người phụ trách riêng"],
    highlighted: false,
  },
];

export const trafficFaqs = [
  {
    q: "Traffic User có giúp website lên top Google không?",
    a: "Không. Chúng tôi không cam kết cải thiện thứ hạng tìm kiếm. Thứ hạng phụ thuộc vào nội dung, chất lượng kỹ thuật và mức độ uy tín của website. Nếu mục tiêu của bạn là SEO, hãy trao đổi với chúng tôi về dịch vụ thiết kế và tối ưu website.",
  },
  {
    q: "Lượt truy cập có phải là khách hàng thật không?",
    a: "Không nên xem đây là khách hàng tiềm năng. Lượt truy cập được phân phối theo cấu hình chiến dịch để phục vụ kiểm tra và hỗ trợ chiến dịch. Chúng tôi không cam kết người truy cập sẽ mua hàng hay để lại thông tin.",
  },
  {
    q: "Tôi theo dõi kết quả bằng cách nào?",
    a: "Bạn nhận báo cáo từ hệ thống phân phối theo lịch đã thống nhất, đồng thời có thể đối chiếu với Google Analytics hoặc công cụ phân tích của mình.",
  },
  {
    q: "Website nào không được nhận dịch vụ?",
    a: "Website có nội dung vi phạm pháp luật Việt Nam, cờ bạc, lừa đảo, nội dung người lớn, phát tán mã độc hoặc vi phạm bản quyền. Chúng tôi có thể dừng chiến dịch nếu phát hiện vi phạm trong quá trình chạy.",
  },
  {
    q: "Có ảnh hưởng đến tài khoản quảng cáo của tôi không?",
    a: "Không nên dùng Traffic User để tác động vào số liệu quảng cáo trả phí (Google Ads, Meta Ads). Hãy tách riêng trang đích hoặc tham số theo dõi để số liệu chiến dịch quảng cáo của bạn không bị lẫn.",
  },
  {
    q: "Tôi có thể dừng chiến dịch giữa chừng không?",
    a: "Có. Bạn báo dừng, chúng tôi ngừng phân phối trong ngày làm việc. Chi tiết về phần phí còn lại được ghi trong thoả thuận dịch vụ.",
  },
] as const;
