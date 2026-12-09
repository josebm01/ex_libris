import "server-only";
import { connection } from "next/server";
import { getCurrentUser, requireUser } from "./auth";
import { authorKey, cleanAuthor } from "./authors";
import { isBookId } from "./book-id";
import { prisma } from "./prisma";
import { fromDbDate, type DatePrecision, type ReadingStatus } from "./reading-date";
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
  status: true,
  startedOn: true,
  startedPrecision: true,
  finishedOn: true,
  finishedPrecision: true,
  rating: true,
  genres: { select: { genre: { select: { id: true, name: true } } } },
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
  status: ReadingStatus;
  startedOn: Date | null;
  startedPrecision: DatePrecision | null;
  finishedOn: Date | null;
  finishedPrecision: DatePrecision | null;
  rating: number | null;
  genres: { genre: Genre }[];
  coverImageType: string | null;
  addedAt: Date;
  updatedAt: Date;
};

/** Lo que se sabe de un autor: su país y la URL de su foto, si los tiene. */
type AuthorInfo = { country: string | null; photo: string | null };

/** Clave de autor (ver authorKey) → sus datos, para los autores que tienen alguno. */
type AuthorsByKey = Map<string, AuthorInfo>;

/** URL con versión, para que el navegador guarde la foto en caché hasta que cambie. */
function authorPhotoUrl(key: string, updatedAt: Date) {
  return `/author/photo?${new URLSearchParams({ key, v: String(updatedAt.getTime()) })}`;
}

/**
 * El país y la foto de los autores dados del usuario, o de todos sus autores
 * si no se indican.
 */
async function getAuthorsByKey(
  userId: string,
  names?: string[],
): Promise<AuthorsByKey> {
  if (names?.length === 0) return new Map();
  const rows = await prisma.author.findMany({
    where: {
      userId,
      OR: [{ country: { not: null } }, { photoType: { not: null } }],
      ...(names ? { key: { in: names.map(authorKey) } } : {}),
    },
    select: { key: true, country: true, photoType: true, updatedAt: true },
  });
  return new Map(
    rows.map((r) => [
      r.key,
      {
        country: r.country,
        photo: r.photoType ? authorPhotoUrl(r.key, r.updatedAt) : null,
      },
    ]),
  );
}

const byName = (a: Genre, b: Genre) => a.name.localeCompare(b.name, "es");

function toBook(row: BookRow, authors: AuthorsByKey): Book {
  const authorCountries: Record<string, string> = {};
  const authorPhotos: Record<string, string> = {};
  for (const name of row.authors) {
    const info = authors.get(authorKey(name));
    if (info?.country) authorCountries[name] = info.country;
    if (info?.photo) authorPhotos[name] = info.photo;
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
    status: row.status,
    startedOn: fromDbDate(row.startedOn, row.startedPrecision),
    finishedOn: fromDbDate(row.finishedOn, row.finishedPrecision),
    rating: row.rating,
    authorCountries,
    authorPhotos,
    genres: row.genres.map((g) => g.genre).sort(byName),
  };
}

// Todo lo que se lee es del usuario de la sesión: cada función empieza con
// requireUser() y filtra por su id. Leer la sesión usa las cabeceras de la
// petición, así que nada de esto se prerenderiza durante el build.

/** La biblioteca: lo leído y lo que se está leyendo. Lo que está por leer no cuenta. */
const IN_LIBRARY = { status: { not: "want" } } as const;
const TO_READ = { status: "want" } as const;

async function getBooks(where: typeof IN_LIBRARY | typeof TO_READ): Promise<Book[]> {
  const { id: userId } = await requireUser();
  const [rows, authors] = await Promise.all([
    prisma.book.findMany({
      where: { userId, ...where },
      select: bookSelect,
      orderBy: { addedAt: "desc" },
    }),
    getAuthorsByKey(userId),
  ]);
  return rows.map((row) => toBook(row, authors));
}

/** Los libros de la biblioteca, los añadidos más recientemente primero. */
export async function getCollection(): Promise<Book[]> {
  return getBooks(IN_LIBRARY);
}

/** La lista "Por leer", los añadidos más recientemente primero. */
export async function getToReadList(): Promise<Book[]> {
  return getBooks(TO_READ);
}

/** Un libro del usuario; null si no existe o es de otro usuario. */
export async function getCollectionBook(id: string): Promise<Book | null> {
  const { id: userId } = await requireUser();
  if (!isBookId(id)) return null;
  const row = await prisma.book.findFirst({
    where: { id, userId },
    select: bookSelect,
  });
  if (!row) return null;
  return toBook(row, await getAuthorsByKey(userId, row.authors));
}

export async function getCollectionCount(): Promise<number> {
  const { id: userId } = await requireUser();
  return prisma.book.count({ where: { userId, ...IN_LIBRARY } });
}

export async function getToReadCount(): Promise<number> {
  const { id: userId } = await requireUser();
  return prisma.book.count({ where: { userId, ...TO_READ } });
}

/** Los géneros del usuario, en orden alfabético. */
export async function getGenres(): Promise<Genre[]> {
  const { id: userId } = await requireUser();
  const genres = await prisma.genre.findMany({
    where: { userId },
    select: { id: true, name: true },
  });
  return genres.sort(byName);
}

/** Los géneros del usuario con cuántos libros usa cada uno, para Ajustes. */
export async function getGenresWithCounts(): Promise<GenreWithCount[]> {
  const { id: userId } = await requireUser();
  const genres = await prisma.genre.findMany({
    where: { userId },
    select: { id: true, name: true, _count: { select: { books: true } } },
  });
  return genres
    .map((g) => ({ id: g.id, name: g.name, bookCount: g._count.books }))
    .sort(byName);
}

/**
 * Todos los autores de la biblioteca del usuario, una vez cada uno y en orden alfabético:
 * las sugerencias del formulario. Las variantes de escritura (mayúsculas,
 * acentos) cuentan una vez, con la forma que se usó primero.
 */
export async function getAuthors(): Promise<string[]> {
  const { id: userId } = await requireUser();
  const rows = await prisma.book.findMany({
    where: { userId },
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
 * El país de cada autor del usuario que lo tiene, por clave de autor (ver authorKey):
 * el formulario rellena el país de un autor al elegirlo.
 */
export async function getAuthorCountries(): Promise<Record<string, string>> {
  const { id: userId } = await requireUser();
  const authors = await getAuthorsByKey(userId);
  return Object.fromEntries(
    [...authors].flatMap(([key, a]) => (a.country ? [[key, a.country]] : [])),
  );
}

/**
 * La URL de la foto de cada autor del usuario que la tiene, por clave de
 * autor: el formulario la muestra al elegir el autor.
 */
export async function getAuthorPhotos(): Promise<Record<string, string>> {
  const { id: userId } = await requireUser();
  const authors = await getAuthorsByKey(userId);
  return Object.fromEntries(
    [...authors].flatMap(([key, a]) => (a.photo ? [[key, a.photo]] : [])),
  );
}

/** El año actual, leído en el momento de la petición. */
export async function getCurrentYear(): Promise<number> {
  await connection();
  return new Date().getFullYear();
}

/**
 * La portada de un libro del usuario. Sin sesión, o si el libro es de otro
 * usuario, null (la ruta responde 404 en vez de mandar a /login).
 */
export async function getCover(
  id: string,
): Promise<{ data: Uint8Array<ArrayBuffer>; type: string } | null> {
  const user = await getCurrentUser();
  if (!user || !isBookId(id)) return null;
  const row = await prisma.book.findFirst({
    where: { id, userId: user.id },
    select: { coverImage: true, coverImageType: true },
  });
  if (!row?.coverImage || !row.coverImageType) return null;
  return { data: row.coverImage, type: row.coverImageType };
}

/** La foto de un autor del usuario, por su clave. Sin sesión o sin foto, null. */
export async function getAuthorPhoto(
  key: string,
): Promise<{ data: Uint8Array<ArrayBuffer>; type: string } | null> {
  const user = await getCurrentUser();
  if (!user) return null;
  const row = await prisma.author.findUnique({
    where: { userId_key: { userId: user.id, key } },
    select: { photo: true, photoType: true },
  });
  if (!row?.photo || !row.photoType) return null;
  return { data: row.photo, type: row.photoType };
}
