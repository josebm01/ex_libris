import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyLibrary } from "@/components/library/empty-library";
import { LibraryView, type LibraryLayout } from "@/components/library/library-view";
import { getCollection, getCurrentYear } from "@/lib/collection";

export const metadata: Metadata = { title: "Biblioteca" };

export default function LibraryPage({ searchParams }: PageProps<"/library">) {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Biblioteca</h1>
          <p className="mt-1 text-stone-600 dark:text-stone-400">
            Todos los libros que has leído. Selecciona uno para ver su detalle.
          </p>
        </div>
        <Link
          href="/book/new"
          className="shrink-0 self-start rounded-md border border-stone-300 px-4 py-2 text-sm font-medium hover:bg-stone-100 sm:self-auto dark:border-stone-700 dark:hover:bg-stone-900"
        >
          + Añadir libro
        </Link>
      </div>
      <Suspense fallback={<ShelfSkeleton />}>
        <Library searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Library({
  searchParams,
}: {
  searchParams: PageProps<"/library">["searchParams"];
}) {

  const [books, currentYear, { view, vista, year }] = await Promise.all([
    getCollection(),
    getCurrentYear(),
    searchParams,
  ]);

  if (books.length === 0) return <EmptyLibrary />;

  // ?vista=lomos fue la primera forma: los enlaces viejos aún abren los lomos.
  const layout: LibraryLayout =
    view === "spines" || vista === "lomos"
      ? "spines"
      : view === "list" || view === "authors"
        ? view
        : "covers";

  // ?year=2026, ?year=none (sin año de lectura) o ?year=reading (leyendo
  // ahora); cualquier otra cosa, todos.
  const readYear =
    year === "none" || year === "reading" || (typeof year === "string" && /^\d{4}$/.test(year))
      ? year
      : "";

  return (
    <LibraryView
      books={books}
      currentYear={currentYear}
      initialLayout={layout}
      initialReadYear={readYear}
    />
  );
}

function ShelfSkeleton() {
  return (
    <div className="flex animate-pulse flex-col gap-6">
      <div className="h-8 rounded-md bg-stone-200 dark:bg-stone-800" />
      <div className="h-107 rounded-md bg-stone-200 dark:bg-stone-800" />
    </div>
  );
}
