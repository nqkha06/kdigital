/**
 * Website mẫu có bản demo dựng sẵn trong mã nguồn (route /demo/[slug]).
 * Ảnh chụp toàn trang nằm ở public/showcase/<slug>.jpg — tạo lại bằng `node scripts/capture-showcase.mjs`
 * sau khi sửa demo. Kích thước ở đây phải khớp với ảnh.
 */
export const showcase: Record<string, { image: string; mobile: string; width: number; height: number; brand: string }> = {
  "phong-kham-nha-khoa": { image: "/showcase/phong-kham-nha-khoa.jpg", mobile: "/showcase/mobile/phong-kham-nha-khoa.webp", width: 1440, height: 2029, brand: "Nha khoa An Tâm" },
  "ra-mat-ung-dung": { image: "/showcase/ra-mat-ung-dung.jpg", mobile: "/showcase/mobile/ra-mat-ung-dung.webp", width: 1440, height: 2251, brand: "Sổ Kho" },
};

export const demoSlugs = Object.keys(showcase);

/** Link demo hiệu lực: link nhập trong Admin, nếu trống thì dùng bản demo dựng sẵn (nếu có). */
export function demoHref(template: { slug: string; demoUrl: string | null }) {
  return template.demoUrl || (template.slug in showcase ? `/demo/${template.slug}` : null);
}
