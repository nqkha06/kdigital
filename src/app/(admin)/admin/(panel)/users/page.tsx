import type { Metadata } from "next";

import { requireUser } from "@/server/auth";
import { roleLabels } from "@/server/auth/permissions";
import { db } from "@/server/db";
import { CreateUserDialog, EditUserDialog } from "@/features/admin/users/user-dialogs";
import { AdminPageHeader, Panel, formatDateTime } from "@/features/admin/ui";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Người dùng & phân quyền" };

export default async function UsersPage() {
  const me = await requireUser("users.manage");
  const users = await db.user.findMany({
    orderBy: [{ isActive: "desc" }, { role: "asc" }, { name: "asc" }],
    select: { id: true, name: true, email: true, role: true, isActive: true, lastLoginAt: true, createdAt: true },
  });

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        title="Người dùng & phân quyền"
        description="Quản trị viên: toàn quyền. Biên tập viên: nội dung, media, SEO. Kinh doanh: leads và Traffic."
        actions={<CreateUserDialog />}
      />
      <Panel>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-sm">
            <thead className="border-b border-border text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-3 text-left font-medium">
                  Người dùng
                </th>
                <th scope="col" className="px-4 py-3 text-left font-medium">
                  Vai trò
                </th>
                <th scope="col" className="px-4 py-3 text-left font-medium">
                  Trạng thái
                </th>
                <th scope="col" className="px-4 py-3 text-left font-medium">
                  Đăng nhập gần nhất
                </th>
                <th scope="col" className="px-4 py-3">
                  <span className="sr-only">Thao tác</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {users.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-3">
                    <p className="font-medium text-heading">
                      {u.name}
                      {u.id === me.id && <span className="ml-2 text-xs font-normal text-muted-foreground">(bạn)</span>}
                    </p>
                    <p className="text-xs text-muted-foreground">{u.email}</p>
                  </td>
                  <td className="px-4 py-3">{roleLabels[u.role]}</td>
                  <td className="px-4 py-3">
                    <span
                      className={cn(
                        "inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium",
                        u.isActive ? "bg-success/12 text-success" : "bg-surface-2 text-muted-foreground",
                      )}
                    >
                      {u.isActive ? "Hoạt động" : "Đã khoá"}
                    </span>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-muted-foreground tabular-nums">
                    {u.lastLoginAt ? formatDateTime(u.lastLoginAt) : "Chưa đăng nhập"}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <EditUserDialog user={u} isSelf={u.id === me.id} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}
