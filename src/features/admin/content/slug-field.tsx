"use client";

import * as React from "react";

import { Field, Input } from "@/components/ui/form-controls";
import { useFieldError } from "./form-kit";

/** Chuyển tiếng Việt thành slug: "Thiết kế Website" → "thiet-ke-website". */
export function slugify(text: string) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 80);
}

/**
 * Ô slug tự sinh theo trường nguồn (ví dụ "name") cho tới khi người dùng tự sửa.
 * `lockAuto`: khi sửa bản ghi có sẵn thì không tự đổi slug (tránh làm hỏng đường dẫn cũ).
 */
export function SlugField({ sourceName, defaultValue, prefix, lockAuto }: { sourceName: string; defaultValue: string; prefix: string; lockAuto?: boolean }) {
  const ref = React.useRef<HTMLInputElement>(null);
  const error = useFieldError("slug");
  const [touched, setTouched] = React.useState(!!lockAuto || !!defaultValue);

  React.useEffect(() => {
    if (touched) return;
    const source = ref.current?.form?.elements.namedItem(sourceName);
    if (!(source instanceof HTMLInputElement)) return;
    const onInput = () => {
      if (ref.current) ref.current.value = slugify(source.value);
    };
    source.addEventListener("input", onInput);
    return () => source.removeEventListener("input", onInput);
  }, [sourceName, touched]);

  return (
    <Field label="Slug (đường dẫn)" htmlFor="f-slug" required hint={`${prefix}…`} error={error}>
      <Input ref={ref} aria-invalid={!!error} id="f-slug" name="slug" defaultValue={defaultValue} onInput={() => setTouched(true)} autoCapitalize="none" spellCheck={false} />
    </Field>
  );
}
