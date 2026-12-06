import Link from "next/link";
import type { Book } from "@/lib/types";
import { BookCover } from "./book-cover";

/**
 * Books standing on wooden shelves. The shelves are drawn by the container's
 * background (see `.bookshelf` in globals.css), so every row gets a full-width
 * board no matter how many books fit in it.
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

function ShelfBook({ book }: { book: Book }) {
  const author = book.authors.length ? book.authors.join(", ") : "Autor desconocido";
  return (
    <Link
      href={`/book/${book.id}`}
      aria-label={`${book.title}, de ${author}`}
      className="group relative block w-full outline-none"
      // Real books aren't all the same size: vary the height a little.
      style={{ maxWidth: `calc(var(--book-w) * ${heightFactor(book.id)})` }}
    >
      <div className="shelf-book transition-transform duration-200 group-hover:-translate-y-2 group-focus-visible:-translate-y-2">
        <BookCover
          coverImage={book.coverImage}
          title={book.title}
          className="rounded-none shadow-none"
        />
      </div>
      <div
        role="tooltip"
        className="pointer-events-none absolute bottom-full left-1/2 z-20 mb-3 hidden w-max max-w-48 -translate-x-1/2 rounded-md bg-stone-900 px-2.5 py-1.5 text-center text-xs text-white shadow-lg group-hover:block group-focus-visible:block dark:bg-stone-100 dark:text-stone-900"
      >
        <p className="line-clamp-2 font-semibold">{book.title}</p>
        <p className="line-clamp-1 opacity-75">
          {author}
          {book.firstPublishYear ? ` · ${book.firstPublishYear}` : ""}
        </p>
      </div>
    </Link>
  );
}

/** A stable size between 88% and 100% derived from the book id. */
function heightFactor(id: string) {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) | 0;
  return (0.88 + (Math.abs(hash) % 13) / 100).toFixed(2);
}
