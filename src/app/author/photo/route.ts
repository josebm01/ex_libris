import type { NextRequest } from "next/server";
import { getAuthorPhoto } from "@/lib/collection";

/**
 * Sirve la foto que el usuario subió para un autor: /author/photo?key=<clave>.
 * La clave va en la query y no en la ruta porque lleva espacios y signos.
 */
export async function GET(request: NextRequest) {
  const key = request.nextUrl.searchParams.get("key");
  const photo = key ? await getAuthorPhoto(key) : null;
  if (!photo) return new Response(null, { status: 404 });

  return new Response(photo.data, {
    headers: {
      "Content-Type": photo.type,
      // La URL lleva ?v=<updatedAt>, así que una foto nueva tiene una URL nueva.
      "Cache-Control": "private, max-age=31536000, immutable",
    },
  });
}
