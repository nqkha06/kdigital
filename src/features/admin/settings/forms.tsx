"use client";

import { CheckboxField, CrudForm, FormGrid, FormSection, TextAreaField, TextField } from "../content/form-kit";
import { saveSeoSettings, saveSiteSettings } from "./actions";

type Nullable<T> = { [K in keyof T]: T[K] | null };

export function SiteSettingsForm({
  contact,
  announcement,
  social,
}: {
  contact: Nullable<{ email: string; phone: string; zalo: string; address: string; workingHours: string }>;
  announcement: { enabled: boolean; message: string; href: string | null; linkLabel: string | null };
  social: Nullable<{ facebook: string; linkedin: string; github: string }>;
}) {
  return (
    <CrudForm action={saveSiteSettings} submitLabel="Lưu cài đặt">
      <FormSection title="Thông tin liên hệ" description="Hiển thị ở footer, trang Liên hệ và dữ liệu có cấu trúc. Để trống để ẩn.">
        <FormGrid>
          <TextField name="contact.email" label="Email" type="email" defaultValue={contact.email ?? ""} />
          <TextField name="contact.phone" label="Số điện thoại" type="tel" defaultValue={contact.phone ?? ""} />
          <TextField name="contact.zalo" label="Zalo" type="tel" defaultValue={contact.zalo ?? ""} />
          <TextField name="contact.workingHours" label="Giờ làm việc" defaultValue={contact.workingHours ?? ""} placeholder="Thứ 2 – Thứ 6, 8:30 – 17:30" />
        </FormGrid>
        <TextField name="contact.address" label="Địa chỉ" defaultValue={contact.address ?? ""} />
      </FormSection>

      <FormSection title="Thanh thông báo" description="Dòng thông báo trên cùng mọi trang công khai, dùng khi có chương trình.">
        <CheckboxField name="announcement.enabled" label="Hiển thị thanh thông báo" defaultChecked={announcement.enabled} />
        <TextField name="announcement.message" label="Nội dung" defaultValue={announcement.message} maxLength={200} />
        <FormGrid>
          <TextField name="announcement.linkLabel" label="Chữ trên liên kết" defaultValue={announcement.linkLabel ?? ""} placeholder="Xem chi tiết" />
          <TextField name="announcement.href" label="Đường dẫn" defaultValue={announcement.href ?? ""} placeholder="/pricing hoặc https://…" />
        </FormGrid>
      </FormSection>

      <FormSection title="Mạng xã hội" description="Hiển thị ở footer khi có.">
        <TextField name="social.facebook" label="Facebook" type="url" defaultValue={social.facebook ?? ""} placeholder="https://facebook.com/…" />
        <TextField name="social.linkedin" label="LinkedIn" type="url" defaultValue={social.linkedin ?? ""} />
        <TextField name="social.github" label="GitHub" type="url" defaultValue={social.github ?? ""} />
      </FormSection>
    </CrudForm>
  );
}

export function SeoSettingsForm({
  seo,
}: {
  seo: { siteTitle: string; defaultDescription: string; ogImageUrl: string | null; allowIndexing: boolean; googleVerification: string | null };
}) {
  return (
    <CrudForm action={saveSeoSettings} submitLabel="Lưu cài đặt SEO">
      <FormSection title="Mặc định toàn trang" description="Dùng khi trang không có tiêu đề/mô tả riêng. Mỗi dịch vụ, mẫu, dự án, bài viết có ô SEO riêng.">
        <TextField name="seo.siteTitle" label="Tiêu đề trang chủ" required defaultValue={seo.siteTitle} maxLength={120} />
        <TextAreaField name="seo.defaultDescription" label="Mô tả mặc định" defaultValue={seo.defaultDescription} rows={3} maxLength={300} hint="Khoảng 140–160 ký tự là vừa." />
        <TextField name="seo.ogImageUrl" label="Ảnh chia sẻ mặc định (Open Graph)" defaultValue={seo.ogImageUrl ?? ""} placeholder="https://… hoặc /media/…" hint="Kích thước khuyến nghị 1200×630." />
      </FormSection>
      <FormSection title="Công cụ tìm kiếm">
        <CheckboxField
          name="seo.allowIndexing"
          label="Cho phép công cụ tìm kiếm lập chỉ mục"
          hint="Tắt khi website đang chạy thử để Google không index."
          defaultChecked={seo.allowIndexing}
        />
        <TextField name="seo.googleVerification" label="Mã xác minh Google Search Console" defaultValue={seo.googleVerification ?? ""} hint="Chỉ phần nội dung của thẻ meta google-site-verification." />
      </FormSection>
    </CrudForm>
  );
}
