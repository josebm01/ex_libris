"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SettingsIcon } from "@/components/layout/nav-icons";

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
};

/** Enlaces sin estado activo, usados como fallback de Suspense. */
export function StaticNavLinks(props: Props) {
  return <Links {...props} pathname={null} />;
}

export function NavLinks(props: Props) {
  return <Links {...props} pathname={usePathname()} />;
}

function Links({ count, toReadCount, pathname }: Props & { pathname: string | null }) {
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
          <SettingsIcon className="h-4 w-4" />
        </span>
        <span className="sr-only">Ajustes</span>
      </Link>
    </>
  );
}
