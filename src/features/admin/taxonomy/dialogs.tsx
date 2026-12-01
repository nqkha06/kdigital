"use client";

import * as React from "react";
import { Pencil, Plus } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTrigger } from "@/components/ui/dialog";
import { CrudForm, FormGrid, SelectField, TextAreaField, TextField } from "../content/form-kit";
import { SlugField } from "../content/slug-field";
import { toneOptions } from "../services/service-form";
import { saveBlogCategory, saveTemplateCategory } from "./actions";

function Trigger({ edit, label }: { edit: boolean; label: string }) {
  return edit ? (
    <Button variant="ghost" size="sm" aria-label={`Sửa ${label}`}>
      <Pencil aria-hidden />
      Sửa
    </Button>
  ) : (
    <Button size="sm">
      <Plus aria-hidden />
      {label}
    </Button>
  );
}

export function TemplateCategoryDialog({ value }: { value?: { id: string; name: string; slug: string; sortOrder: number } }) {
  const [open, setOpen] = React.useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Trigger edit={!!value} label={value?.name ?? "Thêm danh mục"} />
      </DialogTrigger>
      <DialogContent title={value ? `Sửa “${value.name}”` : "Thêm danh mục mẫu"}>
        <CrudForm action={saveTemplateCategory} onSuccess={() => setOpen(false)} submitLabel={value ? "Lưu" : "Tạo danh mục"} className="gap-4">
          {value && <input type="hidden" name="id" value={value.id} />}
          <TextField name="name" label="Tên danh mục" required defaultValue={value?.name} />
          <FormGrid>
            <SlugField sourceName="name" defaultValue={value?.slug ?? ""} prefix="" lockAuto={!!value} />
            <TextField name="sortOrder" label="Thứ tự" type="number" min={0} max={999} defaultValue={value?.sortOrder ?? 0} />
          </FormGrid>
        </CrudForm>
      </DialogContent>
    </Dialog>
  );
}

export function BlogCategoryDialog({ value }: { value?: { id: string; name: string; slug: string; description: string; tone: string; sortOrder: number } }) {
  const [open, setOpen] = React.useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Trigger edit={!!value} label={value?.name ?? "Thêm danh mục"} />
      </DialogTrigger>
      <DialogContent title={value ? `Sửa “${value.name}”` : "Thêm danh mục bài viết"}>
        <CrudForm action={saveBlogCategory} onSuccess={() => setOpen(false)} submitLabel={value ? "Lưu" : "Tạo danh mục"} className="gap-4">
          {value && <input type="hidden" name="id" value={value.id} />}
          <TextField name="name" label="Tên danh mục" required defaultValue={value?.name} />
          <SlugField sourceName="name" defaultValue={value?.slug ?? ""} prefix="/blog/category/" lockAuto={!!value} />
          <TextAreaField name="description" label="Mô tả" required defaultValue={value?.description} rows={2} />
          <FormGrid>
            <SelectField name="tone" label="Màu nhãn" defaultValue={value?.tone ?? "blue"} options={toneOptions} />
            <TextField name="sortOrder" label="Thứ tự" type="number" min={0} max={999} defaultValue={value?.sortOrder ?? 0} />
          </FormGrid>
        </CrudForm>
      </DialogContent>
    </Dialog>
  );
}
