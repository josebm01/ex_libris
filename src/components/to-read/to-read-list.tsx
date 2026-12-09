import Link from "next/link";
import type { Book } from "@/lib/types";
import { BookCover } from "@/components/book/book-cover";
import { ToReadQuickActions } from "@/components/book/to-read-panel";
import { bookAuthor } from "@/components/library/bookshelf";

/**
 * La lista "Por leer": una fila por libro que abre su página, con botones
 * para empezarlo o terminarlo hoy y pasarlo así a la biblioteca.
 */
export function ToReadList({ books }: { books: Book[] }) {
  return (
    <ul
      aria-label="Libros por leer"
      className="divide-y divide-stone-200 overflow-hidden rounded-lg border border-stone-200 bg-white dark:divide-stone-800 dark:border-stone-800 dark:bg-stone-900"
    >
      {books.map((book) => {
        const facts = [
          book.genres.map((g) => g.name).join(", "),
          book.firstPublishYear && `Publicado en ${book.firstPublishYear}`,
          book.pages && `${book.pages.toLocaleString("es")} páginas`,
        ].filter(Boolean);
        return (
          <li
            key={book.id}
            className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:gap-5"
          >
            <Link
              href={`/book/${book.id}`}
              className="group flex min-w-0 flex-1 gap-4 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-amber-400 sm:gap-5"
            >
              <div className="w-12 shrink-0 sm:w-16">
                <BookCover
                  coverImage={book.coverImage}
                  title={book.title}
                  className="rounded-sm"
                />
              </div>
              <div className="flex min-w-0 flex-col gap-1">
                <h2 className="font-semibold leading-snug text-stone-900 group-hover:underline dark:text-stone-100">
                  {book.title}
                </h2>
                <p className="text-sm text-stone-700 dark:text-stone-300">
                  {bookAuthor(book)}
                </p>
                {facts.length > 0 && (
                  <p className="text-xs text-stone-500">{facts.join(" · ")}</p>
                )}
                {book.notes && (
                  <p className="mt-1 line-clamp-2 text-sm text-stone-600 dark:text-stone-400">
                    {book.notes}
                  </p>
                )}
              </div>
            </Link>
            <ToReadQuickActions bookId={book.id} title={book.title} />
          </li>
        );
      })}
    </ul>
  );
}
