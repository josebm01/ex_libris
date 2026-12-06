import "server-only";
import { connection } from "next/server";
import { authorKey, cleanAuthor } from "./authors";
import { isBookId } from "./book-id";
import { prisma } from "./prisma";
import type { Book, Genre, GenreWithCount } from "./types";

/** Every column except the cover bytes, which are served by /book/[id]/cover. */
const bookSelect = {
  id: true,
  title: true,
  authors: true,
  firstPublishYear: true,
  description: true,
  notes: true,
  pages: true,
  readYear: true,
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
  genre: Genre | null;
  coverImageType: string | null;
  addedAt: Date;
  updatedAt: Date;
};

function toBook(row: BookRow): Book {
  return {
    id: row.id,
    title: row.title,
    authors: row.authors,
    firstPublishYear: row.firstPublishYear,
    description: row.description,
    notes: row.notes,
    pages: row.pages,
    // Versioned URL so the browser can cache the image until it changes.
    coverImage: row.coverImageType
      ? `/book/${row.id}/cover?v=${row.updatedAt.getTime()}`
      : null,
    addedAt: row.addedAt.toISOString(),
    readYear: row.readYear,
    genre: row.genre,
  };
}

// The collection changes on every request, so it's never prerendered:
// `connection()` keeps the queries out of the build.

export async function getCollection(): Promise<Book[]> {
  await connection();
  const rows = await prisma.book.findMany({
    select: bookSelect,
    orderBy: { addedAt: "desc" },
  });
  return rows.map(toBook);
}

export async function getCollectionBook(id: string): Promise<Book | null> {
  await connection();
  if (!isBookId(id)) return null;
  const row = await prisma.book.findUnique({
    where: { id },
    select: bookSelect,
  });
  return row ? toBook(row) : null;
}

export async function getCollectionCount(): Promise<number> {
  await connection();
  return prisma.book.count();
}

const byName = (a: Genre, b: Genre) => a.name.localeCompare(b.name, "es");

/** The configurable genres, alphabetically. */
export async function getGenres(): Promise<Genre[]> {
  await connection();
  const genres = await prisma.genre.findMany({ select: { id: true, name: true } });
  return genres.sort(byName);
}

/** The genres with how many books use each, for Ajustes. */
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
 * Every author in the library, once each and alphabetically: the suggestions
 * in the book form. Spelling variants (case, accents) count once, keeping
 * the spelling used first.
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

/** The current year, read at request time. */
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
