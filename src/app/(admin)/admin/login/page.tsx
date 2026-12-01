import type { Metadata } from "next";
import { Suspense } from "react";

import { Logo } from "@/components/layout/logo";
import { LoginForm } from "@/features/admin/auth/login-form";

export const metadata: Metadata = { title: "Đăng nhập" };

export default function AdminLoginPage({ searchParams }: PageProps<"/admin/login">) {
  return (
    <div className="flex min-h-dvh items-center justify-center px-4 py-12">
      <div className="w-full max-w-sm">
        <Logo />
        <h1 className="mt-8 text-2xl font-semibold tracking-[-0.02em]">Đăng nhập quản trị</h1>
        <p className="mt-2 text-sm text-muted-foreground">Dành cho đội ngũ KDigital.</p>
        <div className="mt-8 rounded-xl border border-border bg-surface p-6">
          <Suspense fallback={<LoginForm />}>
            <LoginFormWithNext searchParams={searchParams} />
          </Suspense>
        </div>
      </div>
    </div>
  );
}

async function LoginFormWithNext({ searchParams }: Pick<PageProps<"/admin/login">, "searchParams">) {
  const next = (await searchParams).next;
  return <LoginForm next={typeof next === "string" ? next : undefined} />;
}
