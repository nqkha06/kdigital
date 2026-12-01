"use client";

import { serviceIconKeys } from "@/lib/service-icons";
import { CheckboxField, CrudForm, FormGrid, FormSection, SelectField, TextAreaField, TextField } from "../content/form-kit";
import { SlugField } from "../content/slug-field";
import { saveService } from "./actions";

export interface ServiceFormValues {
  id?: string;
  name: string;
  slug: string;
  short: string;
  description: string;
  priceFrom: string;
  priceStatus: "PROPOSED" | "APPROVED";
  priceNote: string;
  deliverables: string;
  icon: string;
  tone: string;
  headline: string;
  intro: string;
  features: string;
  audiences: string;
  tech: string;
  faqs: string;
  seoTitle: string;
  seoDescription: string;
  sortOrder: number;
  isPublished: boolean;
}

export const toneOptions = [
  { value: "blue", label: "Xanh dương" },
  { value: "teal", label: "Xanh ngọc" },
  { value: "amber", label: "Vàng hổ phách" },
  { value: "violet", label: "Tím" },
  { value: "coral", label: "Đỏ san hô" },
];

export function ServiceForm({ values }: { values: ServiceFormValues }) {
  return (
    <CrudForm action={saveService} submitLabel={values.id ? "Lưu thay đổi" : "Tạo dịch vụ"}>
      {values.id && <input type="hidden" name="id" value={values.id} />}

      <FormSection title="Thông tin chính" description="Hiển thị ở trang chủ, menu và trang danh sách dịch vụ.">
        <FormGrid>
          <TextField name="name" label="Tên dịch vụ" required defaultValue={values.name} />
          <SlugField sourceName="name" defaultValue={values.slug} prefix="/services/" lockAuto={!!values.id} />
        </FormGrid>
        <TextField name="short" label="Mô tả ngắn (menu)" required defaultValue={values.short} />
        <TextAreaField name="description" label="Mô tả" required defaultValue={values.description} rows={3} />
        <FormGrid>
          <TextField name="priceFrom" label="Giá khởi điểm (VND)" inputMode="numeric" defaultValue={values.priceFrom} hint="Để trống khi cần báo giá theo phạm vi." />
          <SelectField name="priceStatus" label="Trạng thái giá" defaultValue={values.priceStatus} options={[{ value: "PROPOSED", label: "Giá đề xuất / tham khảo" }, { value: "APPROVED", label: "Đã xác nhận" }]} />
        </FormGrid>
        <TextField name="priceNote" label="Điều kiện áp dụng giá" defaultValue={values.priceNote} hint="Ghi rõ phạm vi tối thiểu nếu công bố giá từ." />
        <TextAreaField name="deliverables" label="Bạn nhận được" hint="Mỗi dòng một mục, tối đa 8." defaultValue={values.deliverables} rows={3} />
        <FormGrid>
          <SelectField name="icon" label="Icon" defaultValue={values.icon} options={serviceIconKeys.map((k) => ({ value: k, label: k }))} />
          <SelectField name="tone" label="Màu nhận diện" defaultValue={values.tone} options={toneOptions} />
        </FormGrid>
      </FormSection>

      <FormSection title="Trang chi tiết" description='Đánh dấu phần nhấn của tiêu đề bằng *dấu sao*, ví dụ: Website *bán hàng*.'>
        <TextField name="headline" label="Tiêu đề trang" required defaultValue={values.headline} />
        <TextAreaField name="intro" label="Đoạn giới thiệu" required defaultValue={values.intro} rows={4} />
        <TextAreaField name="features" label="Tính năng" hint='Mỗi dòng: Tiêu đề | Nội dung' defaultValue={values.features} rows={6} />
        <TextAreaField name="audiences" label="Phù hợp với" hint='Mỗi dòng: Đối tượng | Mô tả' defaultValue={values.audiences} rows={4} />
        <TextAreaField name="tech" label="Công nghệ" hint="Mỗi dòng một công nghệ." defaultValue={values.tech} rows={3} />
        <TextAreaField name="faqs" label="Câu hỏi thường gặp" hint='Mỗi dòng: Câu hỏi | Trả lời' defaultValue={values.faqs} rows={5} />
      </FormSection>

      <FormSection title="SEO" description="Để trống để dùng tên và mô tả dịch vụ.">
        <TextField name="seoTitle" label="Tiêu đề SEO" defaultValue={values.seoTitle} maxLength={120} />
        <TextAreaField name="seoDescription" label="Mô tả SEO" defaultValue={values.seoDescription} rows={2} maxLength={300} />
      </FormSection>

      <FormSection title="Hiển thị">
        <FormGrid>
          <TextField name="sortOrder" label="Thứ tự" type="number" min={0} max={999} defaultValue={values.sortOrder} hint="Số nhỏ hiển thị trước." />
        </FormGrid>
        <CheckboxField name="isPublished" label="Hiển thị trên website" defaultChecked={values.isPublished} />
      </FormSection>
    </CrudForm>
  );
}
