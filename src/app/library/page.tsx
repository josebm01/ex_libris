import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EmptyLibrary } from "@/components/empty-library";
import { LibraryView } from "@/components/library-view";
import { getCollection } from "@/lib/collection";

export const metadata: Metadata = { title: "Biblioteca" };

export default function LibraryPage() {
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
        <Library />
      </Suspense>
    </div>
  );
}

async function Library() {
  const books = await getCollection();
  if (books.length === 0) return <EmptyLibrary />;
  return <LibraryView books={books} />;
}

function ShelfSkeleton() {
  return (
    <div className="flex animate-pulse flex-col gap-6">
      <div className="h-8 rounded-md bg-stone-200 dark:bg-stone-800" />
      <div className="h-[428px] rounded-md bg-stone-200 dark:bg-stone-800" />
    </div>
  );
}
