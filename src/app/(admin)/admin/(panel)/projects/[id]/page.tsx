import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, ExternalLink } from "lucide-react";

import { Button } from "@/components/ui/button";
import { requireUser } from "@/server/auth";
import { db } from "@/server/db";
import { DeleteDialog } from "@/features/admin/content/delete-dialog";
import { deleteProject } from "@/features/admin/projects/actions";
import { ProjectForm, type ProjectFormValues } from "@/features/admin/projects/project-form";
import { AdminPageHeader } from "@/features/admin/ui";

export const metadata: Metadata = { title: "Sửa dự án" };

export default async function AdminProjectEditPage({ params }: PageProps<"/admin/projects/[id]">) {
  await requireUser("content.manage");
  const { id } = await params;
  const isNew = id === "new";
  const row = isNew ? null : await db.project.findUnique({ where: { id }, include: { images: { orderBy: { sortOrder: "asc" } } } });
  if (!isNew && !row) notFound();

  const values: ProjectFormValues = row
    ? {
        id: row.id,
        name: row.name,
        slug: row.slug,
        client: row.client,
        summary: row.summary,
        services: row.services.join("\n"),
        coverUrl: row.coverUrl ?? "",
        liveUrl: row.liveUrl ?? "",
        year: row.year,
        requirements: row.requirements,
        solution: row.solution,
        results: row.results.join("\n"),
        tech: row.tech.join("\n"),
        images: row.images.map((i) => ({ url: i.url, alt: i.alt })),
        seoTitle: row.seoTitle ?? "",
        seoDescription: row.seoDescription ?? "",
        sortOrder: row.sortOrder,
        isPublished: row.isPublished,
      }
    : {
        name: "",
        slug: "",
        client: "",
        summary: "",
        services: "",
        coverUrl: "",
        liveUrl: "",
        year: 2026,
        requirements: "",
        solution: "",
        results: "",
        tech: "",
        images: [],
        seoTitle: "",
        seoDescription: "",
        sortOrder: 0,
        isPublished: false,
      };

  return (
    <div className="flex flex-col gap-6">
      <Link href="/admin/projects" className="inline-flex items-center gap-1 self-start text-sm text-muted-foreground hover:text-heading">
        <ChevronLeft className="size-4" aria-hidden />
        Danh sách dự án
      </Link>
      <AdminPageHeader
        title={row ? row.name : "Thêm dự án"}
        actions={
          row && (
            <>
              {row.isPublished && (
                <Button asChild variant="secondary" size="sm">
                  <a href={`/projects/${row.slug}`} target="_blank" rel="noopener noreferrer">
                    <ExternalLink aria-hidden />
                    Xem trên website
                  </a>
                </Button>
              )}
              <DeleteDialog id={row.id} label={row.name} action={deleteProject} />
            </>
          )
        }
      />
      <ProjectForm values={values} />
    </div>
  );
}
