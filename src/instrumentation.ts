/**
 * Khởi động worker AI (AiJob) khi server Node.js chạy. Không chạy trong lúc build, Edge runtime,
 * hoặc khi AI_WORKER=off (vd tách worker sang instance khác trong tương lai).
 */
export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.NEXT_PHASE === "phase-production-build" || process.env.KD_BUILD_SKIP_DB === "1") return;
  if (process.env.AI_WORKER === "off" || !process.env.DATABASE_URL) return;
  const [{ startWorker }, { jobHandlers }] = await Promise.all([import("./server/ai/jobs/worker"), import("./server/ai/jobs/handlers")]);
  startWorker(jobHandlers);
}
