import { requireUser, can } from "@/server/auth";
import { roleLabels } from "@/server/auth/permissions";
import { adminNavGroups } from "../nav";
import { AdminSidebar, type SidebarGroup } from "./admin-sidebar";

/** Khung admin: đọc phiên (nên phải nằm trong Suspense), lọc menu theo quyền. */
export async function AdminShell({ children }: { children: React.ReactNode }) {
  const user = await requireUser();

  const groups: SidebarGroup[] = adminNavGroups
    .map((g) => ({
      title: g.title,
      items: g.items
        .filter((i) => can(user.role, i.permission))
        .map((i) => ({ label: i.label, href: i.href, iconName: i.href, ready: i.ready })),
    }))
    .filter((g) => g.items.length > 0);

  const icons = Object.fromEntries(
    adminNavGroups.flatMap((g) => g.items).map((i) => [i.href, <i.icon key={i.href} className="size-4 shrink-0" aria-hidden />]),
  );

  return (
    <div className="lg:flex">
      <AdminSidebar groups={groups} icons={icons} user={{ name: user.name, email: user.email, roleLabel: roleLabels[user.role] }} />
      <main id="main" className="min-w-0 flex-1 px-4 py-6 sm:px-8 sm:py-8">
        <div className="mx-auto max-w-6xl">{children}</div>
      </main>
    </div>
  );
}

export function AdminShellSkeleton() {
  return (
    <div className="lg:flex" aria-busy="true">
      <div className="hidden h-dvh w-64 border-r border-border bg-surface lg:block" />
      <div className="flex-1 px-8 py-8">
        <div className="mx-auto max-w-6xl">
          <div className="h-8 w-48 animate-pulse rounded-md bg-surface-2" />
          <div className="mt-8 h-64 animate-pulse rounded-lg bg-surface-2" />
        </div>
      </div>
    </div>
  );
}
