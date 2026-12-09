import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BookForm, BookFormSkeleton } from "@/components/book-form/book-form";
import { MissingBook } from "@/components/book/book-detail";
import {
  getAuthorCountries,
  getAuthorPhotos,
  getAuthors,
  getCollectionBook,
  getCurrentYear,
  getGenres,
} from "@/lib/collection";

export const metadata: Metadata = { title: "Editar libro" };

export default function EditBookPage({ params }: PageProps<"/book/[id]/edit">) {
  return (
    <div className="flex flex-col gap-8">
      <div>
        <Link
          href="/library"
          className="text-sm text-stone-600 hover:text-stone-900 hover:underline dark:text-stone-400 dark:hover:text-stone-100"
        >
          ← Biblioteca
        </Link>
        <h1 className="mt-4 text-3xl font-bold tracking-tight">Editar libro</h1>
      </div>
      <Suspense fallback={<BookFormSkeleton />}>
        <EditBookFormForParams params={params} />
      </Suspense>
    </div>
  );
}

async function EditBookFormForParams({
  params,
}: {
  params: PageProps<"/book/[id]/edit">["params"];
}) {
  const { id } = await params;
  const [book, currentYear, genres, authors, authorCountries, authorPhotos] =
    await Promise.all([
      getCollectionBook(id),
      getCurrentYear(),
      getGenres(),
      getAuthors(),
      getAuthorCountries(),
      getAuthorPhotos(),
    ]);
  if (!book) return <MissingBook />;
  return (
    <BookForm
      key={book.id}
      book={book}
      currentYear={currentYear}
      genres={genres}
      authors={authors}
      authorCountries={authorCountries}
      authorPhotos={authorPhotos}
    />
  );
}
