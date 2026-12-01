"use client";

import { CheckboxField, CrudForm, FormGrid, FormSection, SelectField, TextAreaField, TextField } from "../content/form-kit";
import { SlugField } from "../content/slug-field";
import { saveTemplate } from "./actions";
import { TemplateImagesField, type TemplateImageInput } from "./template-images-field";

export interface TemplateFormValues {
  id?: string;
  code: string;
  name: string;
  slug: string;
  categoryId: string;
  industry: string;
  stageLabel: string;
  summary: string;
  description: string;
  pages: string;
  features: string;
  priceFrom: string;
  priceStatus: "PROPOSED" | "APPROVED";
  customizationScope: string;
  deliveryNotes: string;
  previewNote: string;
  sourceLabel: string;
  sourceUrl: string;
  sourceNote: string;
  sourceProductRef: string;
  demoUrl: string;
  featured: boolean;
  images: TemplateImageInput[];
  seoTitle: string;
  seoDescription: string;
  sortOrder: number;
  isPublished: boolean;
}

export function TemplateForm({ values, categories, industries }: { values: TemplateFormValues; categories: { id: string; name: string }[]; industries: string[] }) {
  return (
    <CrudForm
      action={saveTemplate}
      submitLabel={values.isPublished ? "Lưu thay đổi" : "Xuất bản"}
      submitValue={values.isPublished ? "save" : "publish"}
      secondary={values.isPublished ? { label: "Chuyển về bản nháp", value: "draft" } : { label: "Lưu nháp", value: "draft" }}
      footer={
        <span className="text-sm text-muted-foreground">
          {values.isPublished ? "Đang hiển thị trên website." : "Bản nháp — chỉ xem được trong Admin."}
        </span>
      }
    >
      {values.id && <input type="hidden" name="id" value={values.id} />}

      <FormSection title="Thông tin chính" description="Mẫu do KDigital thiết kế — không ghi tên khách hàng thật.">
        <FormGrid>
          <TextField name="name" label="Tên mẫu" required defaultValue={values.name} maxLength={120} />
          <SlugField sourceName="name" defaultValue={values.slug} prefix="/templates/" lockAuto={!!values.id} />
          <SelectField
            name="categoryId"
            label="Danh mục"
            required
            defaultValue={values.categoryId}
            options={[{ value: "", label: categories.length ? "Chọn danh mục" : "Chưa có danh mục — tạo ở mục Danh mục mẫu" }, ...categories.map((c) => ({ value: c.id, label: c.name }))]}
          />
          <TextField name="industry" label="Ngành nghề" required defaultValue={values.industry} list="template-industries" maxLength={120} hint="Dùng cho bộ lọc ngành; chọn ngành có sẵn để gom nhóm." />
        </FormGrid>
        <datalist id="template-industries">
          {industries.map((i) => <option key={i} value={i} />)}
        </datalist>
        <TextField name="summary" label="Tóm tắt" required defaultValue={values.summary} maxLength={300} hint="Hiện dưới tên mẫu ở trang chi tiết và trong kết quả tìm kiếm." />
        <TextAreaField name="description" label="Mô tả chi tiết" required defaultValue={values.description} rows={4} maxLength={3000} hint="Nếu giống tóm tắt, trang chi tiết chỉ hiện một lần." />
        <FormGrid>
          <TextField name="stageLabel" label="Nhãn trạng thái mẫu" defaultValue={values.stageLabel} maxLength={60} hint="Ví dụ: Website mẫu hoàn thiện, Mẫu đang phát triển." />
          <TextField name="code" label="Mã mẫu" defaultValue={values.code} maxLength={24} hint="Mã nội bộ duy nhất, ví dụ KD-BIZ-01." />
        </FormGrid>
      </FormSection>

      <FormSection title="Nội dung mẫu" description="Mỗi dòng một mục. Hiển thị ở phần “Mẫu gồm những gì”.">
        <FormGrid>
          <TextAreaField name="features" label="Tính năng" defaultValue={values.features} rows={6} />
          <TextAreaField name="pages" label="Các trang trong mẫu" defaultValue={values.pages} rows={6} />
        </FormGrid>
        <TextAreaField name="customizationScope" label="Có thể tùy chỉnh" defaultValue={values.customizationScope} rows={4} />
      </FormSection>

      <FormSection title="Hình ảnh" description="Ảnh đại diện desktop dùng cho thẻ mẫu và ảnh chia sẻ. Ảnh “Trang / khối” tạo thành gallery; ảnh “Toàn trang” để cuộn xem trong trình xem demo.">
        <TemplateImagesField name="images" defaultValue={values.images} />
      </FormSection>

      <FormSection title="Giá và demo">
        <FormGrid>
          <TextField name="priceFrom" label="Giá triển khai từ (VND)" inputMode="numeric" defaultValue={values.priceFrom} hint="Để trống: hiển thị “Báo giá theo phạm vi”." />
          <SelectField name="priceStatus" label="Trạng thái giá" defaultValue={values.priceStatus} options={[{ value: "PROPOSED", label: "Giá đề xuất / tham khảo" }, { value: "APPROVED", label: "Đã xác nhận" }]} />
        </FormGrid>
        <TextAreaField name="deliveryNotes" label="Ghi chú chi phí và bàn giao" defaultValue={values.deliveryNotes} rows={3} />
        <TextField name="demoUrl" label="Link demo" defaultValue={values.demoUrl} placeholder="https://…" hint="Website demo được nhúng trong trình xem demo (một số website chặn nhúng; khi đó có nút mở tab mới). Để trống: trình xem hiển thị ảnh chụp toàn trang." />
      </FormSection>

      <FormSection title="Ghi chú bản xem trước" description="Nói rõ dữ liệu minh hoạ, giới hạn chức năng và nguồn ảnh tham khảo.">
        <TextAreaField name="previewNote" label="Ghi chú" defaultValue={values.previewNote} rows={3} />
        <FormGrid>
          <TextField name="sourceLabel" label="Tên nguồn tham khảo" defaultValue={values.sourceLabel} maxLength={80} />
          <TextField name="sourceUrl" label="Link nguồn" defaultValue={values.sourceUrl} placeholder="https://" />
        </FormGrid>
        <TextAreaField name="sourceNote" label="Ghi chú nguồn ảnh" defaultValue={values.sourceNote} rows={2} maxLength={600} />
        <TextField name="sourceProductRef" label="Mã tham chiếu sản phẩm" defaultValue={values.sourceProductRef} maxLength={80} hint="Chỉ dùng nội bộ." />
      </FormSection>

      <FormSection title="SEO" description="Để trống để dùng tên mẫu và tóm tắt.">
        <TextField name="seoTitle" label="Tiêu đề SEO" defaultValue={values.seoTitle} maxLength={120} />
        <TextAreaField name="seoDescription" label="Mô tả SEO" defaultValue={values.seoDescription} rows={2} maxLength={300} />
      </FormSection>

      <FormSection title="Hiển thị">
        <FormGrid>
          <TextField name="sortOrder" label="Thứ tự" type="number" min={0} max={999} defaultValue={values.sortOrder} hint="Số nhỏ hiển thị trước." />
        </FormGrid>
        <CheckboxField name="featured" label="Nổi bật ở trang chủ" defaultChecked={values.featured} />
      </FormSection>
    </CrudForm>
  );
}
