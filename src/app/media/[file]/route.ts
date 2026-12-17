import { FILE_RE, getMediaFile } from "@/server/media";

export async function GET(_req: Request, ctx: RouteContext<"/media/[file]">) {
  const { file } = await ctx.params;
  const m = FILE_RE.exec(file);
  if (!m) return new Response("Not found", { status: 404 });
  const data = await getMediaFile(m[1], Number(m[2]));
  if (!data) return new Response("Not found", { status: 404 });
  return new Response(new Uint8Array(data), {
    headers: {
      "Content-Type": "image/webp",
      // o nome do arquivo muda a cada envio: pode ficar em cache para sempre (navegador e CDN)
      "Cache-Control": "public, max-age=31536000, s-maxage=31536000, immutable",
    },
  });
}
