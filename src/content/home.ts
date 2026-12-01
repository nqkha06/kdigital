/**
 * Nội dung tĩnh của trang chủ. Phase 3: phần FAQ và gói giá chuyển sang database.
 */

export const processSteps = [
  {
    title: "Tiếp nhận yêu cầu",
    body: "Tìm hiểu lĩnh vực kinh doanh, mục tiêu và các chức năng bạn cần sử dụng.",
  },
  {
    title: "Tư vấn và báo giá",
    body: "Đề xuất phương án, phạm vi công việc, tiến độ và chi phí dự kiến.",
  },
  {
    title: "Thiết kế và phát triển",
    body: "Xây dựng giao diện và các chức năng theo phạm vi đã thống nhất.",
  },
  {
    title: "Kiểm tra và hoàn thiện",
    body: "Kiểm tra website, tiếp nhận phản hồi và điều chỉnh trước khi bàn giao.",
  },
  {
    title: "Bàn giao và hỗ trợ",
    body: "Hướng dẫn sử dụng và hỗ trợ theo nội dung đã ghi trong thỏa thuận dịch vụ.",
  },
] as const;

/** Nội dung riêng của homepage; các trang dịch vụ tiếp tục dùng processSteps ở trên. */
export const homepageProcessSteps = [
  { title: "Lắng nghe nhu cầu", body: "Tìm hiểu thương hiệu, khách hàng và mục tiêu của website." },
  { title: "Đề xuất phương án", body: "Thống nhất hướng thiết kế, phạm vi, tiến độ và chi phí dự kiến." },
  { title: "Thiết kế website", body: "Xây dựng giao diện và chức năng theo phương án đã thống nhất." },
  { title: "Kiểm tra và hoàn thiện", body: "Xem lại website, tiếp nhận phản hồi và điều chỉnh trước khi bàn giao." },
  { title: "Bàn giao và hỗ trợ", body: "Hướng dẫn sử dụng và hỗ trợ theo phạm vi đã thỏa thuận." },
] as const;

export const homepageFaqs = [
  {
    q: "Làm website mất bao lâu?",
    a: "Thời gian phụ thuộc vào số trang, chức năng và nội dung cần chuẩn bị. Tiến độ dự kiến sẽ được nêu trong báo giá sau khi trao đổi nhu cầu.",
  },
  {
    q: "Báo giá bao gồm những gì?",
    a: "Báo giá ghi rõ các hạng mục trong phạm vi đã thống nhất. Tên miền, lưu trữ website, dịch vụ bên thứ ba và bảo trì được ghi riêng nếu phát sinh.",
  },
  {
    q: "Tôi có thể tự cập nhật nội dung không?",
    a: "Nếu website có trang quản trị, bạn có thể cập nhật các nội dung thuộc phạm vi đã thống nhất, như bài viết, hình ảnh hoặc sản phẩm. KDigital sẽ hướng dẫn sử dụng khi bàn giao.",
  },
  {
    q: "Tôi đã có tên miền và nơi lưu trữ, có dùng lại được không?",
    a: "KDigital sẽ kiểm tra khả năng sử dụng hạ tầng hiện có. Nếu cần thay đổi, phương án và chi phí sẽ được trao đổi trước khi triển khai.",
  },
  {
    q: "Website có dùng được trên điện thoại không?",
    a: "Giao diện được thiết kế cho máy tính, máy tính bảng và điện thoại. Khả năng hiển thị được kiểm tra trước khi bàn giao.",
  },
  {
    q: "Sau bàn giao có hỗ trợ không?",
    a: "Phạm vi hỗ trợ được ghi trong báo giá hoặc thỏa thuận dịch vụ. Nếu cần bảo trì lâu dài, bạn có thể trao đổi thêm về dịch vụ riêng.",
  },
  {
    q: "Tôi có thể yêu cầu chức năng riêng không?",
    a: "Có. Hãy chia sẻ cách bạn muốn sử dụng. KDigital sẽ xác định phạm vi, tiến độ và chi phí trước khi báo giá.",
  },
] as const;

export interface PricingTier {
  id: string;
  name: string;
  audience: string;
  /** null = chưa công bố giá; UI hiển thị "Báo giá theo phạm vi". */
  priceFrom: number | null;
  features: string[];
  highlighted: boolean;
}

/** TODO: mức giá sẽ được cấu hình trong Admin (PricingPackage). Không hardcode giá chưa xác nhận. */
export const pricingTiers: PricingTier[] = [
  {
    id: "landing",
    name: "Landing page",
    audience: "Cho một chiến dịch hoặc một sản phẩm",
    priceFrom: null,
    features: ["1 trang, tối đa 10 khối nội dung", "Form thu lead gửi về email", "Gắn Google Analytics / Meta Pixel", "Tối ưu tốc độ trên di động"],
    highlighted: false,
  },
  {
    id: "business",
    name: "Website doanh nghiệp",
    audience: "Cho công ty cần website giới thiệu đầy đủ",
    priceFrom: null,
    features: ["Thiết kế giao diện riêng", "Trang quản trị nội dung, tin tức", "SEO kỹ thuật & sơ đồ trang", "Đa ngôn ngữ (tuỳ chọn)", "Hỗ trợ kỹ thuật sau bàn giao"],
    highlighted: true,
  },
  {
    id: "custom",
    name: "Bán hàng & ứng dụng web",
    audience: "Cho cửa hàng trực tuyến hoặc hệ thống riêng",
    priceFrom: null,
    features: ["Phân tích nghiệp vụ & đặc tả", "Giỏ hàng, thanh toán, quản lý đơn", "Phân quyền nhiều vai trò", "Tích hợp API & hệ thống sẵn có"],
    highlighted: false,
  },
];

export const faqs = [
  {
    q: "Làm một website mất bao lâu?",
    a: "Landing page thường hoàn thành trong 1–2 tuần. Website doanh nghiệp khoảng 3–5 tuần. Website bán hàng và ứng dụng web phụ thuộc vào số lượng tính năng, chúng tôi sẽ đưa ra mốc thời gian cụ thể trong báo giá.",
  },
  {
    q: "Chi phí được tính như thế nào?",
    a: "Báo giá dựa trên số trang, tính năng và mức độ tuỳ biến giao diện. Mỗi hạng mục được liệt kê riêng, nên bạn có thể bỏ bớt hoặc bổ sung để phù hợp ngân sách.",
  },
  {
    q: "Tôi có tự sửa nội dung sau khi bàn giao được không?",
    a: "Có. Website đi kèm trang quản trị để bạn tự cập nhật bài viết, hình ảnh, sản phẩm và thông tin liên hệ. Chúng tôi hướng dẫn sử dụng khi bàn giao.",
  },
  {
    q: "Tôi đã có tên miền và hosting, có dùng lại được không?",
    a: "Được. Chúng tôi sẽ kiểm tra cấu hình hosting hiện tại; nếu không đáp ứng được yêu cầu về tốc độ hoặc bảo mật, chúng tôi sẽ đề xuất phương án và để bạn quyết định.",
  },
  {
    q: "Website có chuẩn SEO không?",
    a: "Website được xây dựng đúng các yêu cầu SEO kỹ thuật: tốc độ tải, cấu trúc tiêu đề, metadata, sơ đồ trang, dữ liệu có cấu trúc. Thứ hạng tìm kiếm còn phụ thuộc vào nội dung và mức độ cạnh tranh, nên chúng tôi không cam kết vị trí cụ thể.",
  },
  {
    q: "Sau khi bàn giao thì ai bảo trì?",
    a: "Bạn có thể tự quản lý hoặc đăng ký gói bảo trì của KDigital: cập nhật bảo mật, sao lưu định kỳ, sửa lỗi và hỗ trợ chỉnh sửa nhỏ hằng tháng.",
  },
] as const;
