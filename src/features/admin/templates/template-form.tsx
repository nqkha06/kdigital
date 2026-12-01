"use client";

import { CheckboxField, CrudForm, FormGrid, FormSection, SelectField, TextAreaField, TextField } from "../content/form-kit";
import { SlugField } from "../content/slug-field";
import { GalleryField } from "../media/media-picker";
import { saveTemplate } from "./actions";

export interface TemplateFormValues {
  id?: string;
  code: string;
  name: string;
  slug: string;
  categoryId: string;
  industry: string;
  summary: string;
  description: string;
  layout: string;
  accent: string;
  pages: string;
  features: string;
  priceFrom: string;
  priceStatus: "PROPOSED" | "APPROVED";
  customizationScope: string;
  deliveryNotes: string;
  sourceProductRef: string;
  demoUrl: string;
  featured: boolean;
  images: { url: string; alt: string }[];
  seoTitle: string;
  seoDescription: string;
  sortOrder: number;
  isPublished: boolean;
}

const layoutOptions = [
  { value: "editorial", label: "Hình ảnh lớn (doanh nghiệp, studio)" },
  { value: "storefront", label: "Cửa hàng (danh mục sản phẩm)" },
  { value: "booking", label: "Đặt lịch (dịch vụ, phòng khám)" },
  { value: "product", label: "Landing page sản phẩm" },
];

export function TemplateForm({ values, categories }: { values: TemplateFormValues; categories: { id: string; name: string }[] }) {
  return (
    <CrudForm action={saveTemplate} submitLabel={values.id ? "Lưu thay đổi" : "Tạo website mẫu"}>
      {values.id && <input type="hidden" name="id" value={values.id} />}

      <FormSection title="Thông tin chính" description="Mẫu do KDigital thiết kế — không ghi tên khách hàng thật.">
        <FormGrid>
          <TextField name="name" label="Tên mẫu" required defaultValue={values.name} />
          <SlugField sourceName="name" defaultValue={values.slug} prefix="/templates/" lockAuto={!!values.id} />
          <SelectField
            name="categoryId"
            label="Danh mục"
            required
            defaultValue={values.categoryId}
            options={[{ value: "", label: categories.length ? "Chọn danh mục" : "Chưa có danh mục — tạo ở mục Danh mục mẫu" }, ...categories.map((c) => ({ value: c.id, label: c.name }))]}
          />
          <TextField name="industry" label="Ngành" required defaultValue={values.industry} />
        </FormGrid>
        <TextField name="summary" label="Tóm tắt (thẻ danh sách)" required defaultValue={values.summary} maxLength={300} />
        <TextAreaField name="description" label="Mô tả chi tiết" required defaultValue={values.description} rows={4} />
        <FormGrid>
          <TextAreaField name="pages" label="Các trang trong mẫu" hint="Mỗi dòng một trang." defaultValue={values.pages} rows={5} />
          <TextAreaField name="features" label="Tính năng chính" hint="Mỗi dòng một tính năng." defaultValue={values.features} rows={5} />
        </FormGrid>
        <FormGrid>
          <TextField name="code" label="Mã mẫu" defaultValue={values.code} hint="Mã nội bộ duy nhất, ví dụ KD-BIZ-01." />
          <TextField name="priceFrom" label="Giá từ (VND)" inputMode="numeric" defaultValue={values.priceFrom} hint="Để trống: hiển thị “Báo giá theo yêu cầu”." />
          <TextField name="demoUrl" label="Link demo" type="url" defaultValue={values.demoUrl} placeholder="https://" />
        </FormGrid>
        <SelectField name="priceStatus" label="Trạng thái giá" defaultValue={values.priceStatus} options={[{ value: "PROPOSED", label: "Giá đề xuất / tham khảo" }, { value: "APPROVED", label: "Đã xác nhận" }]} />
        <TextAreaField name="customizationScope" label="Phạm vi tùy chỉnh bao gồm" hint="Mỗi dòng một hạng mục." defaultValue={values.customizationScope} rows={4} />
        <TextAreaField name="deliveryNotes" label="Ghi chú chi phí và bàn giao" defaultValue={values.deliveryNotes} rows={4} />
        <TextField name="sourceProductRef" label="Mã tham chiếu sản phẩm" defaultValue={values.sourceProductRef} hint="Chỉ là tham chiếu; không kết nối source sản phẩm." />
      </FormSection>

      <FormSection title="Hình ảnh" description="Ảnh đầu tiên làm ảnh đại diện. Khi chưa có ảnh, website hiển thị sơ đồ bố cục theo kiểu và màu nhấn dưới đây.">
        <GalleryField name="images" label="Ảnh chụp giao diện" defaultValue={values.images} />
        <FormGrid>
          <SelectField name="layout" label="Kiểu sơ đồ bố cục" defaultValue={values.layout} options={layoutOptions} />
          <TextField name="accent" label="Màu nhấn" type="color" defaultValue={values.accent} className="[&_input]:h-11 [&_input]:p-1" />
        </FormGrid>
      </FormSection>

      <FormSection title="SEO" description="Để trống để dùng tên và tóm tắt.">
        <TextField name="seoTitle" label="Tiêu đề SEO" defaultValue={values.seoTitle} maxLength={120} />
        <TextAreaField name="seoDescription" label="Mô tả SEO" defaultValue={values.seoDescription} rows={2} maxLength={300} />
      </FormSection>

      <FormSection title="Hiển thị">
        <FormGrid>
          <TextField name="sortOrder" label="Thứ tự" type="number" min={0} max={999} defaultValue={values.sortOrder} />
        </FormGrid>
        <CheckboxField name="featured" label="Nổi bật ở trang chủ" defaultChecked={values.featured} />
        <CheckboxField name="isPublished" label="Hiển thị trên website" defaultChecked={values.isPublished} />
      </FormSection>
    </CrudForm>
  );
}
