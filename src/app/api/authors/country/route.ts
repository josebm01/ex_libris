import type { NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { isOpenLibraryKey } from "@/lib/authors";
import { getOpenLibraryAuthorCountry } from "@/lib/open-library";

/**
 * País sugerido para un autor elegido de Open Library:
 * /api/authors/country?key=OL27363A → { country: "CO" } o { country: null }.
 * Sale de Wikidata; el formulario solo lo usa si el autor no tiene país.
 */
export async function GET(request: NextRequest) {
  // Sin sesión, 401 en vez de mandar a /login: lo pide fetch, no una persona.
  if (!(await getCurrentUser())) return new Response(null, { status: 401 });

  const key = request.nextUrl.searchParams.get("key");
  if (!isOpenLibraryKey(key)) return Response.json({ country: null }, { status: 400 });

  try {
    return Response.json({ country: await getOpenLibraryAuthorCountry(key) });
  } catch {
    // Open Library o Wikidata caídos: el país se elige a mano, como siempre.
    return Response.json({ country: null }, { status: 502 });
  }
}
