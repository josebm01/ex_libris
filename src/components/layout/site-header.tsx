import Link from "next/link";
import { cache, Suspense } from "react";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { BottomNav, StaticBottomNav } from "@/components/layout/bottom-nav";
import { SettingsIcon } from "@/components/layout/nav-icons";
import { NavLinks, StaticNavLinks } from "@/components/layout/nav-links";
import { ThemeSwitcher, ThemeSystemReset } from "@/components/layout/theme-switcher";
import { UserMenuLink } from "@/components/layout/user-menu-link";
import { getCurrentUser, type SessionUser } from "@/lib/auth";
import { getCollectionCount, getToReadCount } from "@/lib/collection";

// Cada insignia se pinta dos veces (cabecera de escritorio y barra inferior móvil): una consulta por petición.
const loadCollectionCount = cache(getCollectionCount);
const loadToReadCount = cache(getToReadCount);

type BadgeVariant = "inline" | "tab";

/** En línea tras el texto del enlace, o como burbuja sobre el icono de la pestaña. */
const badgeClass: Record<BadgeVariant, string> = {
  inline: "ml-1.5 rounded-full px-1.5 py-0.5 text-[10px]",
  tab: "absolute -top-1.5 left-full -ml-2 min-w-4 rounded-full px-1 text-center text-[9px] leading-4 ring-2 ring-stone-50 dark:ring-stone-950",
};

async function CollectionCount({ variant }: { variant: BadgeVariant }) {
  const count = await loadCollectionCount();
  if (count === 0) return null;
  return (
    <span className={`${badgeClass[variant]} bg-emerald-600 font-semibold text-white`}>
      {count}
    </span>
  );
}

async function ToReadCount({ variant }: { variant: BadgeVariant }) {
  const count = await loadToReadCount();
  if (count === 0) return null;
  return (
    <span className={`${badgeClass[variant]} bg-sky-600 font-semibold text-white`}>
      {count}
    </span>
  );
}

function badges(variant: BadgeVariant) {
  return {
    count: (
      <Suspense fallback={null}>
        <CollectionCount variant={variant} />
      </Suspense>
    ),
    toReadCount: (
      <Suspense fallback={null}>
        <ToReadCount variant={variant} />
      </Suspense>
    ),
  };
}

/** Navegación (solo desde sm), interruptor de tema y menú de usuario; sin sesión (en /login) solo el interruptor. */
async function SignedInNav() {
  const user = await getCurrentUser();
  if (!user) return <ThemeSwitcher />;

  const props = badges("inline");
  return (
    <div className="flex items-center gap-2">
      <nav aria-label="Navegación principal" className="hidden items-center gap-1 sm:flex">
        {/* usePathname se suspende en /book/[id] (parámetro desconocido al compilar). */}
        <Suspense fallback={<StaticNavLinks {...props} />}>
          <NavLinks {...props} />
        </Suspense>
      </nav>
      <ThemeSwitcher />
      <UserMenu user={user} />
    </div>
  );
}

async function SignedInBottomNav() {
  const user = await getCurrentUser();
  if (!user) return null;

  const props = badges("tab");
  return (
    <>
      {/* Reserva el alto de la barra para que no tape el final de la página. */}
      <div aria-hidden className="h-[calc(4rem+env(safe-area-inset-bottom))] shrink-0 sm:hidden" />
      <nav
        aria-label="Navegación principal"
        className="fixed inset-x-0 bottom-0 z-10 border-t border-stone-200 bg-stone-50/95 pb-[env(safe-area-inset-bottom)] backdrop-blur sm:hidden dark:border-stone-800 dark:bg-stone-950/95"
      >
        <div className="grid h-16 grid-cols-5 items-center">
          <Suspense fallback={<StaticBottomNav {...props} />}>
            <BottomNav {...props} />
          </Suspense>
        </div>
      </nav>
    </>
  );
}

/** Barra de pestañas fija abajo en móvil (Inicio, Biblioteca, +, Por leer, Ajustes). */
export function SiteBottomNav() {
  return (
    <Suspense fallback={null}>
      <SignedInBottomNav />
    </Suspense>
  );
}

/** La inicial del usuario; al abrirla muestra su nombre, su correo, los ajustes y "Cerrar sesión" (y volver al tema del sistema si se eligió otro). */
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
        <div className="pt-1">
          <UserMenuLink href="/settings">
            <SettingsIcon className="size-4" />
            Ajustes
          </UserMenuLink>
          <ThemeSystemReset />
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
        <Link href="/" className="flex shrink-0 items-center gap-2 font-semibold whitespace-nowrap">
          <span aria-hidden className="text-xl">
            📚
          </span>
          <span>Ex Libris</span>
        </Link>
        <Suspense fallback={null}>
          <SignedInNav />
        </Suspense>
      </div>
    </header>
  );
}
