/**
 * Danh mục bộ công cụ (tham khảo cấu trúc PDF24). Mỗi mục trỏ tới một "component" xử lý;
 * nhiều mục dùng chung một component với cấu hình sẵn (preset).
 * status "planned" = chưa làm, chỉ hiển thị trong danh mục với nhãn "Sắp có".
 */

export type CategoryId =
  | "popular"
  | "create"
  | "invoice"
  | "edit"
  | "organize"
  | "optimize"
  | "security"
  | "view"
  | "to-pdf"
  | "from-pdf"
  | "image";

export const categories: { id: CategoryId; name: string }[] = [
  { id: "popular", name: "Thường dùng" },
  { id: "create", name: "Tạo" },
  { id: "invoice", name: "Hóa đơn" },
  { id: "edit", name: "Chỉnh sửa" },
  { id: "organize", name: "Sắp xếp" },
  { id: "optimize", name: "Tối ưu & sửa chữa" },
  { id: "security", name: "Bảo mật & quyền riêng tư" },
  { id: "view", name: "Xem & kiểm tra" },
  { id: "to-pdf", name: "Chuyển sang PDF" },
  { id: "from-pdf", name: "Chuyển từ PDF" },
  { id: "image", name: "Chuyển đổi hình ảnh" },
];

export type ComponentKey =
  | "merge"
  | "split"
  | "compress"
  | "editor"
  | "to-pdf"
  | "images-to-pdf"
  | "pdf-to-images"
  | "text-to-pdf"
  | "watermark"
  | "page-numbers"
  | "crop"
  | "resize"
  | "metadata"
  | "info"
  | "pages"
  | "nup"
  | "split-half"
  | "pdf-to-text"
  | "grayscale"
  | "linearize"
  | "repair"
  | "flatten"
  | "protect"
  | "unlock"
  | "password"
  | "image-convert"
  | "ocr"
  | "pdfa"
  | "pdf-to-tiff"
  | "pdf-to-svg"
  | "server-image"
  | "raster"
  | "redact"
  | "fill-form"
  | "bookmarks"
  | "booklet"
  | "poster"
  | "overlay"
  | "extract-images"
  | "viewer"
  | "search"
  | "compare"
  | "invoice"
  | "pdf-to-word";

export type Engine = "browser" | "server";

export interface ToolEntry {
  slug: string;
  name: string;
  description: string;
  icon: string;
  categories: CategoryId[];
  status: "ready" | "planned";
  component?: ComponentKey;
  engine?: Engine;
  /** Cấu hình sẵn truyền vào component (định dạng nhận, chế độ…). */
  preset?: Record<string, string | number | boolean>;
  /** Trang riêng ngoài /tools/[slug] (công cụ có sẵn từ trước). */
  href?: string;
  keywords?: string;
}

const OFFICE = ".doc,.docx,.odt,.rtf,.txt,.xls,.xlsx,.ods,.csv,.ppt,.pptx,.odp,.odg";

const t = (e: ToolEntry) => e;

export const tools: ToolEntry[] = [
  // ------------------------------------------------------------ Thường dùng & Sắp xếp
  t({ slug: "ghep-pdf", name: "Ghép file PDF", description: "Nối nhiều file PDF thành một, sắp xếp thứ tự trước khi ghép.", icon: "merge", categories: ["popular", "organize"], status: "ready", component: "merge", engine: "browser", keywords: "merge noi gop" }),
  t({ slug: "tach-pdf", name: "Tách file PDF", description: "Chia PDF theo số trang, khoảng trang hoặc trang chẵn/lẻ.", icon: "split", categories: ["popular", "organize"], status: "ready", component: "split", engine: "browser", keywords: "split chia nho" }),
  t({ slug: "nen-pdf", name: "Nén file PDF", description: "Giảm dung lượng PDF bằng cách nén ảnh và tối ưu cấu trúc.", icon: "minimize", categories: ["popular", "optimize"], status: "ready", component: "compress", engine: "server", keywords: "compress giam dung luong" }),
  t({ slug: "chinh-sua-pdf", name: "Chỉnh sửa file PDF", description: "Thêm chữ, hình ảnh, hình khối, che phủ và vẽ tay lên trang PDF.", icon: "pen", categories: ["popular", "edit"], status: "ready", component: "editor", engine: "browser", preset: { mode: "edit" }, keywords: "edit them chu" }),
  t({ slug: "ky-pdf", name: "Ký PDF", description: "Vẽ, gõ hoặc tải ảnh chữ ký rồi đặt vào vị trí cần ký.", icon: "signature", categories: ["popular", "security"], status: "ready", component: "editor", engine: "browser", preset: { mode: "sign" }, keywords: "sign chu ky" }),
  t({ slug: "tao-pdf", name: "Tạo PDF", description: "Chuyển tài liệu Office, văn bản hoặc hình ảnh thành PDF.", icon: "file-plus", categories: ["popular", "create"], status: "ready", component: "to-pdf", engine: "server", keywords: "create" }),
  t({ slug: "bo-chuyen-doi-pdf", name: "Trình chuyển đổi PDF", description: "Chuyển gần như mọi loại tài liệu và hình ảnh sang PDF.", icon: "repeat", categories: ["popular"], status: "ready", component: "to-pdf", engine: "server", keywords: "converter" }),
  t({ slug: "hinh-anh-sang-pdf", name: "Hình ảnh sang PDF", description: "Gộp ảnh JPG, PNG, WEBP, SVG thành một file PDF.", icon: "image-plus", categories: ["popular", "create", "to-pdf"], status: "ready", component: "images-to-pdf", engine: "browser", keywords: "image jpg png" }),
  t({ slug: "pdf-sang-hinh-anh", name: "PDF sang hình ảnh", description: "Xuất từng trang PDF thành ảnh JPG hoặc PNG.", icon: "images", categories: ["popular", "from-pdf"], status: "ready", component: "pdf-to-images", engine: "browser", keywords: "jpg png image" }),

  // ------------------------------------------------------------ Tạo
  t({ slug: "viet-pdf", name: "Viết PDF", description: "Soạn văn bản và tải về dưới dạng PDF.", icon: "type", categories: ["create"], status: "ready", component: "text-to-pdf", engine: "browser", keywords: "write text" }),
  t({ slug: "tao-pdf-tu-may-anh", name: "Tạo file PDF với máy ảnh", description: "Chụp tài liệu bằng camera điện thoại và lưu thành PDF.", icon: "camera", categories: ["create"], status: "ready", component: "images-to-pdf", engine: "browser", preset: { capture: true, accept: ".jpg,.jpeg,.png,.webp,.heic" } }),
  t({ slug: "lam-thang-ban-scan", name: "Làm thẳng bản scan", description: "Tự động chỉnh trang scan bị nghiêng.", icon: "scan", categories: ["create"], status: "planned" }),
  t({ slug: "trang-web-sang-pdf", name: "Trang web sang PDF", description: "Lưu một trang web thành PDF.", icon: "globe", categories: ["create", "to-pdf"], status: "planned" }),
  t({ slug: "tao-anh-ghep", name: "Tạo ảnh ghép", description: "Ghép nhiều ảnh thành một bố cục.", icon: "layout-grid", categories: ["create"], status: "planned" }),
  t({ slug: "tao-thiep", name: "Tạo thiệp", description: "Thiết kế thiệp và xuất PDF để in.", icon: "mail", categories: ["create"], status: "planned" }),
  t({ slug: "tao-bieu-mau-pdf", name: "Tạo biểu mẫu PDF", description: "Tạo form PDF có ô nhập liệu.", icon: "form-input", categories: ["create"], status: "planned" }),
  t({ slug: "tao-don-xin-viec-pdf", name: "Tạo đơn xin việc PDF", description: "Gộp thư xin việc, CV, bằng cấp, chứng chỉ thành một hồ sơ PDF.", icon: "briefcase", categories: ["create"], status: "ready", component: "merge", engine: "browser" }),
  t({ slug: "tao-ma-qr", name: "Tạo mã QR", description: "Tạo mã QR cho đường dẫn, số điện thoại, email, Wi-Fi.", icon: "qr-code", categories: ["create"], status: "ready", href: "/tools/qr-code", engine: "browser", keywords: "qr" }),

  // ------------------------------------------------------------ Hóa đơn
  t({ slug: "tao-hoa-don", name: "Tạo hóa đơn PDF", description: "Lập hóa đơn bán hàng dạng PDF để gửi khách (không phải hóa đơn điện tử theo quy định).", icon: "receipt", categories: ["invoice"], status: "ready", component: "invoice", engine: "browser" }),

  // ------------------------------------------------------------ Chỉnh sửa
  t({ slug: "chu-thich-pdf", name: "Chú thích PDF", description: "Đánh dấu, ghi chú và vẽ lên tài liệu.", icon: "highlighter", categories: ["edit"], status: "ready", component: "editor", engine: "browser", preset: { mode: "annotate" }, keywords: "annotate highlight" }),
  t({ slug: "dien-pdf", name: "Điền PDF", description: "Điền vào các ô của biểu mẫu PDF.", icon: "text-cursor-input", categories: ["edit"], status: "ready", component: "fill-form", engine: "browser" }),
  t({ slug: "lam-pdf-co-the-dien", name: "Làm cho PDF có thể điền", description: "Thêm ô nhập liệu vào PDF.", icon: "form-input", categories: ["edit"], status: "planned" }),
  t({ slug: "them-watermark", name: "Thêm watermark vào PDF", description: "Đóng dấu chữ hoặc hình lên mọi trang.", icon: "stamp", categories: ["edit"], status: "ready", component: "watermark", engine: "browser", keywords: "watermark dong dau" }),
  t({ slug: "danh-so-trang", name: "Thêm số trang", description: "Đánh số trang với kiểu, vị trí và định dạng số tuỳ chọn.", icon: "list-ordered", categories: ["edit"], status: "ready", component: "page-numbers", engine: "browser", keywords: "page number" }),
  t({ slug: "lop-phu-pdf", name: "Lớp phủ PDF", description: "Chồng trang của file này lên file khác (mẫu giấy tiêu đề).", icon: "layers", categories: ["edit"], status: "ready", component: "overlay", engine: "browser" }),
  t({ slug: "cat-le-pdf", name: "Cắt PDF", description: "Cắt bớt lề trang PDF.", icon: "crop", categories: ["edit"], status: "ready", component: "crop", engine: "browser", keywords: "crop" }),
  t({ slug: "doi-kich-thuoc-trang-pdf", name: "Thay đổi kích thước trang PDF", description: "Đổi sang A4, A3, A5, Letter… và co nội dung cho vừa.", icon: "scaling", categories: ["edit"], status: "ready", component: "resize", engine: "browser", keywords: "resize a4" }),
  t({ slug: "sua-thong-tin-pdf", name: "Thay đổi thông tin tài liệu PDF", description: "Sửa tiêu đề, tác giả, chủ đề, từ khoá của file.", icon: "file-pen", categories: ["edit"], status: "ready", component: "metadata", engine: "browser", preset: { mode: "edit" }, keywords: "metadata" }),
  t({ slug: "thong-tin-pdf", name: "Thông tin PDF", description: "Xem số trang, khổ giấy, phiên bản, metadata và mã hoá.", icon: "info", categories: ["edit", "view"], status: "ready", component: "info", engine: "browser", keywords: "info" }),

  // ------------------------------------------------------------ Sắp xếp
  t({ slug: "sap-xep-file-pdf", name: "Sắp xếp file PDF", description: "Sắp xếp thứ tự nhiều file rồi gộp lại.", icon: "files", categories: ["organize"], status: "ready", component: "merge", engine: "browser" }),
  t({ slug: "sap-xep-trang-pdf", name: "Sắp xếp trang PDF", description: "Kéo thả để đổi thứ tự, xoay hoặc xoá trang.", icon: "grid", categories: ["organize"], status: "ready", component: "pages", engine: "browser", preset: { mode: "organize" }, keywords: "reorder" }),
  t({ slug: "xoa-trang-pdf", name: "Xóa trang PDF", description: "Chọn và xoá các trang không cần.", icon: "trash", categories: ["organize"], status: "ready", component: "pages", engine: "browser", preset: { mode: "delete" }, keywords: "delete remove" }),
  t({ slug: "xuat-trang-pdf", name: "Xuất trang PDF", description: "Lấy các trang đã chọn ra thành file mới.", icon: "file-output", categories: ["organize"], status: "ready", component: "pages", engine: "browser", preset: { mode: "extract" }, keywords: "extract" }),
  t({ slug: "xoay-pdf", name: "Xoay PDF", description: "Xoay một số trang hoặc toàn bộ tài liệu.", icon: "rotate", categories: ["organize"], status: "ready", component: "pages", engine: "browser", preset: { mode: "rotate" }, keywords: "rotate" }),
  t({ slug: "so-trang-moi-mat", name: "Số trang trên mỗi mặt", description: "In nhiều trang trên một tờ (2, 4, 6, 9, 16 trang).", icon: "layout-grid", categories: ["organize"], status: "ready", component: "nup", engine: "browser", keywords: "n-up" }),
  t({ slug: "in-pdf", name: "In PDF", description: "In tài liệu trực tiếp từ trình duyệt.", icon: "printer", categories: ["organize"], status: "ready", component: "viewer", engine: "browser", preset: { mode: "print" } }),
  t({ slug: "tao-tap-sach", name: "Tạo tập sách", description: "Sắp trang để in gấp thành tập sách.", icon: "book-open", categories: ["organize"], status: "ready", component: "booklet", engine: "browser" }),
  t({ slug: "in-pdf-thanh-poster", name: "In PDF thành poster", description: "Chia trang lớn ra nhiều tờ A4 để ghép.", icon: "maximize", categories: ["organize"], status: "ready", component: "poster", engine: "browser" }),
  t({ slug: "cat-doi-trang-pdf", name: "Cắt đôi trang PDF", description: "Cắt mỗi trang thành hai (bản scan hai trang sách).", icon: "split-square", categories: ["organize", "edit"], status: "ready", component: "split-half", engine: "browser", keywords: "split half" }),
  t({ slug: "them-dau-trang-pdf", name: "Thêm dấu trang vào PDF", description: "Tạo mục lục (bookmark) cho PDF.", icon: "bookmark", categories: ["organize"], status: "ready", component: "bookmarks", engine: "browser" }),
  t({ slug: "xuat-hinh-tu-pdf", name: "Xuất hình từ file PDF", description: "Lấy các ảnh nhúng trong PDF ra.", icon: "image-down", categories: ["organize"], status: "ready", component: "extract-images", engine: "browser" }),
  t({ slug: "sao-chep-tu-pdf", name: "Sao chép từ PDF", description: "Lấy toàn bộ văn bản trong PDF để sao chép.", icon: "copy", categories: ["organize"], status: "ready", component: "pdf-to-text", engine: "browser", keywords: "copy text" }),

  // ------------------------------------------------------------ Tối ưu
  t({ slug: "pdf-sang-thang-xam", name: "PDF sang thang xám", description: "Chuyển toàn bộ PDF sang đen trắng (thang xám).", icon: "contrast", categories: ["optimize"], status: "ready", component: "grayscale", engine: "server", keywords: "grayscale den trang" }),
  t({ slug: "dao-mau-pdf", name: "Đảo màu PDF", description: "Đảo màu trang (chế độ tối).", icon: "sun-moon", categories: ["optimize"], status: "ready", component: "raster", engine: "browser", preset: { mode: "invert" } }),
  t({ slug: "toi-uu-pdf-cho-web", name: "Tối ưu hóa PDF cho web", description: "Tuyến tính hoá để trang đầu hiển thị ngay khi đang tải.", icon: "zap", categories: ["optimize"], status: "ready", component: "linearize", engine: "server", keywords: "linearize fast web view" }),
  t({ slug: "ocr-pdf", name: "PDF OCR", description: "Nhận dạng chữ tiếng Việt, tiếng Anh trong bản scan để tìm kiếm và sao chép.", icon: "scan-text", categories: ["optimize"], status: "ready", component: "ocr", engine: "server" }),
  t({ slug: "sua-chua-pdf", name: "Sửa chữa PDF", description: "Dựng lại cấu trúc file PDF bị lỗi, không mở được.", icon: "wrench", categories: ["optimize"], status: "ready", component: "repair", engine: "server", keywords: "repair" }),
  t({ slug: "raster-hoa-pdf", name: "Raster hóa PDF", description: "Chuyển trang thành ảnh để không ai trích xuất nội dung.", icon: "grid-3x3", categories: ["optimize"], status: "ready", component: "raster", engine: "browser" }),
  t({ slug: "lam-phang-pdf", name: "Làm phẳng PDF", description: "Gộp giá trị biểu mẫu vào trang, không cho sửa tiếp.", icon: "square-stack", categories: ["optimize", "security"], status: "ready", component: "flatten", engine: "browser", keywords: "flatten" }),
  t({ slug: "pdf-sang-pdfa", name: "PDF sang PDF/A", description: "Chuyển sang định dạng lưu trữ lâu dài PDF/A.", icon: "archive", categories: ["optimize", "from-pdf"], status: "ready", component: "pdfa", engine: "server" }),

  // ------------------------------------------------------------ Bảo mật
  t({ slug: "bao-ve-pdf", name: "Bảo vệ file PDF", description: "Đặt mật khẩu mở file và giới hạn quyền in, sao chép (AES-256).", icon: "lock", categories: ["security"], status: "ready", component: "protect", engine: "server", keywords: "password encrypt" }),
  t({ slug: "mo-khoa-pdf", name: "Mở khóa PDF", description: "Gỡ mật khẩu khỏi PDF khi bạn biết mật khẩu.", icon: "unlock", categories: ["security"], status: "ready", component: "unlock", engine: "server", keywords: "unlock decrypt" }),
  t({ slug: "boi-den-pdf", name: "Bôi đen PDF", description: "Xoá vĩnh viễn thông tin nhạy cảm.", icon: "eraser", categories: ["security"], status: "ready", component: "redact", engine: "browser" }),
  t({ slug: "xoa-metadata-pdf", name: "Xóa metadata PDF", description: "Xoá tác giả, phần mềm tạo, ngày tạo khỏi file.", icon: "file-x", categories: ["security"], status: "ready", component: "metadata", engine: "browser", preset: { mode: "remove" }, keywords: "metadata" }),
  t({ slug: "tao-mat-khau", name: "Tạo mật khẩu", description: "Sinh mật khẩu mạnh ngẫu nhiên ngay trên trình duyệt.", icon: "key", categories: ["security"], status: "ready", component: "password", engine: "browser", keywords: "password generator" }),

  // ------------------------------------------------------------ Xem
  t({ slug: "xem-truoc-google", name: "Xem trước kết quả Google", description: "Kiểm tra tiêu đề và mô tả trang có bị cắt trên Google không.", icon: "search", categories: ["view"], status: "ready", href: "/tools/seo-preview", engine: "browser", keywords: "seo google meta" }),
  t({ slug: "xem-pdf", name: "Xem dưới dạng PDF", description: "Mở và đọc PDF trên trình duyệt.", icon: "eye", categories: ["view"], status: "ready", component: "viewer", engine: "browser" }),
  t({ slug: "so-sanh-pdf", name: "So sánh các file PDF", description: "Tìm khác biệt giữa hai phiên bản.", icon: "diff", categories: ["view"], status: "ready", component: "compare", engine: "browser" }),
  t({ slug: "tim-kiem-trong-pdf", name: "Tìm kiếm trong PDF", description: "Tìm từ khoá trong nhiều file PDF.", icon: "search", categories: ["view"], status: "ready", component: "search", engine: "browser" }),
  t({ slug: "kiem-tra-pdfa", name: "Kiểm tra PDF/A", description: "Xác minh file có đúng chuẩn PDF/A.", icon: "badge-check", categories: ["view"], status: "planned" }),
  t({ slug: "xac-minh-chu-ky-pdf", name: "Xác minh chữ ký PDF", description: "Kiểm tra chữ ký số trong PDF.", icon: "shield-check", categories: ["view"], status: "planned" }),

  // ------------------------------------------------------------ Chuyển sang PDF
  t({ slug: "chuyen-sang-pdf", name: "Chuyển sang PDF", description: "Word, Excel, PowerPoint, OpenDocument, RTF, văn bản và ảnh sang PDF.", icon: "file-input", categories: ["to-pdf"], status: "ready", component: "to-pdf", engine: "server" }),
  t({ slug: "word-sang-pdf", name: "Word sang PDF", description: "Chuyển DOC, DOCX sang PDF giữ nguyên định dạng.", icon: "file-text", categories: ["to-pdf"], status: "ready", component: "to-pdf", engine: "server", preset: { accept: ".doc,.docx,.odt,.rtf" } }),
  t({ slug: "powerpoint-sang-pdf", name: "PowerPoint sang PDF", description: "Chuyển PPT, PPTX sang PDF.", icon: "presentation", categories: ["to-pdf"], status: "ready", component: "to-pdf", engine: "server", preset: { accept: ".ppt,.pptx,.odp" } }),
  t({ slug: "excel-sang-pdf", name: "Excel sang PDF", description: "Chuyển XLS, XLSX, CSV sang PDF.", icon: "sheet", categories: ["to-pdf"], status: "ready", component: "to-pdf", engine: "server", preset: { accept: ".xls,.xlsx,.ods,.csv" } }),
  t({ slug: "jpg-sang-pdf", name: "JPG sang PDF", description: "Gộp ảnh JPG thành PDF.", icon: "image-plus", categories: ["to-pdf"], status: "ready", component: "images-to-pdf", engine: "browser", preset: { accept: ".jpg,.jpeg" } }),
  t({ slug: "png-sang-pdf", name: "PNG sang PDF", description: "Gộp ảnh PNG thành PDF.", icon: "image-plus", categories: ["to-pdf"], status: "ready", component: "images-to-pdf", engine: "browser", preset: { accept: ".png" } }),
  t({ slug: "webp-sang-pdf", name: "WEBP sang PDF", description: "Gộp ảnh WEBP thành PDF.", icon: "image-plus", categories: ["to-pdf"], status: "ready", component: "images-to-pdf", engine: "browser", preset: { accept: ".webp" } }),
  t({ slug: "svg-sang-pdf", name: "SVG sang PDF", description: "Chuyển hình SVG thành PDF.", icon: "image-plus", categories: ["to-pdf"], status: "ready", component: "images-to-pdf", engine: "browser", preset: { accept: ".svg" } }),
  t({ slug: "heic-sang-pdf", name: "HEIC sang PDF", description: "Chuyển ảnh iPhone (HEIC) sang PDF.", icon: "image-plus", categories: ["to-pdf"], status: "ready", component: "server-image", engine: "server", preset: { accept: ".heic,.heif", to: "pdf" } }),
  t({ slug: "tiff-sang-pdf", name: "TIFF sang PDF", description: "Chuyển ảnh TIFF sang PDF.", icon: "image-plus", categories: ["to-pdf"], status: "ready", component: "server-image", engine: "server", preset: { accept: ".tif,.tiff", to: "pdf" } }),
  t({ slug: "odt-sang-pdf", name: "OpenDocument sang PDF", description: "Chuyển ODT, ODS, ODP, ODG sang PDF.", icon: "file-text", categories: ["to-pdf"], status: "ready", component: "to-pdf", engine: "server", preset: { accept: ".odt,.ods,.odp,.odg" } }),
  t({ slug: "rtf-sang-pdf", name: "RTF sang PDF", description: "Chuyển văn bản RTF sang PDF.", icon: "file-text", categories: ["to-pdf"], status: "ready", component: "to-pdf", engine: "server", preset: { accept: ".rtf" } }),
  t({ slug: "van-ban-sang-pdf", name: "Văn bản sang PDF", description: "Chuyển file .txt hoặc đoạn văn bản sang PDF, hỗ trợ tiếng Việt.", icon: "type", categories: ["to-pdf"], status: "ready", component: "text-to-pdf", engine: "browser" }),
  t({ slug: "ps-sang-pdf", name: "PS sang PDF", description: "Chuyển PostScript (.ps, .eps) sang PDF.", icon: "file-code", categories: ["to-pdf"], status: "ready", component: "to-pdf", engine: "server", preset: { accept: ".ps,.eps" } }),
  t({ slug: "epub-sang-pdf", name: "EPUB sang PDF", description: "Chuyển sách điện tử sang PDF.", icon: "book", categories: ["to-pdf"], status: "planned" }),
  t({ slug: "markdown-sang-pdf", name: "Markdown sang PDF", description: "Chuyển Markdown sang PDF.", icon: "file-code", categories: ["to-pdf"], status: "planned" }),
  t({ slug: "publisher-sang-pdf", name: "Publisher sang PDF", description: "Chuyển file Publisher (.pub) sang PDF.", icon: "file-text", categories: ["to-pdf"], status: "planned" }),

  // ------------------------------------------------------------ Chuyển từ PDF
  t({ slug: "pdf-sang-jpg", name: "PDF sang JPG", description: "Xuất trang PDF thành ảnh JPG.", icon: "images", categories: ["from-pdf"], status: "ready", component: "pdf-to-images", engine: "browser", preset: { format: "jpg" } }),
  t({ slug: "pdf-sang-png", name: "PDF sang PNG", description: "Xuất trang PDF thành ảnh PNG.", icon: "images", categories: ["from-pdf"], status: "ready", component: "pdf-to-images", engine: "browser", preset: { format: "png" } }),
  t({ slug: "pdf-sang-van-ban", name: "PDF sang văn bản", description: "Trích văn bản ra file .txt.", icon: "file-text", categories: ["from-pdf"], status: "ready", component: "pdf-to-text", engine: "browser" }),
  t({ slug: "pdf-sang-word", name: "PDF sang Word", description: "Chuyển PDF sang DOCX để chỉnh sửa.", icon: "file-text", categories: ["popular", "from-pdf"], status: "ready", component: "pdf-to-word", engine: "server", keywords: "pdf to word docx doc chuyen doi chinh sua ocr scan" }),
  t({ slug: "pdf-sang-excel", name: "PDF sang Excel", description: "Lấy bảng trong PDF ra XLSX.", icon: "sheet", categories: ["from-pdf"], status: "planned" }),
  t({ slug: "pdf-sang-powerpoint", name: "PDF sang PowerPoint", description: "Chuyển trang PDF thành slide.", icon: "presentation", categories: ["from-pdf"], status: "planned" }),
  t({ slug: "pdf-sang-svg", name: "PDF sang SVG", description: "Xuất trang PDF thành ảnh vector SVG.", icon: "images", categories: ["from-pdf"], status: "ready", component: "pdf-to-svg", engine: "server" }),
  t({ slug: "pdf-sang-tiff", name: "PDF sang TIFF", description: "Xuất PDF thành ảnh TIFF nhiều trang.", icon: "images", categories: ["from-pdf"], status: "ready", component: "pdf-to-tiff", engine: "server" }),
  t({ slug: "pdf-sang-html", name: "PDF sang HTML", description: "Chuyển PDF thành trang web.", icon: "file-code", categories: ["from-pdf"], status: "planned" }),
  t({ slug: "pdf-sang-epub", name: "PDF sang EPUB", description: "Chuyển PDF thành sách điện tử.", icon: "book", categories: ["from-pdf"], status: "planned" }),

  // ------------------------------------------------------------ Hình ảnh
  t({ slug: "nen-anh", name: "Nén ảnh", description: "Giảm dung lượng JPG, PNG, WEBP, đổi kích thước nếu cần.", icon: "image-minus", categories: ["image"], status: "ready", component: "image-convert", engine: "browser", preset: { mode: "compress" }, keywords: "compress image" }),
  t({ slug: "webp-sang-jpg", name: "WEBP thành JPG", description: "Đổi ảnh WEBP sang JPG.", icon: "image", categories: ["image"], status: "ready", component: "image-convert", engine: "browser", preset: { mode: "convert", accept: ".webp", to: "jpg" } }),
  t({ slug: "webp-sang-png", name: "WEBP thành PNG", description: "Đổi ảnh WEBP sang PNG.", icon: "image", categories: ["image"], status: "ready", component: "image-convert", engine: "browser", preset: { mode: "convert", accept: ".webp", to: "png" } }),
  t({ slug: "svg-sang-jpg", name: "SVG thành JPG", description: "Đổi SVG sang JPG với kích thước tuỳ chọn.", icon: "image", categories: ["image"], status: "ready", component: "image-convert", engine: "browser", preset: { mode: "convert", accept: ".svg", to: "jpg" } }),
  t({ slug: "svg-sang-png", name: "SVG thành PNG", description: "Đổi SVG sang PNG nền trong suốt.", icon: "image", categories: ["image"], status: "ready", component: "image-convert", engine: "browser", preset: { mode: "convert", accept: ".svg", to: "png" } }),
  t({ slug: "heic-sang-jpg", name: "HEIC thành JPG", description: "Đổi ảnh iPhone HEIC sang JPG.", icon: "image", categories: ["image"], status: "ready", component: "server-image", engine: "server", preset: { accept: ".heic,.heif", to: "jpg" } }),
  t({ slug: "heic-sang-png", name: "HEIC thành PNG", description: "Đổi ảnh iPhone HEIC sang PNG.", icon: "image", categories: ["image"], status: "ready", component: "server-image", engine: "server", preset: { accept: ".heic,.heif", to: "png" } }),
];

export const OFFICE_ACCEPT = OFFICE;

export function getTool(slug: string) {
  return tools.find((x) => x.slug === slug) ?? null;
}

export function toolHref(x: ToolEntry) {
  return x.href ?? `/tools/${x.slug}`;
}

/** Công cụ đã chạy được và có trang /tools/[slug]. */
export const routableTools = tools.filter((x) => x.status === "ready" && !x.href);
