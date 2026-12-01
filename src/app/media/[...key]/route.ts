import { readLocalObject } from "@/server/storage";

const types: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  avif: "image/avif",
};

/** Phục vụ ảnh lưu local (khi chưa cấu hình R2). Chỉ trả về đúng định dạng ảnh đã cho phép. */
export async function GET(_req: Request, ctx: RouteContext<"/media/[...key]">) {
  const { key } = await ctx.params;
  const joined = key.join("/");
  const ext = joined.split(".").pop()?.toLowerCase() ?? "";
  const type = types[ext];
  if (!type) return new Response("Not found", { status: 404 });

  const body = await readLocalObject(joined);
  if (!body) return new Response("Not found", { status: 404 });

  return new Response(new Uint8Array(body), {
    headers: {
      "Content-Type": type,
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
