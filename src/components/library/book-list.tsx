import Link from "next/link";
import { countryFlag, countryName } from "@/lib/countries";
import { ratingLabel, ratingStars } from "@/lib/rating";
import { readingLabel } from "@/lib/reading-date";
import type { Book } from "@/lib/types";
import { AuthorAvatar } from "@/components/book/author-avatar";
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
      {
        books.map((book) => (
          <li key={book.id}>
            <BookRow book={book} />
          </li>
        ))
      }
    </ul>
  );
}

function BookRow({ book }: { book: Book }) {

  const facts = [
    book.firstPublishYear && `Publicado en ${book.firstPublishYear}`,
    book.pages && `${book.pages.toLocaleString("es")} páginas`,
    readingLabel(book),
  ].filter(Boolean);

  return (
    <Link
      href={`/book/${book.id}`}
      className="group flex gap-4 p-4 outline-none hover:bg-stone-50 focus-visible:bg-stone-50 focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:ring-inset sm:gap-5 dark:hover:bg-stone-800/60 dark:focus-visible:bg-stone-800/60"
    >
      <div className="w-14 shrink-0 sm:w-20">
        <BookCover coverImage={book.coverImage} title={book.title} className="rounded-sm" />
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <div className="flex flex-col gap-1">
          <h2 className="font-semibold leading-snug text-stone-900 dark:text-stone-100">
            {book.title}
          </h2>
          {/* Desde sm la calificación va en la columna de la derecha. */}
          <Rating rating={book.rating} className="sm:hidden" />
        </div>

        {book.authors.length === 0 ? (
          <p className="text-sm text-stone-700 dark:text-stone-300">Autor desconocido</p>
        ) : (
          <ul
            aria-label="Autores"
            className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-stone-700 dark:text-stone-300"
          >
            {book.authors.map((author) => {
              const country = book.authorCountries[author];
              return (
                <li key={author} className="flex min-w-0 items-center gap-2">
                  {/* En celulares no cabe el cuadro de la derecha: un círculo junto al nombre.
                      Las iniciales miden 0.7em del texto (text-sm): unos 10px en el círculo. */}
                  <span className="sm:hidden">
                    <AuthorAvatar name={author} src={book.authorPhotos[author]} className="size-6" />
                  </span>
                  <span className="truncate">
                    {author}
                    {country && (
                      <span title={countryName(country)}>
                        {" "}
                        <span aria-hidden>{countryFlag(country)}</span>
                        <span className="sr-only">({countryName(country)})</span>
                      </span>
                    )}
                  </span>
                </li>
              );
            })}
          </ul>
        )}

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-500">
          {book.genres.map((genre) => (
            <span
              key={genre.id}
              className="rounded-full bg-stone-100 px-2 py-0.5 font-medium text-stone-700 dark:bg-stone-800 dark:text-stone-300"
            >
              {genre.name}
            </span>
          ))}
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

      <div className="hidden shrink-0 flex-col items-end gap-3 sm:flex">
        <Rating rating={book.rating} />
        <AuthorPhotos book={book} />
      </div>
    </Link>
  );
}

function Rating({ rating, className = "" }: { rating: number | null; className?: string }) {
  return rating ? (
    <p className={`shrink-0 text-sm tracking-widest text-amber-500 ${className}`}>
      <span aria-hidden>{ratingStars(rating)}</span>
      <span className="sr-only">{ratingLabel(rating)}</span>
    </p>
  ) : (
    <p className={`shrink-0 text-xs text-stone-500 ${className}`}>Sin calificar</p>
  );
}

/**
 * Las fotos de los autores en cuadros, solo de los que tienen. Con varios, se
 * superponen un poco para que la columna no crezca. Decorativas: los nombres
 * están en la fila.
 */
function AuthorPhotos({ book }: { book: Book }) {
  const withPhoto = book.authors.filter((a) => book.authorPhotos[a]).slice(0, 3);
  if (withPhoto.length === 0) return null;
  return (
    <div aria-hidden className="flex -space-x-5">
      {withPhoto.map((author) => (
        <span
          key={author}
          title={author}
          className="rounded-2xl ring-4 ring-white group-hover:ring-stone-50 group-focus-visible:ring-stone-50 dark:ring-stone-900 dark:group-hover:ring-[color-mix(in_oklab,var(--color-stone-800)_60%,var(--color-stone-900))] dark:group-focus-visible:ring-[color-mix(in_oklab,var(--color-stone-800)_60%,var(--color-stone-900))]"
        >
          <AuthorAvatar
            name={author}
            src={book.authorPhotos[author]}
            className="size-20"
            shape="rounded-2xl"
          />
        </span>
      ))}
    </div>
  );
}
