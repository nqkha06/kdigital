"use client";

import * as React from "react";
import { usePathname } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import type { z } from "zod";

import { Button } from "@/components/ui/button";
import { Field, Input, Select, Textarea } from "@/components/ui/form-controls";
import { trafficGoals, trafficVolumes } from "@/content/traffic";
import { submitTrafficInquiry } from "./actions";
import { applyServerErrors, FormAlert, FormSuccess, SpamGuard } from "./form-parts";
import { trafficSchema, type TrafficInput } from "./schemas";

export function TrafficForm({ defaultPackage, packages }: { defaultPackage?: string; packages: { key: string; name: string }[] }) {
  const pathname = usePathname();
  const form = useForm<TrafficInput, unknown, z.output<typeof trafficSchema>>({
    resolver: zodResolver(trafficSchema),
    defaultValues: {
      fullName: "",
      email: "",
      phone: "",
      websiteUrl: "",
      goal: undefined,
      monthlyVolume: undefined,
      packageId: defaultPackage ?? "",
      message: "",
      website: "",
      startedAt: 0,
    },
  });
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = form;

  // Chọn sẵn gói khi đến từ nút "Chọn gói này" (?package=...). Đọc trên client để trang vẫn prerender tĩnh.
  React.useEffect(() => {
    const pkg = new URLSearchParams(window.location.search).get("package");
    if (pkg && packages.some((p) => p.key === pkg)) setValue("packageId", pkg);
  }, [setValue, packages]);
  const [serverMessage, setServerMessage] = React.useState<string | null>(null);
  const [done, setDone] = React.useState(false);

  async function onSubmit(values: z.output<typeof trafficSchema>) {
    setServerMessage(null);
    const result = await submitTrafficInquiry(values, pathname);
    if (result.ok) return setDone(true);
    applyServerErrors(form, result);
    setServerMessage(result.message);
  }

  if (done) {
    return (
      <FormSuccess
        title="Đã nhận đăng ký"
        body="Chúng tôi sẽ rà soát website và liên hệ trong vòng 1 ngày làm việc để thống nhất cấu hình chiến dịch."
      />
    );
  }

  const optional = (v: string) => (v === "" ? undefined : v);

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="relative flex flex-col gap-5">
      <SpamGuard form={form} />
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Họ và tên" htmlFor="t-fullName" required error={errors.fullName?.message}>
          <Input id="t-fullName" autoComplete="name" aria-invalid={!!errors.fullName} {...register("fullName")} />
        </Field>
        <Field label="Email" htmlFor="t-email" required error={errors.email?.message}>
          <Input id="t-email" type="email" autoComplete="email" aria-invalid={!!errors.email} {...register("email")} />
        </Field>
        <Field label="Số điện thoại / Zalo" htmlFor="t-phone" error={errors.phone?.message}>
          <Input id="t-phone" type="tel" autoComplete="tel" aria-invalid={!!errors.phone} {...register("phone")} />
        </Field>
        <Field label="Địa chỉ website" htmlFor="t-websiteUrl" required error={errors.websiteUrl?.message}>
          <Input id="t-websiteUrl" inputMode="url" placeholder="tenmien.vn" aria-invalid={!!errors.websiteUrl} {...register("websiteUrl")} />
        </Field>
        <Field label="Mục tiêu" htmlFor="t-goal" required error={errors.goal?.message}>
          <Select id="t-goal" defaultValue="" aria-invalid={!!errors.goal} {...register("goal", { setValueAs: optional })}>
            <option value="" disabled>
              Chọn mục tiêu
            </option>
            {trafficGoals.map((g) => (
              <option key={g.id} value={g.id}>
                {g.label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Khối lượng dự kiến" htmlFor="t-volume">
          <Select id="t-volume" defaultValue="" {...register("monthlyVolume", { setValueAs: optional })}>
            <option value="">Chưa xác định</option>
            {trafficVolumes.map((v) => (
              <option key={v.id} value={v.id}>
                {v.label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Gói quan tâm" htmlFor="t-package" className="sm:col-span-2">
          <Select id="t-package" {...register("packageId")}>
            <option value="">Chưa chọn — cần tư vấn</option>
            {packages.map((p) => (
              <option key={p.key} value={p.key}>
                {p.name}
              </option>
            ))}
          </Select>
        </Field>
      </div>
      <Field label="Ghi chú" htmlFor="t-message" hint="Trang đích, khung giờ, khu vực mong muốn…" error={errors.message?.message}>
        <Textarea id="t-message" {...register("message")} />
      </Field>
      {serverMessage && <FormAlert message={serverMessage} />}
      <Button type="submit" size="lg" disabled={isSubmitting} className="self-start">
        {isSubmitting && <Loader2 className="animate-spin" aria-hidden />}
        {isSubmitting ? "Đang gửi…" : "Gửi đăng ký tư vấn"}
      </Button>
    </form>
  );
}
