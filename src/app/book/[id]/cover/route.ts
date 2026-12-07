import { getCover } from "@/lib/collection";

/** Sirve la portada que el usuario subió para un libro personalizado. */
export async function GET(_request: Request, ctx: RouteContext<"/book/[id]/cover">) {
  const { id } = await ctx.params;
  const cover = await getCover(id);
  if (!cover) return new Response(null, { status: 404 });

  return new Response(cover.data, {
    headers: {
      "Content-Type": cover.type,
      // La URL lleva ?v=<updatedAt>, así que una portada nueva tiene una URL nueva.
      "Cache-Control": "private, max-age=31536000, immutable",
    },
  });
}
