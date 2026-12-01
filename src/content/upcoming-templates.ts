/** Mẫu trưng bày bằng ảnh chụp, xuất hiện trong kho mẫu dù database chưa có bản ghi. */
export const tangNangStudio = {
  slug: "tang-nang-studio",
  name: "Tầng Nắng Studio",
  status: "Mẫu đang phát triển",
  category: { slug: "kien-truc-noi-that", name: "Kiến trúc & nội thất" },
  industry: "Studio kiến trúc và nội thất",
  summary: "Không gian giới thiệu công trình, dịch vụ và câu chuyện thương hiệu cho studio kiến trúc, nội thất.",
  screenshots: {
    homeDesktop: "/templates/tang-nang-studio/home-desktop.webp",
    featuredDesktop: "/templates/tang-nang-studio/featured-desktop.webp",
    portfolioDesktop: "/templates/tang-nang-studio/portfolio-desktop.webp",
    detailDesktop: "/templates/tang-nang-studio/project-detail-desktop.webp",
    homeMobile: "/templates/tang-nang-studio/home-mobile.webp",
    portfolioMobile: "/templates/tang-nang-studio/portfolio-mobile.webp",
  },
} as const;

export const nepWear = {
  slug: "nep-wear",
  name: "Nếp Wear",
  status: "Website mẫu hoàn thiện",
  category: { slug: "website-ban-hang", name: "Website bán hàng" },
  industry: "Thời trang & phụ kiện",
  summary: "Website thời trang với danh mục sản phẩm, ưu đãi và trải nghiệm mua sắm trên nhiều thiết bị.",
  screenshots: {
    homeDesktop: "/templates/nep-wear/home-desktop-v3.webp",
    homeFullDesktop: "/templates/nep-wear/home-full-desktop-v3.webp",
    productsDesktop: "/templates/nep-wear/products-desktop-v3.webp",
    catalogDesktop: "/templates/nep-wear/catalog-desktop-v3.webp",
    productDesktop: "/templates/nep-wear/product-desktop-v3.webp",
    cartDesktop: "/templates/nep-wear/cart-desktop-v3.webp",
    homeMobile: "/templates/nep-wear/home-mobile-v3.webp",
    catalogMobile: "/templates/nep-wear/catalog-mobile-v3.webp",
  },
} as const;

export const oakHome = {
  slug: "oak-home",
  name: "Oak & Home",
  status: "Website mẫu hoàn thiện",
  category: { slug: "website-ban-hang", name: "Website bán hàng" },
  industry: "Nội thất & gia dụng",
  summary: "Không gian mua sắm nội thất với bộ sưu tập theo phòng, sản phẩm và cảm hứng bài trí cho ngôi nhà.",
  screenshots: {
    homeDesktop: "/templates/oak-home/home-desktop.webp",
    homeFullDesktop: "/templates/oak-home/home-full-desktop.webp",
    catalogDesktop: "/templates/oak-home/catalog-desktop.webp",
    collectionDesktop: "/templates/oak-home/collection-desktop.webp",
    productDesktop: "/templates/oak-home/product-desktop.webp",
    homeMobile: "/templates/oak-home/home-mobile.webp",
    catalogMobile: "/templates/oak-home/catalog-mobile.webp",
    productMobile: "/templates/oak-home/product-mobile.webp",
  },
} as const;

export const lumora = {
  slug: "lumora",
  name: "Lumora Studio",
  status: "Mẫu đang phát triển",
  category: { slug: "website-dich-vu", name: "Website dịch vụ" },
  industry: "Studio chụp ảnh",
  summary: "Website studio ảnh với gói chụp, thư viện tác phẩm, bài viết và hành trình đặt lịch trực tuyến.",
  screenshots: {
    homeDesktop: "/templates/lumora/home-desktop.webp",
    homeFullDesktop: "/templates/lumora/home-full-desktop.webp",
    homeMobile: "/templates/lumora/home-mobile.webp",
    homeFullMobile: "/templates/lumora/home-full-mobile.jpg",
    servicesDesktop: "/templates/lumora/services-desktop.webp",
    serviceDetailDesktop: "/templates/lumora/service-detail-desktop.webp",
    portfolioDesktop: "/templates/lumora/portfolio-desktop.webp",
    portfolioDetailDesktop: "/templates/lumora/portfolio-detail-desktop.webp",
    blogDesktop: "/templates/lumora/blog-desktop.webp",
    articleDesktop: "/templates/lumora/article-desktop.webp",
    servicesMobile: "/templates/lumora/services-mobile.webp",
    serviceDetailMobile: "/templates/lumora/service-detail-mobile.webp",
    portfolioMobile: "/templates/lumora/portfolio-mobile.webp",
    portfolioDetailMobile: "/templates/lumora/portfolio-detail-mobile.webp",
  },
} as const;

export const upcomingTemplates = [nepWear, oakHome, lumora, tangNangStudio] as const;
export type UpcomingTemplate = (typeof upcomingTemplates)[number];
