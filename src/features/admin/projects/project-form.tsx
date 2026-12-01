"use client";

import { CheckboxField, CrudForm, FormGrid, FormSection, TextAreaField, TextField } from "../content/form-kit";
import { SlugField } from "../content/slug-field";
import { GalleryField, ImageField } from "../media/media-picker";
import { saveProject } from "./actions";

export interface ProjectFormValues {
  id?: string;
  name: string;
  slug: string;
  client: string;
  summary: string;
  services: string;
  coverUrl: string;
  liveUrl: string;
  year: number;
  requirements: string;
  solution: string;
  results: string;
  tech: string;
  images: { url: string; alt: string }[];
  seoTitle: string;
  seoDescription: string;
  sortOrder: number;
  isPublished: boolean;
}

export function ProjectForm({ values }: { values: ProjectFormValues }) {
  return (
    <CrudForm action={saveProject} submitLabel={values.id ? "Lưu thay đổi" : "Tạo dự án"}>
      {values.id && <input type="hidden" name="id" value={values.id} />}

      <FormSection title="Thông tin dự án" description="Chỉ đăng dự án đã được khách hàng đồng ý công khai.">
        <FormGrid>
          <TextField name="name" label="Tên dự án" required defaultValue={values.name} />
          <SlugField sourceName="name" defaultValue={values.slug} prefix="/projects/" lockAuto={!!values.id} />
          <TextField name="client" label="Khách hàng" required defaultValue={values.client} />
          <TextField name="year" label="Năm" type="number" min={2000} max={2100} required defaultValue={values.year} />
        </FormGrid>
        <TextAreaField name="summary" label="Tóm tắt" required defaultValue={values.summary} rows={2} maxLength={400} />
        <FormGrid>
          <TextAreaField name="services" label="Dịch vụ đã cung cấp" hint="Mỗi dòng một dịch vụ." defaultValue={values.services} rows={3} />
          <TextAreaField name="tech" label="Công nghệ" hint="Mỗi dòng một công nghệ." defaultValue={values.tech} rows={3} />
        </FormGrid>
        <TextField name="liveUrl" label="Website thực tế" type="url" defaultValue={values.liveUrl} placeholder="https://" />
      </FormSection>

      <FormSection title="Nội dung case study">
        <TextAreaField name="requirements" label="Yêu cầu" required defaultValue={values.requirements} rows={4} />
        <TextAreaField name="solution" label="Giải pháp" required defaultValue={values.solution} rows={5} />
        <TextAreaField name="results" label="Kết quả" hint="Mỗi dòng một kết quả. Chỉ ghi số liệu có thể kiểm chứng." defaultValue={values.results} rows={4} />
      </FormSection>

      <FormSection title="Hình ảnh">
        <ImageField name="coverUrl" label="Ảnh bìa" defaultValue={values.coverUrl} />
        <GalleryField name="images" label="Thư viện ảnh" defaultValue={values.images} />
      </FormSection>

      <FormSection title="SEO" description="Để trống để dùng tên và tóm tắt.">
        <TextField name="seoTitle" label="Tiêu đề SEO" defaultValue={values.seoTitle} maxLength={120} />
        <TextAreaField name="seoDescription" label="Mô tả SEO" defaultValue={values.seoDescription} rows={2} maxLength={300} />
      </FormSection>

      <FormSection title="Hiển thị">
        <FormGrid>
          <TextField name="sortOrder" label="Thứ tự" type="number" min={0} max={999} defaultValue={values.sortOrder} />
        </FormGrid>
        <CheckboxField name="isPublished" label="Hiển thị trên website" hint="Chỉ bật khi đã có sự đồng ý của khách hàng." defaultChecked={values.isPublished} />
      </FormSection>
    </CrudForm>
  );
}
