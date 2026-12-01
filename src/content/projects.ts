/**
 * Dự án thực tế đã được khách hàng đồng ý công khai.
 * Chỉ thêm dự án thật — không dùng dữ liệu minh hoạ ở đây. Phase 3 chuyển sang bảng Project.
 */
export interface ProjectSummary {
  slug: string;
  name: string;
  client: string;
  summary: string;
  services: string[];
  coverImage: string;
  liveUrl: string | null;
  year: number;
  requirements: string;
  solution: string;
  results: string[];
  tech: string[];
  /** Ảnh trong /public hoặc URL R2. */
  gallery: { src: string; alt: string }[];
}

export const projects: ProjectSummary[] = [];

export function getProject(slug: string) {
  return projects.find((p) => p.slug === slug) ?? null;
}
