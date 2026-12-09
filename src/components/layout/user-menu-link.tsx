"use client";

import Link from "next/link";

/**
 * Enlace dentro del menú de usuario (un <details>). La cabecera no se vuelve a
 * montar al navegar, así que el menú se cierra a mano al elegir el enlace.
 */
export function UserMenuLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      onClick={(event) => event.currentTarget.closest("details")?.removeAttribute("open")}
      className="flex w-full items-center gap-2 rounded px-3 py-2 text-sm text-stone-700 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-800"
    >
      {children}
    </Link>
  );
}
