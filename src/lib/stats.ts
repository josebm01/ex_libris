import { authorKey } from "./authors";
import type { Book } from "./types";

export type MonthCount = {
  /** "2026-12" */
  key: string;
  /** Nombre corto del mes, p. ej. "dic". */
  label: string;
  /** Etiqueta completa para tooltips y la vista de tabla, p. ej. "diciembre de 2026". */
  fullLabel: string;
  count: number;
};

export type NamedCount = { name: string; count: number };

/** Un autor con cuántos libros suyos se han leído y su foto, si tiene. */
export type AuthorCount = NamedCount & { photo: string | null };

export type LibraryStats = {
  /**
   * Libros terminados. Los que se están leyendo no cuentan en nada más que
   * `reading`; los que están por leer, en nada.
   */
  total: number;
  /** Libros que se están leyendo ahora. */
  reading: number;
  /** Libros terminados este año (según su fecha de fin, no según cuándo se añadieron). */
  thisYear: number;
  thisMonth: number;
  year: number;
  /** Meses transcurridos este año, incluido el actual (1–12). */
  monthsThisYear: number;
  authorCount: number;
  topAuthors: AuthorCount[];
  /** Suma de páginas de los libros que las tienen. */
  pages: number;
  booksWithPages: number;
  oldestYear: number | null;
  newestYear: number | null;
  /**
   * Libros terminados por mes en los últimos 12 meses, del más antiguo al más
   * reciente. Solo cuentan los que tienen el mes de fin: de los que solo
   * tienen el año no se sabe en qué mes van.
   */
  monthly: MonthCount[];
  /** Libros por año de lectura, el más reciente primero; año null = no recuerda. */
  readYears: { year: number | null; count: number }[];
  /** Libros por década de primera publicación, la más antigua primero. */
  decades: NamedCount[];
  /**
   * Libros por género, el más leído primero; nombre null = sin género. Un
   * libro con varios géneros cuenta en cada uno.
   */
  genres: { name: string | null; count: number }[];
  /** Libros por calificación, 5 estrellas primero; null = sin calificar. */
  ratings: { stars: number | null; count: number }[];
  /** Calificación media de los libros calificados; null si no hay ninguno. */
  averageRating: number | null;
  /**
   * Libros por país del autor, el más leído primero; null = ningún autor con
   * país. Un libro de autores de dos países cuenta en ambos.
   */
  countries: { code: string | null; count: number }[];
};

const monthKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

/** Resumen de la colección. `now` debe obtenerse después de una API dinámica. */
export function getLibraryStats(
  allBooks: Book[],
  now: Date,
): LibraryStats {
  const books = allBooks.filter((b) => b.status === "read");
  const year = now.getFullYear();
  const currentMonth = monthKey(now);

  // Últimos 12 meses, el más antiguo primero.
  const monthly: MonthCount[] = Array.from({ length: 12 }, (_, i) => {
    const d = new Date(year, now.getMonth() - 11 + i, 1);
    return {
      key: monthKey(d),
      label: d.toLocaleDateString("es", { month: "short" }).replace(".", ""),
      fullLabel: d.toLocaleDateString("es", { month: "long", year: "numeric" }),
      count: 0,
    };
  });
  const monthIndex = new Map(monthly.map((m, i) => [m.key, i]));

  const authors = new Map<string, AuthorCount>();
  const decades = new Map<number, number>();
  const readYears = new Map<number | null, number>();
  const genres = new Map<string | null, number>();
  const ratings = new Map<number | null, number>();
  const countries = new Map<string | null, number>();
  let ratingSum = 0;
  let rated = 0;
  let thisYear = 0;
  let thisMonth = 0;
  let pages = 0;
  let booksWithPages = 0;
  let oldestYear: number | null = null;
  let newestYear: number | null = null;

  for (const book of books) {
    const finished = book.finishedOn;
    const readYear = finished?.year ?? null;
    readYears.set(readYear, (readYears.get(readYear) ?? 0) + 1);
    // Un libro con varios géneros cuenta en cada uno.
    for (const genre of book.genres.length > 0 ? book.genres.map((g) => g.name) : [null]) {
      genres.set(genre, (genres.get(genre) ?? 0) + 1);
    }
    if (readYear === year) thisYear++;

    ratings.set(book.rating, (ratings.get(book.rating) ?? 0) + 1);
    if (book.rating) {
      ratingSum += book.rating;
      rated++;
    }

    const codes = new Set<string | null>(Object.values(book.authorCountries));
    if (codes.size === 0) codes.add(null);
    for (const code of codes) countries.set(code, (countries.get(code) ?? 0) + 1);

    if (finished?.month) {
      const key = `${finished.year}-${String(finished.month).padStart(2, "0")}`;
      if (key === currentMonth) thisMonth++;
      const i = monthIndex.get(key);
      if (i !== undefined) monthly[i].count++;
    }

    // Agrupa variantes de escritura ("García Márquez" / "garcia marquez").
    for (const name of new Set(book.authors)) {
      const id = authorKey(name);
      const photo = book.authorPhotos[name] ?? null;
      const entry = authors.get(id);
      if (entry) {
        entry.count++;
        entry.photo ??= photo;
      } else {
        authors.set(id, { name, count: 1, photo });
      }
    }

    if (book.pages) {
      pages += book.pages;
      booksWithPages++;
    }

    const published = book.firstPublishYear;
    if (published) {
      oldestYear = oldestYear === null ? published : Math.min(oldestYear, published);
      newestYear = newestYear === null ? published : Math.max(newestYear, published);
      const decade = Math.floor(published / 10) * 10;
      decades.set(decade, (decades.get(decade) ?? 0) + 1);
    }
  }

  const topAuthors = [...authors.values()]
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, "es"))
    .slice(0, 5);

  return {
    total: books.length,
    reading: allBooks.filter((b) => b.status === "reading").length,
    thisYear,
    thisMonth,
    year,
    monthsThisYear: now.getMonth() + 1,
    authorCount: authors.size,
    topAuthors,
    pages,
    booksWithPages,
    oldestYear,
    newestYear,
    monthly,
    readYears: [...readYears.entries()]
      .sort(([a], [b]) => (b ?? -Infinity) - (a ?? -Infinity))
      .map(([year, count]) => ({ year, count })),
    decades: [...decades.entries()]
      .sort(([a], [b]) => a - b)
      .map(([decade, count]) => ({ name: `${decade}s`, count })),
    genres: [...genres.entries()]
      .sort(([a, x], [b, y]) => y - x || (a ?? "").localeCompare(b ?? "", "es"))
      .map(([name, count]) => ({ name, count })),
    ratings: [...ratings.entries()]
      .sort(([a], [b]) => (b ?? -Infinity) - (a ?? -Infinity))
      .map(([stars, count]) => ({ stars, count })),
    averageRating: rated > 0 ? ratingSum / rated : null,
    countries: [...countries.entries()]
      .sort(([a, x], [b, y]) => y - x || (a ?? "").localeCompare(b ?? ""))
      .map(([code, count]) => ({ code, count })),
  };
}
