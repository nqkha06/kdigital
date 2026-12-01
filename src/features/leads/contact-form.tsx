"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/form-controls";
import { submitContact } from "./actions";
import { applyServerErrors, FormAlert, FormSuccess, SpamGuard } from "./form-parts";
import { contactSchema, type ContactInput } from "./schemas";

export function ContactForm() {
  const pathname = usePathname();
  const form = useForm<ContactInput>({
    resolver: zodResolver(contactSchema),
    defaultValues: { fullName: "", email: "", phone: "", company: "", message: "", website: "", startedAt: 0 },
  });
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = form;
  const [serverMessage, setServerMessage] = React.useState<string | null>(null);
  const [done, setDone] = React.useState(false);

  async function onSubmit(values: ContactInput) {
    setServerMessage(null);
    const result = await submitContact(values, pathname);
    if (result.ok) return setDone(true);
    applyServerErrors(form, result);
    setServerMessage(result.message);
  }

  if (done) {
    return (
      <FormSuccess
        title="Đã gửi tin nhắn"
        body="Cảm ơn bạn. Chúng tôi sẽ phản hồi qua email hoặc điện thoại trong vòng 1 ngày làm việc."
      />
    );
  }

  const describedBy = (name: keyof ContactInput) => (errors[name] ? `${name}-error` : undefined);

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="relative flex flex-col gap-5">
      <SpamGuard form={form} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Họ và tên" htmlFor="c-fullName" required error={errors.fullName?.message}>
          <Input id="c-fullName" autoComplete="name" aria-invalid={!!errors.fullName} aria-describedby={describedBy("fullName") && "c-fullName-error"} {...register("fullName")} />
        </Field>
        <Field label="Email" htmlFor="c-email" required error={errors.email?.message}>
          <Input id="c-email" type="email" autoComplete="email" aria-invalid={!!errors.email} aria-describedby={describedBy("email") && "c-email-error"} {...register("email")} />
        </Field>
        <Field label="Số điện thoại / Zalo" htmlFor="c-phone" error={errors.phone?.message}>
          <Input id="c-phone" type="tel" autoComplete="tel" aria-invalid={!!errors.phone} {...register("phone")} />
        </Field>
        <Field label="Công ty / thương hiệu" htmlFor="c-company">
          <Input id="c-company" autoComplete="organization" {...register("company")} />
        </Field>
      </div>
      <Field label="Bạn cần hỗ trợ gì?" htmlFor="c-message" required error={errors.message?.message}>
        <Textarea id="c-message" aria-invalid={!!errors.message} aria-describedby={describedBy("message") && "c-message-error"} {...register("message")} />
      </Field>
      {serverMessage && <FormAlert message={serverMessage} />}
      <Button type="submit" size="lg" disabled={isSubmitting} className="self-start">
        {isSubmitting && <Loader2 className="animate-spin" aria-hidden />}
        {isSubmitting ? "Đang gửi…" : "Gửi tin nhắn"}
      </Button>
    </form>
  );
}
