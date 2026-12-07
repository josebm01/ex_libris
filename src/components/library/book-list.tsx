import Link from "next/link";
import { countryFlag, countryName } from "@/lib/countries";
import { ratingLabel, ratingStars } from "@/lib/rating";
import type { Book } from "@/lib/types";
import { BookCover } from "@/components/book/book-cover";

/**
 * La biblioteca como lista: una fila por libro con su portada, autores, los datos
 * principales y el comienzo de la descripción. Cada fila abre el libro.
 */
export function BookList({ books }: { books: Book[] }) {
  return (
    <ul
      aria-label="Lista de libros"
      className="divide-y divide-stone-200 overflow-hidden rounded-lg border border-stone-200 bg-white dark:divide-stone-800 dark:border-stone-800 dark:bg-stone-900"
    >
      {books.map((book) => (
        <li key={book.id}>
          <BookRow book={book} />
        </li>
      ))}
    </ul>
  );
}

function BookRow({ book }: { book: Book }) {
  const facts = [
    book.firstPublishYear && `Publicado en ${book.firstPublishYear}`,
    book.pages && `${book.pages.toLocaleString("es")} páginas`,
    book.readYear ? `Leído en ${book.readYear}` : "Año de lectura sin indicar",
  ].filter(Boolean);

  return (
    <Link
      href={`/book/${book.id}`}
      className="flex gap-4 p-4 outline-none hover:bg-stone-50 focus-visible:bg-stone-50 focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:ring-inset sm:gap-5 dark:hover:bg-stone-800/60 dark:focus-visible:bg-stone-800/60"
    >
      <div className="w-14 shrink-0 sm:w-20">
        <BookCover coverImage={book.coverImage} title={book.title} className="rounded-sm" />
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
          <h2 className="font-semibold leading-snug text-stone-900 dark:text-stone-100">
            {book.title}
          </h2>
          {book.rating ? (
            <p className="shrink-0 text-sm tracking-widest text-amber-500">
              <span aria-hidden>{ratingStars(book.rating)}</span>
              <span className="sr-only">{ratingLabel(book.rating)}</span>
            </p>
          ) : (
            <p className="shrink-0 text-xs text-stone-500">Sin calificar</p>
          )}
        </div>

        <p className="text-sm text-stone-700 dark:text-stone-300">
          {book.authors.length === 0
            ? "Autor desconocido"
            : book.authors.map((author, i) => {
                const country = book.authorCountries[author];
                return (
                  <span key={author}>
                    {i > 0 && ", "}
                    {author}
                    {country && (
                      <span title={countryName(country)}>
                        {" "}
                        <span aria-hidden>{countryFlag(country)}</span>
                        <span className="sr-only">({countryName(country)})</span>
                      </span>
                    )}
                  </span>
                );
              })}
        </p>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-500">
          {book.genre && (
            <span className="rounded-full bg-stone-100 px-2 py-0.5 font-medium text-stone-700 dark:bg-stone-800 dark:text-stone-300">
              {book.genre.name}
            </span>
          )}
          {facts.map((fact, i) => (
            <span key={i}>{fact}</span>
          ))}
        </div>

        {book.description && (
          <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-stone-600 dark:text-stone-400">
            {book.description}
          </p>
        )}
      </div>
    </Link>
  );
}
