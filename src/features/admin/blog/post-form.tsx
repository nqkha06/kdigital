"use client";

import type { JSONContent } from "@tiptap/react";

import { CrudForm, FormSection, SelectField, TextAreaField, TextField } from "../content/form-kit";
import { SlugField } from "../content/slug-field";
import { ImageField } from "../media/media-picker";
import { savePost } from "./actions";
import { RichTextEditor } from "./rich-text-editor";

export interface PostFormValues {
  id?: string;
  title: string;
  slug: string;
  excerpt: string;
  categoryId: string;
  content: JSONContent | null;
  coverUrl: string;
  coverAlt: string;
  canonicalUrl: string;
  status: "DRAFT" | "PUBLISHED";
  publishedAt: string;
  seoTitle: string;
  seoDescription: string;
}

export function PostForm({ values, categories }: { values: PostFormValues; categories: { id: string; name: string }[] }) {
  return (
    <CrudForm action={savePost} submitLabel={values.id ? "Lưu bài viết" : "Tạo bài viết"}>
      {values.id && <input type="hidden" name="id" value={values.id} />}
      <div className="grid gap-6 lg:grid-cols-[1fr_300px]">
        <div className="flex min-w-0 flex-col gap-5">
          <TextField name="title" label="Tiêu đề" required defaultValue={values.title} className="[&_input]:h-12 [&_input]:text-lg" />
          <TextAreaField name="excerpt" label="Tóm tắt" required hint="Hiển thị ở danh sách bài viết và mô tả mặc định khi chia sẻ." defaultValue={values.excerpt} rows={2} maxLength={400} />
          <RichTextEditor name="content" label="Nội dung" defaultValue={values.content} />
        </div>
        <div className="flex flex-col gap-5">
          <FormSection title="Xuất bản" stacked>
            <SelectField
              name="status"
              label="Trạng thái"
              defaultValue={values.status}
              options={[
                { value: "DRAFT", label: "Bản nháp" },
                { value: "PUBLISHED", label: "Đã xuất bản" },
              ]}
            />
            <TextField name="publishedAt" label="Ngày đăng" type="date" defaultValue={values.publishedAt} hint="Để trống: lấy ngày xuất bản." />
            <SlugField sourceName="title" defaultValue={values.slug} prefix="/blog/" lockAuto={!!values.id} />
            <SelectField name="categoryId" label="Danh mục" defaultValue={values.categoryId} options={[{ value: "", label: "Không có danh mục" }, ...categories.map((c) => ({ value: c.id, label: c.name }))]} />
            <ImageField name="coverUrl" label="Ảnh bìa" defaultValue={values.coverUrl} />
            <TextField name="coverAlt" label="Mô tả ảnh bìa (alt)" defaultValue={values.coverAlt} maxLength={200} hint="Để trống: dùng tiêu đề bài." />
          </FormSection>
          <FormSection title="SEO" stacked>
            <TextField name="seoTitle" label="Tiêu đề SEO" defaultValue={values.seoTitle} maxLength={120} />
            <TextAreaField name="seoDescription" label="Mô tả SEO" defaultValue={values.seoDescription} rows={3} maxLength={300} />
            <TextField name="canonicalUrl" label="URL chuẩn (canonical)" defaultValue={values.canonicalUrl} maxLength={500} hint="Chỉ điền khi bài đăng lại từ nguồn khác." />
          </FormSection>
        </div>
      </div>
    </CrudForm>
  );
}
