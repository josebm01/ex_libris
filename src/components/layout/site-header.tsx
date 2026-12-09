import Link from "next/link";
import { cache, Suspense } from "react";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { MobileNav } from "@/components/layout/mobile-nav";
import { NavLinks, StaticNavLinks } from "@/components/layout/nav-links";
import { ThemeSwitcher } from "@/components/layout/theme-switcher";
import { getCurrentUser, type SessionUser } from "@/lib/auth";
import { getCollectionCount, getToReadCount } from "@/lib/collection";

// Cada insignia se pinta dos veces (barra de escritorio y menú móvil): una consulta por petición.
const loadCollectionCount = cache(getCollectionCount);
const loadToReadCount = cache(getToReadCount);

async function CollectionCount() {
  const count = await loadCollectionCount();
  if (count === 0) return null;
  return (
    <span className="ml-1.5 rounded-full bg-emerald-600 px-1.5 py-0.5 text-[10px] font-semibold text-white">
      {count}
    </span>
  );
}

async function ToReadCount() {
  const count = await loadToReadCount();
  if (count === 0) return null;
  return (
    <span className="ml-1.5 rounded-full bg-sky-600 px-1.5 py-0.5 text-[10px] font-semibold text-white">
      {count}
    </span>
  );
}

/** Navegación y menú de usuario; sin sesión (en /login) solo el selector de tema. */
async function SignedInNav() {
  const user = await getCurrentUser();
  if (!user) return <ThemeSwitcher hideLegend />;

  const count = (
    <Suspense fallback={null}>
      <CollectionCount />
    </Suspense>
  );
  
  const toReadCount = (
    <Suspense fallback={null}>
      <ToReadCount />
    </Suspense>
  );

  return (
    <div className="flex items-center gap-2">
      <nav className="hidden items-center gap-1 sm:flex">
        {/* usePathname se suspende en /book/[id] (parámetro desconocido al compilar). */}
        <Suspense fallback={<StaticNavLinks count={count} toReadCount={toReadCount} />}>
          <NavLinks count={count} toReadCount={toReadCount} />
        </Suspense>
      </nav>
      <MobileNav>
        <Suspense fallback={<StaticNavLinks count={count} toReadCount={toReadCount} vertical />}>
          <NavLinks count={count} toReadCount={toReadCount} vertical />
        </Suspense>
      </MobileNav>
      <UserMenu user={user} />
    </div>
  );
}

/** La inicial del usuario; al abrirla muestra su nombre, su correo, el tema y "Cerrar sesión". */
function UserMenu({ user }: { user: SessionUser }) {
  const initial = (user.name.trim() || user.email).charAt(0).toUpperCase();
  return (
    <details className="relative">
      <summary
        aria-label={`Cuenta de ${user.name || user.email}`}
        className="flex size-8 cursor-pointer list-none items-center justify-center rounded-full bg-stone-900 text-sm font-semibold text-white hover:bg-stone-700 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-stone-300 [&::-webkit-details-marker]:hidden"
      >
        {initial}
      </summary>
      <div className="absolute right-0 z-20 mt-2 w-60 rounded-md border border-stone-200 bg-white p-1 shadow-lg dark:border-stone-800 dark:bg-stone-900">
        <div className="border-b border-stone-200 px-3 py-2 dark:border-stone-800">
          <p className="truncate text-sm font-medium">{user.name}</p>
          <p className="truncate text-xs text-stone-500">{user.email}</p>
        </div>
        <div className="border-b border-stone-200 px-3 py-2 dark:border-stone-800">
          <ThemeSwitcher />
        </div>
        <div className="pt-1">
          <SignOutButton />
        </div>
      </div>
    </details>
  );
}

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-10 border-b border-stone-200 bg-stone-50/90 backdrop-blur dark:border-stone-800 dark:bg-stone-950/90">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/" className="flex items-center gap-2 font-semibold">
          <span aria-hidden className="text-xl">
            📚
          </span>
          <span className="hidden sm:inline">Ex Libris</span>
        </Link>
        <Suspense fallback={null}>
          <SignedInNav />
        </Suspense>
      </div>
    </header>
  );
}
