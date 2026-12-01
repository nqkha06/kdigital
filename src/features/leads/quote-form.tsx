"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ChoiceCard, Field, Input, Select, Textarea } from "@/components/ui/form-controls";
import { calculateCatalogEstimate } from "@/lib/catalog-pricing";
import { formatVnd } from "@/lib/utils";
import { submitQuote } from "./actions";
import { applyServerErrors, FormAlert, FormSuccess, SpamGuard } from "./form-parts";
import { quoteSchema, type QuoteInput } from "./schemas";

type TemplateOption = { id: string; slug: string; name: string; priceFrom: number | null; priceStatus: "PROPOSED" | "APPROVED" };
type FeatureOption = { key: string; name: string; description: string; priceType: "FIXED" | "FROM" | "QUOTE"; price: number | null; priceStatus: "PROPOSED" | "APPROVED" };

export function QuoteForm({ templates, features, initialTemplate, initialService }: { templates: TemplateOption[]; features: FeatureOption[]; initialTemplate?: string; initialService?: { slug: string; name: string } }) {
  const pathname = usePathname();
  const form = useForm<QuoteInput>({
    resolver: zodResolver(quoteSchema),
    defaultValues: { fullName: "", email: "", phone: "", company: "", templateSlug: initialTemplate ?? "", serviceSlug: initialService?.slug ?? "", customization: "standard", features: [], message: "", website: "", startedAt: 0 },
  });
  const { register, handleSubmit, control, formState: { errors, isSubmitting } } = form;
  const [serverMessage, setServerMessage] = React.useState<string | null>(null);
  const [done, setDone] = React.useState(false);
  const [templateSlug, selectedKeys, customization] = useWatch({ control, name: ["templateSlug", "features", "customization"] });
  const template = templates.find((item) => item.slug === templateSlug) ?? null;
  const selected = features.filter((item) => selectedKeys?.includes(item.key));
  const estimate = calculateCatalogEstimate({ template, features: selected, customization: customization ?? "standard" });

  async function onSubmit(values: QuoteInput) {
    setServerMessage(null);
    const result = await submitQuote(values, pathname);
    if (result.ok) { setDone(true); return; }
    applyServerErrors(form, result);
    setServerMessage(result.message);
  }

  if (done) return <FormSuccess title="Đã nhận yêu cầu báo giá" body="KDigital sẽ xem thông tin bạn gửi và liên hệ để xác nhận phạm vi, chi phí triển khai." action={<Button asChild variant="secondary"><Link href="/templates">Xem thêm mẫu website</Link></Button>} />;

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-10 lg:grid-cols-12">
      <SpamGuard form={form} />
      <input type="hidden" {...register("serviceSlug")} />
      <div className="flex flex-col gap-9 lg:col-span-7">
        {initialService && !template && <p className="rounded-lg border border-border bg-surface p-4 text-sm">Dịch vụ quan tâm: <strong>{initialService.name}</strong>. Hãy mô tả yêu cầu để nhận báo giá theo phạm vi.</p>}
        <div>
          <Field label="Mẫu website" htmlFor="templateSlug" hint="Chọn một mẫu có sẵn hoặc để trống nếu bạn cần thiết kế riêng." error={errors.templateSlug?.message}>
            <Select id="templateSlug" {...register("templateSlug", { onChange: (event) => { if (!event.target.value) form.setValue("features", []); } })}>
              <option value="">Thiết kế theo yêu cầu</option>
              {templates.map((item) => <option key={item.id} value={item.slug}>{item.name}</option>)}
            </Select>
          </Field>
          {template && <Link href={`/templates/${template.slug}`} className="mt-2 inline-block text-sm font-medium text-primary hover:underline">Xem chi tiết mẫu {template.name}</Link>}
        </div>
        {template && <fieldset className="flex flex-col gap-3">
          <legend className="mb-1 text-base font-semibold text-heading">Mức độ tùy chỉnh</legend>
          <ChoiceCard type="radio" value="standard" label="Theo bố cục mẫu" hint="Thay logo, màu sắc, hình ảnh và nội dung theo phạm vi của mẫu." {...register("customization")} />
          <ChoiceCard type="radio" value="expanded" label="Cần thay đổi thêm" hint="Mô tả yêu cầu bên dưới để KDigital báo giá riêng." {...register("customization")} />
        </fieldset>}
        {template && features.length > 0 && <fieldset className="flex flex-col gap-3">
          <legend className="mb-1 text-base font-semibold text-heading">Tính năng bổ sung (nếu cần)</legend>
          {features.map((item) => <ChoiceCard key={item.key} type="checkbox" value={item.key} label={item.name} hint={`${item.description} ${item.priceType === "QUOTE" || item.price === null ? "Cần tư vấn giá." : `Tham khảo ${formatVnd(item.price)}.`}`} {...register("features")} />)}
          {errors.features && <p role="alert" className="text-sm text-danger">{errors.features.message}</p>}
        </fieldset>}
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Họ và tên" htmlFor="fullName" required error={errors.fullName?.message}><Input id="fullName" autoComplete="name" {...register("fullName")} /></Field>
          <Field label="Email" htmlFor="email" required error={errors.email?.message}><Input id="email" type="email" autoComplete="email" {...register("email")} /></Field>
          <Field label="Số điện thoại / Zalo" htmlFor="phone" error={errors.phone?.message}><Input id="phone" type="tel" autoComplete="tel" {...register("phone")} /></Field>
          <Field label="Công ty / thương hiệu" htmlFor="company" error={errors.company?.message}><Input id="company" autoComplete="organization" {...register("company")} /></Field>
        </div>
        <Field label="Yêu cầu triển khai" htmlFor="message" hint={template ? "Ghi rõ thay đổi về giao diện, nội dung hoặc chức năng bạn cần." : "Mô tả loại website, nội dung và chức năng cần sử dụng."} error={errors.message?.message}>
          <Textarea id="message" rows={5} {...register("message")} />
        </Field>
        <div>
          {serverMessage && <FormAlert message={serverMessage} />}
          <Button type="submit" size="lg" disabled={isSubmitting} className="mt-4">{isSubmitting && <Loader2 className="animate-spin" aria-hidden />}{isSubmitting ? "Đang gửi…" : "Gửi yêu cầu báo giá"}</Button>
          <p className="mt-3 text-sm text-muted-foreground">Thông tin chỉ dùng để liên hệ tư vấn. <Link href="/privacy" className="underline underline-offset-4">Chính sách bảo mật</Link></p>
        </div>
      </div>
      <aside className="lg:col-span-5" aria-label="Giá tham khảo">
        <div className="rounded-xl border border-border bg-surface p-6 lg:sticky lg:top-24">
          <h2 className="text-lg font-semibold text-heading">Giá triển khai tham khảo</h2>
          {estimate ? <>
            <p className="mt-5 text-sm text-muted-foreground">{estimate.templateName}</p>
            <p className="mt-1 text-3xl font-semibold tracking-tight text-heading">Từ {formatVnd(estimate.minimum)}</p>
            {selected.length > 0 && <ul className="mt-5 space-y-2 border-t border-border pt-4 text-sm">{selected.map((item) => <li key={item.key} className="flex justify-between gap-3"><span>{item.name}</span><span className="shrink-0 text-muted-foreground">{item.priceType === "QUOTE" || item.price === null ? "Báo riêng" : formatVnd(item.price)}</span></li>)}</ul>}
            {estimate.requiresConsultation && <p className="mt-4 text-sm font-medium text-heading">Các thay đổi thêm cần được báo giá sau khi trao đổi.</p>}
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{estimate.proposed ? "Đây là giá đề xuất tham khảo, chưa phải báo giá chính thức. " : "Đây là giá khởi điểm tham khảo, chưa phải báo giá chính thức. "}Hosting, tên miền, bảo trì và dịch vụ bên thứ ba được xác định riêng theo nhu cầu.</p>
          </> : <p className="mt-4 text-sm leading-relaxed text-muted-foreground">Thiết kế riêng được báo giá sau khi KDigital xem phạm vi bạn mô tả.</p>}
        </div>
      </aside>
    </form>
  );
}
