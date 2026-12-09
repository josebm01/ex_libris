"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const linkClass = (active: boolean) =>
  `flex items-center rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
    active
      ? "bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900"
      : "text-stone-700 hover:bg-stone-200 dark:text-stone-300 dark:hover:bg-stone-800"
  }`;

type Props = {
  /** Insignia con el número de libros de la biblioteca, renderizada en el servidor. */
  count: React.ReactNode;
  /** Insignia con el número de libros por leer, renderizada en el servidor. */
  toReadCount: React.ReactNode;
  /** En columna (menú móvil): el enlace de ajustes muestra también su texto. */
  vertical?: boolean;
};

/** Enlaces sin estado activo, usados como fallback de Suspense. */
export function StaticNavLinks(props: Props) {
  return <Links {...props} pathname={null} />;
}

export function NavLinks(props: Props) {
  return <Links {...props} pathname={usePathname()} />;
}

function Links({ count, toReadCount, vertical = false, pathname }: Props & { pathname: string | null }) {
  return (
    <>
      <Link href="/" className={linkClass(pathname === "/")}>
        Inicio
      </Link>
      <Link href="/library" className={linkClass(pathname === "/library")}>
        Biblioteca
        {count}
      </Link>
      <Link
        href="/to-read"
        className={linkClass(pathname === "/to-read" || !!pathname?.startsWith("/to-read/"))}
      >
        Por leer
        {toReadCount}
      </Link>
      <Link href="/book/new" className={linkClass(pathname === "/book/new")}>
        + Añadir
      </Link>
      <Link href="/settings" title="Ajustes" className={linkClass(pathname === "/settings")}>
        <span aria-hidden className="flex h-5 items-center">
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
        </span>
        <span className={vertical ? "ml-2" : "sr-only"}>Ajustes</span>
      </Link>
    </>
  );
}
