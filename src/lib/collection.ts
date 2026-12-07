import "server-only";
import { connection } from "next/server";
import { authorKey, cleanAuthor } from "./authors";
import { isBookId } from "./book-id";
import { prisma } from "./prisma";
import type { Book, Genre, GenreWithCount } from "./types";

/** Todas las columnas menos los bytes de la portada, que sirve /book/[id]/cover. */
const bookSelect = {
  id: true,
  title: true,
  authors: true,
  firstPublishYear: true,
  description: true,
  notes: true,
  pages: true,
  readYear: true,
  rating: true,
  genre: { select: { id: true, name: true } },
  coverImageType: true,
  addedAt: true,
  updatedAt: true,
} as const;

type BookRow = {
  id: string;
  title: string;
  authors: string[];
  firstPublishYear: number | null;
  description: string | null;
  notes: string | null;
  pages: number | null;
  readYear: number | null;
  rating: number | null;
  genre: Genre | null;
  coverImageType: string | null;
  addedAt: Date;
  updatedAt: Date;
};

/** Clave de autor (ver authorKey) → código de país, para los autores que lo tienen. */
type CountriesByKey = Map<string, string>;

/** Los países conocidos de los autores dados, o de todos si no se indican. */
async function getCountriesByKey(names?: string[]): Promise<CountriesByKey> {
  if (names?.length === 0) return new Map();
  const rows = await prisma.author.findMany({
    where: {
      country: { not: null },
      ...(names ? { key: { in: names.map(authorKey) } } : {}),
    },
    select: { key: true, country: true },
  });
  return new Map(rows.map((r) => [r.key, r.country!]));
}

function toBook(row: BookRow, countries: CountriesByKey): Book {
  const authorCountries: Record<string, string> = {};
  for (const name of row.authors) {
    const country = countries.get(authorKey(name));
    if (country) authorCountries[name] = country;
  }
  return {
    id: row.id,
    title: row.title,
    authors: row.authors,
    firstPublishYear: row.firstPublishYear,
    description: row.description,
    notes: row.notes,
    pages: row.pages,
    // URL con versión para que el navegador guarde la imagen en caché hasta que cambie.
    coverImage: row.coverImageType
      ? `/book/${row.id}/cover?v=${row.updatedAt.getTime()}`
      : null,
    addedAt: row.addedAt.toISOString(),
    readYear: row.readYear,
    rating: row.rating,
    authorCountries,
    genre: row.genre,
  };
}

// La colección cambia en cada petición, así que nunca se prerenderiza:
// `connection()` deja las consultas fuera del build.

export async function getCollection(): Promise<Book[]> {
  await connection();
  const [rows, countries] = await Promise.all([
    prisma.book.findMany({
      select: bookSelect,
      orderBy: { addedAt: "desc" },
    }),
    getCountriesByKey(),
  ]);
  return rows.map((row) => toBook(row, countries));
}

export async function getCollectionBook(id: string): Promise<Book | null> {
  await connection();
  if (!isBookId(id)) return null;
  const row = await prisma.book.findUnique({
    where: { id },
    select: bookSelect,
  });
  if (!row) return null;
  return toBook(row, await getCountriesByKey(row.authors));
}

export async function getCollectionCount(): Promise<number> {
  await connection();
  return prisma.book.count();
}

const byName = (a: Genre, b: Genre) => a.name.localeCompare(b.name, "es");

/** Los géneros configurables, en orden alfabético. */
export async function getGenres(): Promise<Genre[]> {
  await connection();
  const genres = await prisma.genre.findMany({ select: { id: true, name: true } });
  return genres.sort(byName);
}

/** Los géneros con cuántos libros usa cada uno, para Ajustes. */
export async function getGenresWithCounts(): Promise<GenreWithCount[]> {
  await connection();
  const genres = await prisma.genre.findMany({
    select: { id: true, name: true, _count: { select: { books: true } } },
  });
  return genres
    .map((g) => ({ id: g.id, name: g.name, bookCount: g._count.books }))
    .sort(byName);
}

/**
 * Todos los autores de la biblioteca, una vez cada uno y en orden alfabético:
 * las sugerencias del formulario. Las variantes de escritura (mayúsculas,
 * acentos) cuentan una vez, con la forma que se usó primero.
 */
export async function getAuthors(): Promise<string[]> {
  await connection();
  const rows = await prisma.book.findMany({
    select: { authors: true },
    orderBy: { addedAt: "asc" },
  });
  const byKey = new Map<string, string>();
  for (const { authors } of rows) {
    for (const author of authors) {
      const key = authorKey(author);
      if (!byKey.has(key)) byKey.set(key, cleanAuthor(author));
    }
  }
  return [...byKey.values()].sort((a, b) => a.localeCompare(b, "es"));
}

/**
 * El país de cada autor que lo tiene, por clave de autor (ver authorKey):
 * el formulario rellena el país de un autor al elegirlo.
 */
export async function getAuthorCountries(): Promise<Record<string, string>> {
  await connection();
  return Object.fromEntries(await getCountriesByKey());
}

/** El año actual, leído en el momento de la petición. */
export async function getCurrentYear(): Promise<number> {
  await connection();
  return new Date().getFullYear();
}

export async function getCover(
  id: string,
): Promise<{ data: Uint8Array<ArrayBuffer>; type: string } | null> {
  await connection();
  if (!isBookId(id)) return null;
  const row = await prisma.book.findUnique({
    where: { id },
    select: { coverImage: true, coverImageType: true },
  });
  if (!row?.coverImage || !row.coverImageType) return null;
  return { data: row.coverImage, type: row.coverImageType };
}
