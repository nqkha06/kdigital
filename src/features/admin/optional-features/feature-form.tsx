"use client";

import { CheckboxField, CrudForm, FormGrid, FormSection, SelectField, TextField } from "../content/form-kit";
import { saveOptionalFeature } from "./actions";

export type FeatureValues = { id?: string; key: string; name: string; description: string; priceType: "FIXED" | "FROM" | "QUOTE"; price: string; priceStatus: "PROPOSED" | "APPROVED"; sortOrder: number; isActive: boolean };

export function FeatureForm({ values }: { values: FeatureValues }) {
  return <CrudForm action={saveOptionalFeature} submitLabel={values.id ? "Lưu thay đổi" : "Tạo tính năng"}>
    {values.id && <input type="hidden" name="id" value={values.id} />}
    <FormSection title="Tính năng bổ sung" description="Chỉ công bố giá khi phạm vi đủ rõ để áp dụng thống nhất.">
      <FormGrid>
        <TextField name="key" label="Mã duy nhất" required defaultValue={values.key} />
        <TextField name="name" label="Tên hiển thị" required defaultValue={values.name} />
      </FormGrid>
      <TextField name="description" label="Mô tả phạm vi" required defaultValue={values.description} />
      <FormGrid>
        <SelectField name="priceType" label="Cách báo giá" defaultValue={values.priceType} options={[{ value: "QUOTE", label: "Cần tư vấn" }, { value: "FROM", label: "Giá từ" }, { value: "FIXED", label: "Giá cố định" }]} />
        <TextField name="price" label="Giá (VND)" inputMode="numeric" defaultValue={values.price} hint="Để trống nếu chọn Cần tư vấn." />
      </FormGrid>
      <SelectField name="priceStatus" label="Trạng thái giá" defaultValue={values.priceStatus} options={[{ value: "PROPOSED", label: "Đề xuất / tham khảo" }, { value: "APPROVED", label: "Đã xác nhận" }]} />
      <TextField name="sortOrder" label="Thứ tự" type="number" min={0} max={999} defaultValue={values.sortOrder} />
      <CheckboxField name="isActive" label="Hiển thị trong form báo giá" defaultChecked={values.isActive} />
    </FormSection>
  </CrudForm>;
}
