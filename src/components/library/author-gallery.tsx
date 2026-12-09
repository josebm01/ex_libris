import Link from "next/link";
import { authorKey } from "@/lib/authors";
import { countryFlag, countryName } from "@/lib/countries";
import type { Book } from "@/lib/types";
import { AuthorAvatar } from "@/components/book/author-avatar";
import { BookCover } from "@/components/book/book-cover";

export type AuthorSort = "books" | "name" | "read" | "rating";

export type AuthorEntry = {
  key: string;
  /** Como aparece en su primer libro de la lista. */
  name: string;
  photo: string | null;
  country: string | null;
  /** En el orden en que llegaron (el de la biblioteca). */
  books: Book[];
  /** Promedio de sus libros calificados; null si ninguno lo está. */
  rating: number | null;
};

/** Cuántas portadas pequeñas se muestran antes de "+N". */
const MAX_COVERS = 5;

/**
 * Agrupa los libros por autor, juntando variantes de escritura ("García
 * Márquez" / "garcia marquez") como en las estadísticas. Un libro con varios
 * autores aparece en cada uno; uno sin autor no aparece.
 *
 * `readOrder` da la fecha de lectura de un libro como número (la misma que usa
 * la biblioteca para "Leídos recientemente").
 */
export function groupAuthors(
  books: Book[],
  sort: AuthorSort,
  readOrder: (book: Book) => number,
): AuthorEntry[] {
  const byKey = new Map<string, AuthorEntry>();
  for (const book of books) {
    for (const name of new Set(book.authors)) {
      const key = authorKey(name);
      let entry = byKey.get(key);
      if (!entry) {
        entry = { key, name, photo: null, country: null, books: [], rating: null };
        byKey.set(key, entry);
      }
      entry.books.push(book);
      entry.photo ??= book.authorPhotos[name] ?? null;
      entry.country ??= book.authorCountries[name] ?? null;
    }
  }

  const authors = [...byKey.values()];
  for (const author of authors) {
    const rated = author.books.flatMap((b) => (b.rating ? [b.rating] : []));
    author.rating = rated.length ? rated.reduce((a, b) => a + b, 0) / rated.length : null;
  }

  const byName = (a: AuthorEntry, b: AuthorEntry) => a.name.localeCompare(b.name, "es");
  const lastRead = (a: AuthorEntry) => Math.max(...a.books.map(readOrder));
  return authors.sort((a, b) => {
    if (sort === "name") return byName(a, b);
    // Sin calificar al final; a igual promedio, el que tiene más libros.
    if (sort === "rating")
      return (b.rating ?? 0) - (a.rating ?? 0) || b.books.length - a.books.length || byName(a, b);
    // Infinity - Infinity es NaN: dos autores con libros en lectura empatan.
    if (sort === "read") return lastRead(b) - lastRead(a) || byName(a, b);
    return b.books.length - a.books.length || byName(a, b);
  });
}

/**
 * Los autores de la biblioteca como tarjetas con su foto (o sus iniciales).
 * La foto y el nombre llevan a sus libros; cada portada pequeña abre ese libro.
 */
export function AuthorGallery({
  authors,
  onSelect,
}: {
  authors: AuthorEntry[];
  /** Muestra los libros de ese autor en la biblioteca. */
  onSelect: (author: AuthorEntry) => void;
}) {
  return (
    <ul
      aria-label="Autores"
      className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 md:grid-cols-4 lg:grid-cols-5"
    >
      {authors.map((author) => (
        <li key={author.key}>
          <AuthorCard author={author} onSelect={onSelect} />
        </li>
      ))}
    </ul>
  );
}

function AuthorCard({
  author,
  onSelect,
}: {
  author: AuthorEntry;
  onSelect: (author: AuthorEntry) => void;
}) {

  const count = author.books.length;
  const hidden = count - MAX_COVERS;

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-lg border border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900">
      <button
        type="button"
        onClick={() => onSelect(author)}
        title={`Ver los libros de ${author.name}`}
        className="group flex flex-col text-left outline-none focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:ring-inset"
      >
        {/* Las iniciales miden 0.7em: aquí, grandes como la foto. */}
        <div className="overflow-hidden text-5xl">
          <AuthorAvatar
            name={author.name}
            src={author.photo}
            shape="rounded-none"
            className="aspect-square w-full transition-transform duration-300 group-hover:scale-105 motion-reduce:transition-none"
          />
        </div>
        <div className="flex flex-col gap-0.5 px-3 pt-3">
          <h2 className="line-clamp-2 font-semibold leading-snug text-stone-900 group-hover:underline dark:text-stone-100">
            {author.name}
          </h2>
          {author.country && (
            <p className="truncate text-xs text-stone-600 dark:text-stone-400">
              <span aria-hidden>{countryFlag(author.country)} </span>
              {countryName(author.country)}
            </p>
          )}
          <p className="text-xs text-stone-600 dark:text-stone-400">
            {count} {count === 1 ? "libro" : "libros"}
            {author.rating !== null && (
              <>
                {" · "}
                <span className="text-amber-500" aria-hidden>
                  ★
                </span>{" "}
                <span className="sr-only">calificación promedio </span>
                {author.rating.toLocaleString("es", { maximumFractionDigits: 1 })}
              </>
            )}
          </p>
        </div>
      </button>

      <ul aria-label={`Libros de ${author.name}`} className="mt-auto flex gap-1 p-3 pt-2.5">
        {author.books.slice(0, MAX_COVERS).map((book) => (
          <li key={book.id} className="w-7 shrink-0 sm:w-8">
            <Link
              href={`/book/${book.id}`}
              title={book.title}
              className="block rounded-sm outline-none hover:opacity-80 focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              {/* {book.coverImage ? (
                <BookCover coverImage={book.coverImage} title={book.title} className="rounded-sm" />
              ) : (
                // A este tamaño no cabe el título: basta un lomo liso con la inicial.
                <span className="grid aspect-2/3 w-full place-items-center rounded-sm bg-stone-200 text-[10px] font-semibold text-stone-500 shadow-sm dark:bg-stone-800 dark:text-stone-400">
                  {book.title.charAt(0).toLocaleUpperCase("es")}
                  <span className="sr-only">{book.title}</span>
                </span>
              )} */}
            </Link>
          </li>
        ))}
        {hidden > 0 && (
          <li className="flex items-center pl-1 text-xs text-stone-500 dark:text-stone-400">
            +{hidden}
          </li>
        )}
      </ul>
    </article>
  );
}
