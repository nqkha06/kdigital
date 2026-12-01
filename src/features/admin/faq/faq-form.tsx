"use client";

import { CheckboxField, CrudForm, FormSection, TextAreaField, TextField } from "../content/form-kit";
import { saveFaq } from "./actions";

export type FaqValues = { id?: string; key: string; question: string; answer: string; sortOrder: number; isPublished: boolean };

export function FaqForm({ values }: { values: FaqValues }) {
  return <CrudForm action={saveFaq} submitLabel={values.id ? "Lưu thay đổi" : "Tạo câu hỏi"}>
    {values.id && <input type="hidden" name="id" value={values.id} />}
    <FormSection title="Nội dung FAQ" description="Chỉ trả lời theo chính sách và phạm vi dịch vụ đã được xác nhận.">
      <TextField name="key" label="Mã duy nhất" required defaultValue={values.key} />
      <TextField name="question" label="Câu hỏi" required defaultValue={values.question} />
      <TextAreaField name="answer" label="Câu trả lời" required defaultValue={values.answer} rows={6} />
      <TextField name="sortOrder" label="Thứ tự" type="number" min={0} max={999} defaultValue={values.sortOrder} />
      <CheckboxField name="isPublished" label="Hiển thị trên trang chủ" defaultChecked={values.isPublished} />
    </FormSection>
  </CrudForm>;
}
