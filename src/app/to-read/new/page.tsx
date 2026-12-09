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

export const metadata: Metadata = { title: "Añadir a Por leer" };

/** El formulario de siempre, empezando en "Quiero leerlo". */
export default function NewToReadPage() {
  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Añadir a Por leer</h1>
        <p className="mt-1 text-stone-600 dark:text-stone-400">
          Apunta un libro que quieres leer. Cuando lo empieces, márcalo y pasará
          a tu biblioteca.
        </p>
      </div>
      <Suspense fallback={<BookFormSkeleton />}>
        <NewToReadForm />
      </Suspense>
    </div>
  );
}

async function NewToReadForm() {
  const [currentYear, genres, authors, authorCountries, authorPhotos] = await Promise.all([
    getCurrentYear(),
    getGenres(),
    getAuthors(),
    getAuthorCountries(),
    getAuthorPhotos(),
  ]);
  return (
    <BookForm
      initialStatus="want"
      currentYear={currentYear}
      genres={genres}
      authors={authors}
      authorCountries={authorCountries}
      authorPhotos={authorPhotos}
    />
  );
}
