import type { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { authorKey, cleanAuthor } from "@/lib/authors";
import { searchOpenLibraryAuthors } from "@/lib/open-library";

const MIN_QUERY = 2;
const MAX_QUERY = 100;

/**
 * Sugerencias de autores de Open Library para el formulario:
 * /api/authors/search?q=<texto>. Pasa por el servidor para identificarse ante
 * Open Library y guardar en caché las búsquedas repetidas.
 */
export async function GET(request: NextRequest) {
  // Sin sesión, 401 en vez de mandar a /login: lo pide fetch, no una persona.
  if (!(await getCurrentUser())) return new Response(null, { status: 401 });

  const query = cleanAuthor(request.nextUrl.searchParams.get("q") ?? "").slice(0, MAX_QUERY);
  if (authorKey(query).length < MIN_QUERY) return Response.json({ authors: [] });

  try {
    // Con la clave normalizada, "García" y "garcia" comparten caché.
    const authors = await searchOpenLibraryAuthors(authorKey(query));
    return Response.json({ authors });
  } catch {
    // Open Library caído o lento: el campo sigue funcionando sin sus sugerencias.
    return Response.json({ authors: [] }, { status: 502 });
  }
}
