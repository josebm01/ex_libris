import Link from "next/link";
import { Suspense } from "react";
import { getCollectionCount } from "@/lib/collection";
import { NavLinks, StaticNavLinks } from "@/components/layout/nav-links";

async function CollectionCount() {
  const count = await getCollectionCount();
  if (count === 0) return null;
  return (
    <span className="ml-1.5 rounded-full bg-emerald-600 px-1.5 py-0.5 text-[10px] font-semibold text-white">
      {count}
    </span>
  );
}

export function SiteHeader() {
  const count = (
    <Suspense fallback={null}>
      <CollectionCount />
    </Suspense>
  );
  return (
    <header className="sticky top-0 z-10 border-b border-stone-200 bg-stone-50/90 backdrop-blur dark:border-stone-800 dark:bg-stone-950/90">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3">
        <Link href="/" className="flex items-center gap-2 font-semibold">
          <span aria-hidden className="text-xl">
            📚
          </span>
          <span className="hidden sm:inline">Ex Libris</span>
        </Link>
        <nav className="flex items-center gap-1">
          {/* usePathname se suspende en /book/[id] (parámetro desconocido al compilar). */}
          <Suspense fallback={<StaticNavLinks count={count} />}>
            <NavLinks count={count} />
          </Suspense>
        </nav>
      </div>
    </header>
  );
}
