import type { Book } from "./types";

export type MonthCount = {
  /** "2026-12" */
  key: string;
  /** Short month name, e.g. "dic". */
  label: string;
  /** Full label for tooltips and the table view, e.g. "diciembre de 2026". */
  fullLabel: string;
  count: number;
};

export type NamedCount = { name: string; count: number };

export type LibraryStats = {
  total: number;
  /** Books read this year (by `readYear`, not by when they were added). */
  thisYear: number;
  thisMonth: number;
  year: number;
  /** Months elapsed this year, including the current one (1–12). */
  monthsThisYear: number;
  authorCount: number;
  topAuthors: NamedCount[];
  /** Sum of pages over the books that have them. */
  pages: number;
  booksWithPages: number;
  oldestYear: number | null;
  newestYear: number | null;
  /**
   * Books read per month over the last 12 months, oldest first. Only the
   * year is stored, so a book counts in the month it was added, and only if
   * it was read that same year.
   */
  monthly: MonthCount[];
  /** Books per year read, most recent first; null year = doesn't remember. */
  readYears: { year: number | null; count: number }[];
  /** Books per decade of first publication, oldest first. */
  decades: NamedCount[];
  /** Books per genre, most read first; null name = without a genre. */
  genres: { name: string | null; count: number }[];
};

const monthKey = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;

/** Summary of the collection. `now` must come after a dynamic API call. */
export function getLibraryStats(
  books: Book[],
  now: Date,
): LibraryStats {
  const year = now.getFullYear();
  const currentMonth = monthKey(now);

  // Last 12 months, oldest first.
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

  const authors = new Map<string, NamedCount>();
  const decades = new Map<number, number>();
  const readYears = new Map<number | null, number>();
  const genres = new Map<string | null, number>();
  let thisYear = 0;
  let thisMonth = 0;
  let pages = 0;
  let booksWithPages = 0;
  let oldestYear: number | null = null;
  let newestYear: number | null = null;

  for (const book of books) {
    const added = new Date(book.addedAt);
    readYears.set(book.readYear, (readYears.get(book.readYear) ?? 0) + 1);
    const genre = book.genre?.name ?? null;
    genres.set(genre, (genres.get(genre) ?? 0) + 1);
    if (book.readYear === year) thisYear++;

    // Books read in an earlier year (or unknown) don't count for the month
    // they were added in.
    if (book.readYear === added.getFullYear()) {
      const key = monthKey(added);
      if (key === currentMonth) thisMonth++;
      const i = monthIndex.get(key);
      if (i !== undefined) monthly[i].count++;
    }

    // Group spelling variants ("García Márquez" / "garcia marquez").
    for (const name of new Set(book.authors)) {
      const id = name
        .normalize("NFD")
        .replace(/\p{Diacritic}/gu, "")
        .toLocaleLowerCase("es")
        .trim();
      const entry = authors.get(id);
      if (entry) entry.count++;
      else authors.set(id, { name, count: 1 });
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
  };
}
