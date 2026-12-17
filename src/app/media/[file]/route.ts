import fs from "node:fs/promises";
import path from "node:path";
import { FILE_RE, uploadsDir } from "@/server/media";

export async function GET(_req: Request, ctx: RouteContext<"/media/[file]">) {
  const { file } = await ctx.params;
  if (!FILE_RE.test(file)) return new Response("Not found", { status: 404 });
  try {
    const buf = await fs.readFile(path.join(uploadsDir(), file));
    return new Response(new Uint8Array(buf), {
      headers: {
        "Content-Type": "image/webp",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
