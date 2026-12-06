import { getCover } from "@/lib/collection";

/** Serves the cover the user uploaded for a custom book. */
export async function GET(_request: Request, ctx: RouteContext<"/book/[id]/cover">) {
  const { id } = await ctx.params;
  const cover = await getCover(id);
  if (!cover) return new Response(null, { status: 404 });

  return new Response(cover.data, {
    headers: {
      "Content-Type": cover.type,
      // The URL carries ?v=<updatedAt>, so a new cover gets a new URL.
      "Cache-Control": "private, max-age=31536000, immutable",
    },
  });
}
