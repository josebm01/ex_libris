import { NextResponse, type NextRequest } from "next/server";
import { getSessionUser } from "@/lib/auth";

/**
 * Sin sesión, todo lleva a /login; con sesión, /login lleva al inicio.
 * Es solo para la navegación: cada lectura y cada Server Action vuelve a
 * verificar la sesión con requireUser().
 */
export async function proxy(request: NextRequest) {
  const user = await getSessionUser(request.headers);
  const onLogin = request.nextUrl.pathname === "/login";

  if (!user && !onLogin) return NextResponse.redirect(new URL("/login", request.url));
  if (user && onLogin) return NextResponse.redirect(new URL("/", request.url));
  return NextResponse.next();
}

export const config = {
  // Todo menos las rutas de Better Auth, los archivos de Next y el favicon.
  matcher: ["/((?!api/auth|_next/static|_next/image|favicon.ico).*)"],
};
