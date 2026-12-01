import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { describeConfig } from "@/server/ai/config";
import { jobViewSelect, toJobView } from "@/server/ai/jobs/queue";
import { getSessionView } from "@/server/ai/studio";
import { can, requireUser } from "@/server/auth";
import { db } from "@/server/db";
import { Workspace } from "@/features/ai-studio/workspace";

export const metadata: Metadata = { title: "AI Editorial Studio" };

export default async function StudioWorkspacePage({ params }: PageProps<"/admin/studio/[id]">) {
  const user = await requireUser("ai.use");
  const { id } = await params;
  const session = await getSessionView(user, id);
  if (!session) notFound();
  const [jobs, categories] = await Promise.all([
    db.aiJob.findMany({ where: { sessionId: id }, orderBy: { createdAt: "desc" }, take: 30, select: jobViewSelect }),
    db.blogCategory.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }], select: { id: true, name: true } }),
  ]);
  const cfg = describeConfig();
  return (
    <Workspace
      initial={session}
      jobs={jobs.map(toJobView)}
      categories={categories}
      flags={{ configured: cfg.tasks.every((t) => t.model), webSearch: cfg.webSearch.enabled, images: !!cfg.image, canPublish: can(user.role, "content.manage") }}
    />
  );
}
