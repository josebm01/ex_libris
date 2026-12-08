import Link from "next/link";
import { ratingLabel, ratingStars } from "@/lib/rating";
import type { Book } from "@/lib/types";
import { BookCover } from "@/components/book/book-cover";

/**
 * Libros de pie en repisas de madera. Las repisas las dibuja el fondo del
 * contenedor (ver `.bookshelf` en globals.css), así que cada fila tiene una tabla
 * de ancho completo sin importar cuántos libros quepan en ella.
 */
export function Bookshelf({ books }: { books: Book[] }) {
  return (
    <ul className="bookshelf" aria-label="Estante de libros">
      {books.map((book) => (
        <li key={book.id} className="flex items-end justify-center">
          <ShelfBook book={book} />
        </li>
      ))}
    </ul>
  );
}

export function bookAuthor(book: Book) {
  return book.authors.length ? book.authors.join(", ") : "Autor desconocido";
}

function ShelfBook({ book }: { book: Book }) {
  const author = bookAuthor(book);
  return (
    <Link
      href={`/book/${book.id}`}
      aria-label={`${book.title}, de ${author}`}
      className="group relative block w-full outline-none"
      // Los libros reales no son todos del mismo tamaño: variamos un poco la altura.
      style={{ maxWidth: `calc(var(--book-w) * ${heightFactor(book.id)})` }}
    >
      <div className="shelf-book transition-transform duration-200 group-hover:-translate-y-2 group-focus-visible:-translate-y-2">
        <BookCover
          coverImage={book.coverImage}
          title={book.title}
          className="rounded-none shadow-none"
        />
      </div>
      <BookTooltip book={book} />
    </Link>
  );
}

/** Título, autor y calificación sobre un libro al pasar el cursor o enfocarlo con el teclado. */
export function BookTooltip({ book }: { book: Book }) {
  return (
    <div
      role="tooltip"
      className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-3 hidden w-max max-w-48 -translate-x-1/2 rounded-md bg-stone-900 px-2.5 py-1.5 text-center text-xs text-white shadow-lg group-hover:block group-focus-visible:block dark:bg-stone-100 dark:text-stone-900"
    >
      <p className="line-clamp-2 font-semibold">{book.title}</p>
      <p className="line-clamp-1 opacity-75">
        {bookAuthor(book)}
        {book.firstPublishYear ? ` · ${book.firstPublishYear}` : ""}
      </p>
      {book.status === "reading" && (
        <p className="font-medium text-emerald-300 dark:text-emerald-700">Leyendo ahora</p>
      )}
      {book.rating && (
        <p className="tracking-widest text-amber-400 dark:text-amber-500">
          <span aria-hidden>{ratingStars(book.rating)}</span>
          <span className="sr-only">{ratingLabel(book.rating)}</span>
        </p>
      )}
    </div>
  );
}

/** Un tamaño estable entre el 88% y el 100% derivado del id del libro. */
function heightFactor(id: string) {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) | 0;
  return (0.88 + (Math.abs(hash) % 13) / 100).toFixed(2);
}
