"use client";

import * as React from "react";
import { Pencil, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { CheckboxField, CrudForm, FormGrid, SelectField, TextAreaField, TextField } from "../content/form-kit";
import { savePricingPackage } from "./actions";

export interface PricingValues {
  id: string;
  key: string;
  group: "WEBSITE" | "TRAFFIC";
  name: string;
  audience: string;
  priceFrom: number | null;
  priceSuffix: string | null;
  features: string[];
  highlighted: boolean;
  sortOrder: number;
  isPublished: boolean;
}

export function PricingDialog({ value, group }: { value?: PricingValues; group?: "WEBSITE" | "TRAFFIC" }) {
  const [open, setOpen] = React.useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {value ? (
          <Button variant="ghost" size="sm" aria-label={`Sửa ${value.name}`}>
            <Pencil aria-hidden />
            Sửa
          </Button>
        ) : (
          <Button size="sm" variant="secondary">
            <Plus aria-hidden />
            Thêm gói
          </Button>
        )}
      </DialogTrigger>
      <DialogContent title={value ? `Sửa gói “${value.name}”` : "Thêm gói giá"} className="max-w-xl">
        <CrudForm action={savePricingPackage} onSuccess={() => setOpen(false)} submitLabel={value ? "Lưu" : "Tạo gói"} className="gap-4">
          {value && <input type="hidden" name="id" value={value.id} />}
          <FormGrid>
            <TextField name="name" label="Tên gói" required defaultValue={value?.name} />
            <TextField
              name="key"
              label="Mã gói"
              required
              defaultValue={value?.key}
              readOnly={!!value}
              hint={value ? "Không đổi được sau khi tạo." : "Dùng trong đường dẫn ?package=, ví dụ business"}
            />
          </FormGrid>
          <SelectField
            name="group"
            label="Nhóm"
            defaultValue={value?.group ?? group ?? "WEBSITE"}
            options={[
              { value: "WEBSITE", label: "Thiết kế website (/pricing)" },
              { value: "TRAFFIC", label: "Traffic User (/traffic/pricing)" },
            ]}
          />
          <TextField name="audience" label="Phù hợp với" required defaultValue={value?.audience} />
          <FormGrid>
            <TextField name="priceFrom" label="Giá từ (VND)" inputMode="numeric" defaultValue={value?.priceFrom?.toString() ?? ""} hint="Để trống nếu chưa công bố giá." />
            <TextField name="priceSuffix" label="Đơn vị sau giá" defaultValue={value?.priceSuffix ?? ""} placeholder="/tháng" />
          </FormGrid>
          <TextAreaField name="features" label="Tính năng" hint="Mỗi dòng một tính năng." defaultValue={value?.features.join("\n")} rows={5} />
          <FormGrid>
            <TextField name="sortOrder" label="Thứ tự" type="number" min={0} max={999} defaultValue={value?.sortOrder ?? 0} />
          </FormGrid>
          <CheckboxField name="highlighted" label="Gói đề xuất (nổi bật)" defaultChecked={value?.highlighted} />
          <CheckboxField name="isPublished" label="Hiển thị trên website" defaultChecked={value?.isPublished ?? true} />
        </CrudForm>
      </DialogContent>
    </Dialog>
  );
}
