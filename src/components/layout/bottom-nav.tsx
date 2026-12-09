"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookmarkIcon,
  HomeIcon,
  LibraryIcon,
  PlusIcon,
  SettingsIcon,
} from "@/components/layout/nav-icons";

type Props = {
  /** Insignia con el número de libros de la biblioteca, renderizada en el servidor. */
  count: React.ReactNode;
  /** Insignia con el número de libros por leer, renderizada en el servidor. */
  toReadCount: React.ReactNode;
};

/** Barra sin estado activo, usada como fallback de Suspense. */
export function StaticBottomNav(props: Props) {
  return <Tabs {...props} pathname={null} />;
}

export function BottomNav(props: Props) {
  return <Tabs {...props} pathname={usePathname()} />;
}

function Tabs({ count, toReadCount, pathname }: Props & { pathname: string | null }) {
  return (
    <>
      <Tab href="/" label="Inicio" icon={<HomeIcon />} active={pathname === "/"} />
      <Tab
        href="/library"
        label="Biblioteca"
        icon={<LibraryIcon />}
        badge={count}
        active={pathname === "/library"}
      />
      <Link
        href="/book/new"
        aria-label="Añadir libro"
        aria-current={pathname === "/book/new" ? "page" : undefined}
        className="mx-auto -mt-6 flex size-14 items-center justify-center rounded-full bg-emerald-600 text-white shadow-lg ring-4 ring-stone-50 transition-colors hover:bg-emerald-700 aria-[current=page]:bg-emerald-700 dark:ring-stone-950"
      >
        <PlusIcon className="size-7" />
      </Link>
      <Tab
        href="/to-read"
        label="Por leer"
        icon={<BookmarkIcon />}
        badge={toReadCount}
        active={pathname === "/to-read" || !!pathname?.startsWith("/to-read/")}
      />
      <Tab
        href="/settings"
        label="Ajustes"
        icon={<SettingsIcon />}
        active={pathname === "/settings"}
      />
    </>
  );
}

function Tab({
  href,
  label,
  icon,
  badge,
  active,
}: {
  href: string;
  label: string;
  icon: React.ReactNode;
  badge?: React.ReactNode;
  active: boolean;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`flex flex-col items-center justify-center gap-0.5 py-1 text-[11px] font-medium transition-colors ${
        active
          ? "text-stone-900 dark:text-white"
          : "text-stone-500 hover:text-stone-800 dark:text-stone-400 dark:hover:text-stone-200"
      }`}
    >
      <span className="relative">
        {icon}
        {badge}
      </span>
      {label}
    </Link>
  );
}
