import { lumora, nepWear, oakHome, tangNangStudio } from "./upcoming-templates";

export type ShowcaseImage = { src: string; alt: string; label: string; width: number; height: number; position?: string };

export type TemplateShowcaseData = {
  slug: string;
  name: string;
  summary: string;
  category: string;
  industry: string;
  status?: string;
  price?: string;
  demoUrl?: string | null;
  desktop: ShowcaseImage | null;
  mobile?: ShowcaseImage | null;
  fullDesktop?: ShowcaseImage | null;
  fullMobile?: ShowcaseImage | null;
  gallery: ShowcaseImage[];
  mobileGallery: ShowcaseImage[];
  features: string[];
  featuresHeading?: string;
  customization: string[];
  pages?: string[];
  scope: string;
  source?: { label: string; url: string; note: string };
};

const shot = (src: string, alt: string, label: string, mobile = false): ShowcaseImage => ({
  src, alt, label, width: mobile ? 390 : 1440, height: mobile ? 844 : 900,
});

export const curatedShowcases: Record<string, TemplateShowcaseData> = {
  [nepWear.slug]: {
    slug: nepWear.slug,
    name: nepWear.name,
    summary: nepWear.summary,
    category: nepWear.category.name,
    industry: nepWear.industry,
    status: nepWear.status,
    desktop: shot(nepWear.screenshots.homeDesktop, "Trang chủ Nếp Wear trên desktop", "Trang chủ"),
    mobile: shot(nepWear.screenshots.homeMobile, "Trang chủ Nếp Wear trên điện thoại", "Trang chủ mobile", true),
    fullDesktop: { src: nepWear.screenshots.homeFullDesktop, alt: "Toàn bộ trang chủ Nếp Wear", label: "Toàn bộ trang chủ", width: 1440, height: 8606 },
    gallery: [
      shot(nepWear.screenshots.productsDesktop, "Dãy sản phẩm Nếp Wear", "Sản phẩm nổi bật"),
      shot(nepWear.screenshots.catalogDesktop, "Danh mục Nếp Wear", "Danh mục"),
      shot(nepWear.screenshots.productDesktop, "Chi tiết sản phẩm Nếp Wear", "Chi tiết sản phẩm"),
      shot(nepWear.screenshots.cartDesktop, "Giỏ hàng Nếp Wear", "Giỏ hàng & đặt thử"),
    ],
    mobileGallery: [shot(nepWear.screenshots.catalogMobile, "Danh mục Nếp Wear trên điện thoại", "Danh mục mobile", true)],
    features: ["Danh mục, tìm kiếm và trang sản phẩm", "Biến thể sản phẩm và kiểm tra tồn kho", "Giỏ hàng, voucher và tính khuyến mãi ở máy chủ", "Luồng đặt thử và quản lý đơn trong Admin"],
    customization: ["Thay logo, màu sắc và nội dung thương hiệu", "Sắp xếp section trang chủ bằng Theme Editor", "Lưu nháp, xem trước, xuất bản và khôi phục phiên bản"],
    pages: ["Trang chủ", "Danh mục", "Chi tiết sản phẩm", "Giỏ hàng"],
    scope: "Nếp Wear là thương hiệu mẫu. Đơn hàng chỉ dùng để thử nghiệm; website không thu tiền hoặc giao hàng thật. Tên, giá và thông tin bán hàng trong bản xem trước là dữ liệu minh họa.",
    source: { label: "Coolmate", url: "https://www.coolmate.me/", note: "Bố cục và một số ảnh sản phẩm, chiến dịch được tham khảo từ Coolmate. Cần xác nhận quyền sử dụng hoặc thay ảnh trước khi dùng cho cửa hàng thương mại." },
  },
  [oakHome.slug]: {
    slug: oakHome.slug,
    name: oakHome.name,
    summary: oakHome.summary,
    category: oakHome.category.name,
    industry: oakHome.industry,
    status: oakHome.status,
    desktop: shot(oakHome.screenshots.homeDesktop, "Trang chủ Oak & Home trên desktop", "Trang chủ"),
    mobile: shot(oakHome.screenshots.homeMobile, "Trang chủ Oak & Home trên điện thoại", "Trang chủ mobile", true),
    fullDesktop: { src: oakHome.screenshots.homeFullDesktop, alt: "Toàn bộ trang chủ Oak & Home", label: "Toàn bộ trang chủ", width: 1440, height: 4611 },
    gallery: [
      shot(oakHome.screenshots.catalogDesktop, "Danh mục Oak & Home", "Danh mục theo phòng"),
      shot(oakHome.screenshots.collectionDesktop, "Bộ sưu tập Oak & Home", "Bộ sưu tập"),
      shot(oakHome.screenshots.productDesktop, "Chi tiết sản phẩm Oak & Home", "Chi tiết sản phẩm"),
    ],
    mobileGallery: [
      shot(oakHome.screenshots.catalogMobile, "Danh mục Oak & Home trên điện thoại", "Danh mục mobile", true),
      shot(oakHome.screenshots.productMobile, "Chi tiết sản phẩm Oak & Home trên điện thoại", "Sản phẩm mobile", true),
    ],
    features: ["Danh mục và bộ sưu tập nội thất", "Trang sản phẩm với tùy chọn và thông tin chi tiết", "Giỏ hàng, voucher và luồng đặt thử", "Nội dung, sản phẩm và đơn hàng được quản lý trong Admin"],
    customization: ["Logo, màu sắc và thông tin doanh nghiệp", "Nội dung, hình ảnh và thứ tự section trang chủ", "Danh mục, sản phẩm, giá và chính sách bán hàng"],
    pages: ["Trang chủ", "Danh mục", "Bộ sưu tập", "Chi tiết sản phẩm"],
    scope: "Oak & Home là website mẫu, chưa phải cửa hàng khách hàng đã triển khai. Đơn hàng chỉ dùng để thử nghiệm; website chưa thu tiền hoặc giao hàng thực tế. Giá, ưu đãi và nội dung chính sách là dữ liệu minh họa.",
    source: { label: "MOHO", url: "https://moho.com.vn/", note: "Giao diện và một số ảnh, dữ liệu sản phẩm được tham khảo từ MOHO; xuất xứ ảnh có trong dự án Oak & Home. Cần thay ảnh hoặc xác nhận quyền sử dụng trước khi kinh doanh." },
  },
  [tangNangStudio.slug]: {
    slug: tangNangStudio.slug,
    name: tangNangStudio.name,
    summary: tangNangStudio.summary,
    category: tangNangStudio.category.name,
    industry: tangNangStudio.industry,
    status: tangNangStudio.status,
    desktop: shot(tangNangStudio.screenshots.homeDesktop, "Trang chủ Tầng Nắng Studio trên desktop", "Trang chủ"),
    mobile: shot(tangNangStudio.screenshots.homeMobile, "Trang chủ Tầng Nắng Studio trên điện thoại", "Trang chủ mobile", true),
    gallery: [
      shot(tangNangStudio.screenshots.featuredDesktop, "Công trình nổi bật Tầng Nắng Studio", "Công trình nổi bật"),
      shot(tangNangStudio.screenshots.portfolioDesktop, "Danh sách công trình Tầng Nắng Studio", "Danh sách công trình"),
      shot(tangNangStudio.screenshots.detailDesktop, "Chi tiết công trình Tầng Nắng Studio", "Chi tiết công trình"),
    ],
    mobileGallery: [shot(tangNangStudio.screenshots.portfolioMobile, "Danh sách công trình Tầng Nắng Studio trên điện thoại", "Công trình mobile", true)],
    features: ["Trang chủ giới thiệu studio", "Bộ sưu tập 22 công trình và trang chi tiết", "Giao diện tiếng Việt và tiếng Anh", "Bố cục thích ứng desktop và điện thoại"],
    customization: ["Tên, nhận diện và thông tin liên hệ", "Nội dung giới thiệu và dịch vụ", "Ảnh, mô tả và danh sách công trình"],
    pages: ["Trang chủ", "Công trình", "Chi tiết công trình", "Liên hệ"],
    scope: "Tầng Nắng Studio là bản mẫu đang phát triển, website riêng chưa ra mắt. Thông tin liên hệ trong bản xem trước là dữ liệu mẫu và không nhận yêu cầu. Tầng Nắng Studio không nhận là đơn vị thiết kế hoặc thi công các công trình trong ảnh.",
    source: { label: "AA Design", url: "https://aa-design.vn/", note: "Ảnh và thông tin công trình trong bản xem trước có nguồn từ AA Design, được ghi nguồn ở từng trang công trình." },
  },
  [lumora.slug]: {
    slug: lumora.slug,
    name: lumora.name,
    summary: lumora.summary,
    category: lumora.category.name,
    industry: lumora.industry,
    status: lumora.status,
    desktop: shot(lumora.screenshots.homeDesktop, "Trang chủ Lumora Studio trên desktop", "Trang chủ"),
    mobile: shot(lumora.screenshots.homeMobile, "Trang chủ Lumora Studio trên điện thoại", "Trang chủ mobile", true),
    fullDesktop: { src: lumora.screenshots.homeFullDesktop, alt: "Toàn bộ trang chủ Lumora Studio trên desktop", label: "Toàn bộ trang chủ", width: 1440, height: 10442 },
    fullMobile: { src: lumora.screenshots.homeFullMobile, alt: "Toàn bộ trang chủ Lumora Studio trên điện thoại", label: "Toàn bộ trang chủ mobile", width: 390, height: 18859 },
    gallery: [
      shot(lumora.screenshots.servicesDesktop, "Danh sách gói chụp Lumora Studio", "Dịch vụ"),
      shot(lumora.screenshots.serviceDetailDesktop, "Chi tiết gói chụp Lumora Studio", "Chi tiết dịch vụ"),
      shot(lumora.screenshots.portfolioDesktop, "Thư viện ảnh Lumora Studio", "Thư viện tác phẩm"),
      shot(lumora.screenshots.portfolioDetailDesktop, "Chi tiết bộ ảnh Lumora Studio", "Chi tiết bộ ảnh"),
      shot(lumora.screenshots.blogDesktop, "Danh sách bài viết Lumora Studio", "Bài viết"),
      shot(lumora.screenshots.articleDesktop, "Chi tiết bài viết Lumora Studio", "Chi tiết bài viết"),
    ],
    mobileGallery: [
      shot(lumora.screenshots.servicesMobile, "Dịch vụ Lumora Studio trên điện thoại", "Dịch vụ mobile", true),
      shot(lumora.screenshots.serviceDetailMobile, "Chi tiết dịch vụ Lumora Studio trên điện thoại", "Chi tiết dịch vụ mobile", true),
      shot(lumora.screenshots.portfolioMobile, "Thư viện Lumora Studio trên điện thoại", "Thư viện mobile", true),
      shot(lumora.screenshots.portfolioDetailMobile, "Chi tiết bộ ảnh Lumora Studio trên điện thoại", "Bộ ảnh mobile", true),
    ],
    features: ["Danh mục gói chụp và trang chi tiết dịch vụ", "Thư viện bộ ảnh và bài viết công khai", "Đăng nhập khách hàng và luồng đặt lịch có giữ chỗ", "Quản lý gói, lịch đặt và thanh toán cọc trong môi trường thử nghiệm"],
    customization: ["Nhận diện, ảnh và nội dung giới thiệu khi triển khai", "Gói chụp, portfolio và bài viết qua trang quản trị", "Thông tin studio và quy tắc đặt lịch"],
    pages: ["Trang chủ", "Dịch vụ", "Chi tiết gói chụp", "Thư viện", "Bài viết", "Đặt lịch"],
    scope: "Lumora là website mẫu, không phải studio khách hàng đã ra mắt. Tên người, tác phẩm, giá và nội dung trong ảnh chụp là dữ liệu minh họa. Biểu mẫu tư vấn trên landing page và biểu mẫu đặt lịch ở trang mẫu dịch vụ chỉ xem trước giao diện; luồng đặt lịch thực tế nằm ở trang đặt lịch riêng, dùng thanh toán sandbox khi chạy local.",
    source: { label: "Unsplash", url: "https://unsplash.com/", note: "Ảnh demo gồm ảnh tạo bằng AI và ảnh tham khảo từ Unsplash. Dự án local còn có ảnh tham khảo K-BLACK chưa có quyền tái sử dụng công khai; cần thay hoặc xin phép trước khi đưa website vào kinh doanh." },
  },
};
