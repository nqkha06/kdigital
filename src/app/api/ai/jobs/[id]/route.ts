import { NextResponse } from "next/server";

import { jobViewSelect, toJobView } from "@/server/ai/jobs/queue";
import { db } from "@/server/db";
import { aiUser, noStore } from "../../_auth";

/** Trạng thái một tác vụ AI (client poll ~1,5 giây/lần khi đang chạy). */
export async function GET(_req: Request, { params }: RouteContext<"/api/ai/jobs/[id]">) {
  const user = await aiUser();
  if (user instanceof NextResponse) return user;
  const { id } = await params;
  const job = await db.aiJob.findUnique({ where: { id }, select: jobViewSelect });
  if (!job) return NextResponse.json({ error: "Không tìm thấy tác vụ." }, { status: 404, headers: noStore });
  return NextResponse.json(toJobView(job), { headers: noStore });
}
