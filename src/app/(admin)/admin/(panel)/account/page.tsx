import type { Metadata } from "next";

import { requireUser } from "@/server/auth";
import { roleLabels } from "@/server/auth/permissions";
import { ChangePasswordForm } from "@/features/admin/users/password-form";
import { AdminPageHeader, DetailList, Panel } from "@/features/admin/ui";

export const metadata: Metadata = { title: "Tài khoản của tôi" };

export default async function AccountPage() {
  const user = await requireUser();
  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader title="Tài khoản của tôi" />
      <Panel title="Thông tin">
        <DetailList
          items={[
            { label: "Họ tên", value: user.name },
            { label: "Email", value: user.email },
            { label: "Vai trò", value: roleLabels[user.role] },
          ]}
        />
      </Panel>
      <Panel title="Đổi mật khẩu">
        <ChangePasswordForm />
      </Panel>
    </div>
  );
}
