import type { Metadata } from "next";
import { Suspense } from "react";
import { BookForm, BookFormSkeleton } from "@/components/book-form/book-form";
import {
  getAuthorCountries,
  getAuthorPhotos,
  getAuthors,
  getCurrentYear,
  getGenres,
} from "@/lib/collection";

export const metadata: Metadata = { title: "Añadir libro" };

export default function NewBookPage() {
  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Añadir un libro</h1>
        <p className="mt-1 text-stone-600 dark:text-stone-400">
          Registra un libro que hayas leído o que estés leyendo.
        </p>
      </div>
      <Suspense fallback={<BookFormSkeleton />}>
        <NewBookForm />
      </Suspense>
    </div>
  );
}

async function NewBookForm() {
  const [currentYear, genres, authors, authorCountries, authorPhotos] = await Promise.all([
    getCurrentYear(),
    getGenres(),
    getAuthors(),
    getAuthorCountries(),
    getAuthorPhotos(),
  ]);
  return (
    <BookForm
      currentYear={currentYear}
      genres={genres}
      authors={authors}
      authorCountries={authorCountries}
      authorPhotos={authorPhotos}
    />
  );
}
