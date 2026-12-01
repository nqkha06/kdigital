/**
 * Dữ liệu khởi tạo kho website mẫu — CHỈ dùng cho seed (prisma/seed-templates.ts).
 * Ứng dụng không import file này: sau khi seed, database là nguồn dữ liệu duy nhất và mọi chỉnh sửa làm trong Admin.
 * Ảnh nằm trong public/templates/<slug>/ (ảnh chụp thật từ các website mẫu).
 */
export type SeedTemplateImage = {
  url: string;
  alt: string;
  label: string;
  kind: "COVER" | "FULL_PAGE" | "SCREEN";
  device: "DESKTOP" | "MOBILE";
  width: number;
  height: number;
};

export type SeedTemplate = {
  slug: string;
  code: string | null;
  name: string;
  category: { slug: string; name: string };
  industry: string;
  stageLabel: string;
  summary: string;
  description: string;
  pages: string[];
  features: string[];
  customizationScope: string[];
  priceFrom: number | null;
  deliveryNotes: string | null;
  previewNote: string;
  source: { label: string; url: string; note: string } | null;
  demoUrl: string | null;
  featured: boolean;
  images: SeedTemplateImage[];
};

const desktop = (url: string, alt: string, label: string, kind: SeedTemplateImage["kind"] = "SCREEN", height = 900): SeedTemplateImage => ({
  url, alt, label, kind, device: "DESKTOP", width: 1440, height,
});
const mobile = (url: string, alt: string, label: string, kind: SeedTemplateImage["kind"] = "SCREEN", height = 844): SeedTemplateImage => ({
  url, alt, label, kind, device: "MOBILE", width: 390, height,
});

/** Thứ tự danh mục trong bộ lọc kho mẫu. */
export const seedTemplateCategories = [
  { slug: "website-ban-hang", name: "Website bán hàng" },
  { slug: "website-dich-vu", name: "Website dịch vụ" },
  { slug: "kien-truc-noi-that", name: "Kiến trúc & nội thất" },
];

export const seedTemplates: SeedTemplate[] = [
  {
    slug: "nep-wear",
    code: null,
    name: "Nếp Wear",
    category: seedTemplateCategories[0],
    industry: "Thời trang & phụ kiện",
    stageLabel: "Website mẫu hoàn thiện",
    summary: "Website thời trang với danh mục sản phẩm, ưu đãi và trải nghiệm mua sắm trên nhiều thiết bị.",
    description: "Website thời trang với danh mục sản phẩm, ưu đãi và trải nghiệm mua sắm trên nhiều thiết bị.",
    pages: ["Trang chủ", "Danh mục", "Chi tiết sản phẩm", "Giỏ hàng"],
    features: ["Danh mục, tìm kiếm và trang sản phẩm", "Biến thể sản phẩm và kiểm tra tồn kho", "Giỏ hàng, voucher và tính khuyến mãi ở máy chủ", "Luồng đặt thử và quản lý đơn trong Admin"],
    customizationScope: ["Thay logo, màu sắc và nội dung thương hiệu", "Sắp xếp section trang chủ bằng Theme Editor", "Lưu nháp, xem trước, xuất bản và khôi phục phiên bản"],
    priceFrom: null,
    deliveryNotes: null,
    previewNote: "Nếp Wear là thương hiệu mẫu. Đơn hàng chỉ dùng để thử nghiệm; website không thu tiền hoặc giao hàng thật. Tên, giá và thông tin bán hàng trong bản xem trước là dữ liệu minh họa.",
    source: { label: "Coolmate", url: "https://www.coolmate.me/", note: "Bố cục và một số ảnh sản phẩm, chiến dịch được tham khảo từ Coolmate. Cần xác nhận quyền sử dụng hoặc thay ảnh trước khi dùng cho cửa hàng thương mại." },
    demoUrl: null,
    featured: true,
    images: [
      desktop("/templates/nep-wear/home-desktop-v3.webp", "Trang chủ Nếp Wear trên desktop", "Trang chủ", "COVER"),
      mobile("/templates/nep-wear/home-mobile-v3.webp", "Trang chủ Nếp Wear trên điện thoại", "Trang chủ", "COVER"),
      desktop("/templates/nep-wear/home-full-desktop-v3.webp", "Toàn bộ trang chủ Nếp Wear", "Toàn bộ trang chủ", "FULL_PAGE", 8606),
      desktop("/templates/nep-wear/products-desktop-v3.webp", "Dãy sản phẩm Nếp Wear", "Sản phẩm nổi bật"),
      desktop("/templates/nep-wear/catalog-desktop-v3.webp", "Danh mục Nếp Wear", "Danh mục"),
      desktop("/templates/nep-wear/product-desktop-v3.webp", "Chi tiết sản phẩm Nếp Wear", "Chi tiết sản phẩm"),
      desktop("/templates/nep-wear/cart-desktop-v3.webp", "Giỏ hàng Nếp Wear", "Giỏ hàng & đặt thử"),
      mobile("/templates/nep-wear/catalog-mobile-v3.webp", "Danh mục Nếp Wear trên điện thoại", "Danh mục"),
    ],
  },
  {
    slug: "oak-home",
    code: null,
    name: "Oak & Home",
    category: seedTemplateCategories[0],
    industry: "Nội thất & gia dụng",
    stageLabel: "Website mẫu hoàn thiện",
    summary: "Không gian mua sắm nội thất với bộ sưu tập theo phòng, sản phẩm và cảm hứng bài trí cho ngôi nhà.",
    description: "Không gian mua sắm nội thất với bộ sưu tập theo phòng, sản phẩm và cảm hứng bài trí cho ngôi nhà.",
    pages: ["Trang chủ", "Danh mục", "Bộ sưu tập", "Chi tiết sản phẩm"],
    features: ["Danh mục và bộ sưu tập nội thất", "Trang sản phẩm với tùy chọn và thông tin chi tiết", "Giỏ hàng, voucher và luồng đặt thử", "Nội dung, sản phẩm và đơn hàng được quản lý trong Admin"],
    customizationScope: ["Logo, màu sắc và thông tin doanh nghiệp", "Nội dung, hình ảnh và thứ tự section trang chủ", "Danh mục, sản phẩm, giá và chính sách bán hàng"],
    priceFrom: null,
    deliveryNotes: null,
    previewNote: "Oak & Home là website mẫu, chưa phải cửa hàng khách hàng đã triển khai. Đơn hàng chỉ dùng để thử nghiệm; website chưa thu tiền hoặc giao hàng thực tế. Giá, ưu đãi và nội dung chính sách là dữ liệu minh họa.",
    source: { label: "MOHO", url: "https://moho.com.vn/", note: "Giao diện và một số ảnh, dữ liệu sản phẩm được tham khảo từ MOHO; xuất xứ ảnh có trong dự án Oak & Home. Cần thay ảnh hoặc xác nhận quyền sử dụng trước khi kinh doanh." },
    demoUrl: null,
    featured: true,
    images: [
      desktop("/templates/oak-home/home-desktop.webp", "Trang chủ Oak & Home trên desktop", "Trang chủ", "COVER"),
      mobile("/templates/oak-home/home-mobile.webp", "Trang chủ Oak & Home trên điện thoại", "Trang chủ", "COVER"),
      desktop("/templates/oak-home/home-full-desktop.webp", "Toàn bộ trang chủ Oak & Home", "Toàn bộ trang chủ", "FULL_PAGE", 4611),
      desktop("/templates/oak-home/catalog-desktop.webp", "Danh mục Oak & Home", "Danh mục theo phòng"),
      desktop("/templates/oak-home/collection-desktop.webp", "Bộ sưu tập Oak & Home", "Bộ sưu tập"),
      desktop("/templates/oak-home/product-desktop.webp", "Chi tiết sản phẩm Oak & Home", "Chi tiết sản phẩm"),
      mobile("/templates/oak-home/catalog-mobile.webp", "Danh mục Oak & Home trên điện thoại", "Danh mục"),
      mobile("/templates/oak-home/product-mobile.webp", "Chi tiết sản phẩm Oak & Home trên điện thoại", "Chi tiết sản phẩm"),
    ],
  },
  {
    slug: "lumora",
    code: null,
    name: "Lumora Studio",
    category: seedTemplateCategories[1],
    industry: "Studio chụp ảnh",
    stageLabel: "Mẫu đang phát triển",
    summary: "Website studio ảnh với gói chụp, thư viện tác phẩm, bài viết và hành trình đặt lịch trực tuyến.",
    description: "Website studio ảnh với gói chụp, thư viện tác phẩm, bài viết và hành trình đặt lịch trực tuyến.",
    pages: ["Trang chủ", "Dịch vụ", "Chi tiết gói chụp", "Thư viện", "Bài viết", "Đặt lịch"],
    features: ["Danh mục gói chụp và trang chi tiết dịch vụ", "Thư viện bộ ảnh và bài viết công khai", "Đăng nhập khách hàng và luồng đặt lịch có giữ chỗ", "Quản lý gói, lịch đặt và thanh toán cọc trong môi trường thử nghiệm"],
    customizationScope: ["Nhận diện, ảnh và nội dung giới thiệu khi triển khai", "Gói chụp, portfolio và bài viết qua trang quản trị", "Thông tin studio và quy tắc đặt lịch"],
    priceFrom: null,
    deliveryNotes: null,
    previewNote: "Lumora là website mẫu, không phải studio khách hàng đã ra mắt. Tên người, tác phẩm, giá và nội dung trong ảnh chụp là dữ liệu minh họa. Biểu mẫu tư vấn trên landing page và biểu mẫu đặt lịch ở trang mẫu dịch vụ chỉ xem trước giao diện; luồng đặt lịch thực tế nằm ở trang đặt lịch riêng, dùng thanh toán sandbox khi chạy local.",
    source: { label: "Unsplash", url: "https://unsplash.com/", note: "Ảnh demo gồm ảnh tạo bằng AI và ảnh tham khảo từ Unsplash. Dự án local còn có ảnh tham khảo K-BLACK chưa có quyền tái sử dụng công khai; cần thay hoặc xin phép trước khi đưa website vào kinh doanh." },
    demoUrl: null,
    featured: true,
    images: [
      desktop("/templates/lumora/home-desktop.webp", "Trang chủ Lumora Studio trên desktop", "Trang chủ", "COVER"),
      mobile("/templates/lumora/home-mobile.webp", "Trang chủ Lumora Studio trên điện thoại", "Trang chủ", "COVER"),
      desktop("/templates/lumora/home-full-desktop.webp", "Toàn bộ trang chủ Lumora Studio trên desktop", "Toàn bộ trang chủ", "FULL_PAGE", 10442),
      mobile("/templates/lumora/home-full-mobile.jpg", "Toàn bộ trang chủ Lumora Studio trên điện thoại", "Toàn bộ trang chủ", "FULL_PAGE", 18859),
      desktop("/templates/lumora/services-desktop.webp", "Danh sách gói chụp Lumora Studio", "Dịch vụ"),
      desktop("/templates/lumora/service-detail-desktop.webp", "Chi tiết gói chụp Lumora Studio", "Chi tiết dịch vụ"),
      desktop("/templates/lumora/portfolio-desktop.webp", "Thư viện ảnh Lumora Studio", "Thư viện tác phẩm"),
      desktop("/templates/lumora/portfolio-detail-desktop.webp", "Chi tiết bộ ảnh Lumora Studio", "Chi tiết bộ ảnh"),
      desktop("/templates/lumora/blog-desktop.webp", "Danh sách bài viết Lumora Studio", "Bài viết"),
      desktop("/templates/lumora/article-desktop.webp", "Chi tiết bài viết Lumora Studio", "Chi tiết bài viết"),
      mobile("/templates/lumora/services-mobile.webp", "Dịch vụ Lumora Studio trên điện thoại", "Dịch vụ"),
      mobile("/templates/lumora/service-detail-mobile.webp", "Chi tiết dịch vụ Lumora Studio trên điện thoại", "Chi tiết dịch vụ"),
      mobile("/templates/lumora/portfolio-mobile.webp", "Thư viện Lumora Studio trên điện thoại", "Thư viện"),
      mobile("/templates/lumora/portfolio-detail-mobile.webp", "Chi tiết bộ ảnh Lumora Studio trên điện thoại", "Chi tiết bộ ảnh"),
    ],
  },
  {
    slug: "tang-nang-studio",
    code: null,
    name: "Tầng Nắng Studio",
    category: seedTemplateCategories[2],
    industry: "Studio kiến trúc và nội thất",
    stageLabel: "Mẫu đang phát triển",
    summary: "Không gian giới thiệu công trình, dịch vụ và câu chuyện thương hiệu cho studio kiến trúc, nội thất.",
    description: "Không gian giới thiệu công trình, dịch vụ và câu chuyện thương hiệu cho studio kiến trúc, nội thất.",
    pages: ["Trang chủ", "Công trình", "Chi tiết công trình", "Liên hệ"],
    features: ["Trang chủ giới thiệu studio", "Bộ sưu tập 22 công trình và trang chi tiết", "Giao diện tiếng Việt và tiếng Anh", "Bố cục thích ứng desktop và điện thoại"],
    customizationScope: ["Tên, nhận diện và thông tin liên hệ", "Nội dung giới thiệu và dịch vụ", "Ảnh, mô tả và danh sách công trình"],
    priceFrom: null,
    deliveryNotes: null,
    previewNote: "Tầng Nắng Studio là bản mẫu đang phát triển, website riêng chưa ra mắt. Thông tin liên hệ trong bản xem trước là dữ liệu mẫu và không nhận yêu cầu. Tầng Nắng Studio không nhận là đơn vị thiết kế hoặc thi công các công trình trong ảnh.",
    source: { label: "AA Design", url: "https://aa-design.vn/", note: "Ảnh và thông tin công trình trong bản xem trước có nguồn từ AA Design, được ghi nguồn ở từng trang công trình." },
    demoUrl: null,
    featured: true,
    images: [
      desktop("/templates/tang-nang-studio/home-desktop.webp", "Trang chủ Tầng Nắng Studio trên desktop", "Trang chủ", "COVER"),
      mobile("/templates/tang-nang-studio/home-mobile.webp", "Trang chủ Tầng Nắng Studio trên điện thoại", "Trang chủ", "COVER"),
      desktop("/templates/tang-nang-studio/featured-desktop.webp", "Công trình nổi bật Tầng Nắng Studio", "Công trình nổi bật"),
      desktop("/templates/tang-nang-studio/portfolio-desktop.webp", "Danh sách công trình Tầng Nắng Studio", "Danh sách công trình"),
      desktop("/templates/tang-nang-studio/project-detail-desktop.webp", "Chi tiết công trình Tầng Nắng Studio", "Chi tiết công trình"),
      mobile("/templates/tang-nang-studio/portfolio-mobile.webp", "Danh sách công trình Tầng Nắng Studio trên điện thoại", "Công trình"),
    ],
  },
];
