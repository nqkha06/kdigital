import { NextResponse } from "next/server";

import { jobViewSelect, toJobView } from "@/server/ai/jobs/queue";
import { getSessionView } from "@/server/ai/studio";
import { db } from "@/server/db";
import { aiUser, noStore } from "../../_auth";

/**
 * Phần dữ liệu do worker ghi (nghiên cứu, biên tập, SEO, ảnh) + danh sách tác vụ gần đây.
 * Client gọi sau khi một tác vụ xong, hoặc khi mở lại phiên. Không trả nội dung bài (tránh ghi đè bản đang soạn).
 */
export async function GET(_req: Request, { params }: RouteContext<"/api/ai/sessions/[id]">) {
  const user = await aiUser();
  if (user instanceof NextResponse) return user;
  const { id } = await params;
  const view = await getSessionView(user, id);
  if (!view) return NextResponse.json({ error: "Không tìm thấy phiên." }, { status: 404, headers: noStore });
  const jobs = await db.aiJob.findMany({ where: { sessionId: id }, orderBy: { createdAt: "desc" }, take: 30, select: jobViewSelect });
  return NextResponse.json(
    {
      version: view.version,
      research: view.research,
      review: view.review,
      seo: view.seo,
      media: view.media,
      post: view.post,
      postSyncedAt: view.postSyncedAt,
      jobs: jobs.map(toJobView),
    },
    { headers: noStore },
  );
}
