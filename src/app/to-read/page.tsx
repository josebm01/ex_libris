import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ToReadList } from "@/components/to-read/to-read-list";
import { getToReadList } from "@/lib/collection";

export const metadata: Metadata = { title: "Por leer" };

export default function ToReadPage() {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Por leer</h1>
          <p className="mt-1 text-stone-600 dark:text-stone-400">
            Los libros que quieres leer. Cuando empieces o termines uno, pasa a
            tu biblioteca.
          </p>
        </div>
        <Link
          href="/to-read/new"
          className="shrink-0 self-start rounded-md bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-700 sm:self-auto dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-stone-300"
        >
          + Añadir a la lista
        </Link>
      </div>
      <Suspense fallback={<ListSkeleton />}>
        <ToRead />
      </Suspense>
    </div>
  );
}

async function ToRead() {
  const books = await getToReadList();

  if (books.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-stone-300 px-6 py-16 text-center dark:border-stone-700">
        <p className="font-semibold">Tu lista está vacía</p>
        <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
          Apunta los libros que quieres leer para no olvidarlos.
        </p>
        <Link
          href="/to-read/new"
          className="mt-4 inline-block rounded-md bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-700 dark:bg-stone-100 dark:text-stone-900"
        >
          + Añadir a la lista
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-stone-600 dark:text-stone-400">
        {books.length} {books.length === 1 ? "libro" : "libros"} en tu lista
      </p>
      {/* getToReadList() devuelve primero los añadidos más recientemente. */}
      <ToReadList books={books} />
    </div>
  );
}

function ListSkeleton() {
  return (
    <div className="flex animate-pulse flex-col gap-3">
      <div className="h-5 w-40 rounded bg-stone-200 dark:bg-stone-800" />
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-28 rounded-lg bg-stone-200 dark:bg-stone-800" />
      ))}
    </div>
  );
}
