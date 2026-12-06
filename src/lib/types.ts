/** A genre from the configurable list (Ajustes). */
export type Genre = { id: number; name: string };

export type GenreWithCount = Genre & { bookCount: number };

/** A book in the library (a row of the `books` table, without the cover bytes). */
export type Book = {
  /** UUID. */
  id: string;
  title: string;
  authors: string[];
  firstPublishYear: number | null;
  /** URL of the uploaded cover (/book/{id}/cover), or null if it has none. */
  coverImage: string | null;
  description: string | null;
  notes: string | null;
  pages: number | null;
  /** Year the user read it; null if they don't remember. */
  readYear: number | null;
  genre: Genre | null;
  /** ISO date of when it was added. */
  addedAt: string;
};

/** What the user fills in to add or edit a book. */
export type BookInput = {
  title: string;
  authors: string[];
  firstPublishYear: number | null;
  pages: number | null;
  description: string | null;
  notes: string | null;
  readYear: number | null;
  genreId: number | null;
  /** A new cover as a data URL, null to remove it, undefined to keep it. */
  coverImage?: string | null;
};
