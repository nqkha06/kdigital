import { permanentRedirect } from "next/navigation";

/** Đường dẫn cũ của bản trưng bày, nay đã chuyển vào kho website mẫu. */
export default function TangNangStudioOldPage() {
  permanentRedirect("/templates/tang-nang-studio");
}
