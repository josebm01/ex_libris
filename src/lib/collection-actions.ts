"use server";

import { refresh } from "next/cache";
import { requireUser } from "./auth";
import { authorKey, cleanAuthor, isOpenLibraryKey } from "./authors";
import { isBookId } from "./book-id";
import { isCountryCode } from "./countries";
import { prisma } from "./prisma";
import {
  MIN_READ_YEAR,
  comparePartialDates,
  daysBetween,
  fromDbDate,
  isValidPartialDate,
  precisionOf,
  toDbDate,
  type PartialDate,
  type ReadingStatus,
} from "./reading-date";
import type { BookInput } from "./types";

// Las Server Actions son endpoints públicos: nunca confíes en lo que manda el navegador.
// Cada acción empieza con requireUser() y solo toca filas de ese usuario: un
// id de otro usuario se trata igual que uno que no existe.

const MAX_TITLE = 300;
const MAX_AUTHOR = 200;
const MAX_AUTHORS = 20;
const MAX_BOOK_GENRES = 100;
const MAX_DESCRIPTION = 10_000;
const MAX_NOTES = 10_000;
const MAX_COVER_BYTES = 512 * 1024;
const MAX_AUTHOR_PHOTO_BYTES = 256 * 1024;
const COVER_DATA_URL = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/;

function text(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const clean = value.trim();
  return clean ? clean.slice(0, max) : null;
}

function int(value: unknown, max: number): number | null {
  return typeof value === "number" &&
    Number.isInteger(value) &&
    value > 0 &&
    value <= max
    ? value
    : null;
}

/**
 * Ids de género, cada uno una vez. Sin valor, ninguno; null si no es una
 * lista de ids. Que sean del usuario se comprueba aparte.
 */
function genreIdList(value: unknown): number[] | null {
  if (value === undefined || value === null) return [];
  if (!Array.isArray(value) || value.length > MAX_BOOK_GENRES) return null;
  const ids = new Set<number>();
  for (const id of value) {
    if (int(id, 2_147_483_647) === null) return null;
    ids.add(id);
  }
  return [...ids];
}

/** Autores limpios y no vacíos, cada uno una vez (sin importar mayúsculas ni acentos). */
function authors(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const byKey = new Map<string, string>();
  for (const a of value) {
    const name = text(a, MAX_AUTHOR);
    if (name && !byKey.has(authorKey(name))) {
      byKey.set(authorKey(name), cleanAuthor(name));
    }
  }
  return [...byKey.values()].slice(0, MAX_AUTHORS);
}

/** Un dato del navegador que no se puede guardar; el mensaje es para el usuario. */
class InvalidInput extends Error {}

/** Hoy en UTC. El navegador manda su fecha local, que puede ir un día antes o después. */
function utcToday(): PartialDate {
  const now = new Date();
  return {
    year: now.getUTCFullYear(),
    month: now.getUTCMonth() + 1,
    day: now.getUTCDate(),
  };
}

/**
 * Una fecha de lectura (completa o parcial) desde MIN_READ_YEAR hasta hoy, o
 * null ("no lo sé"). Se admite un día de más por la zona horaria del usuario.
 */
function readingDate(value: unknown, what: string): PartialDate | null {
  if (value === null || value === undefined) return null;
  if (typeof value === "object" && !Array.isArray(value)) {
    const { year, month = null, day = null } = value as Record<string, unknown>;
    const date = { year, month, day } as PartialDate;
    if (
      typeof year === "number" &&
      year >= MIN_READ_YEAR &&
      isValidPartialDate(date)
    ) {
      // Una fecha parcial cuenta desde su primer día: "este mes" vale.
      if (daysBetween(utcToday(), date) > 1) {
        throw new InvalidInput(`La fecha ${what} no puede ser futura.`);
      }
      return date;
    }
  }
  throw new InvalidInput(`La fecha ${what} no es válida.`);
}

function readingStatus(value: unknown): ReadingStatus {
  if (value === "want" || value === "reading" || value === "read") return value;
  throw new InvalidInput("El estado de lectura no es válido.");
}

/** Las columnas de una fecha de lectura: la fecha y su precisión, o ambas null. */
function dateColumns(date: PartialDate | null) {
  return date
    ? { on: toDbDate(date), precision: precisionOf(date) }
    : { on: null, precision: null };
}

/** De 1 a 5 estrellas, o null (sin calificar). */
function rating(value: unknown): number | null {
  if (value === null) return null;
  if (typeof value === "number" && Number.isInteger(value) && value >= 1 && value <= 5) {
    return value;
  }
  throw new Error("Calificación inválida");
}

/**
 * Los países enviados para los autores del libro, por clave de autor. Un
 * autor que no venga conserva el país que tuviera; null lo borra.
 */
function authorCountries(value: unknown, names: string[]) {
  const sent = new Map<string, string | null>();
  if (value && typeof value === "object" && !Array.isArray(value)) {
    for (const [name, country] of Object.entries(value)) {
      if (country === null || isCountryCode(country)) {
        sent.set(authorKey(name), country);
      }
    }
  }
  return names.flatMap((name) => {
    const key = authorKey(name);
    return sent.has(key) ? [{ key, name, country: sent.get(key)! }] : [];
  });
}

/**
 * Las claves de Open Library enviadas para los autores del libro, por clave de
 * autor. Se ignoran las que no tienen forma de clave y las de otros autores.
 */
function authorOlKeys(value: unknown, names: string[]) {
  const sent = new Map<string, string>();
  if (value && typeof value === "object" && !Array.isArray(value)) {
    for (const [name, olKey] of Object.entries(value)) {
      if (isOpenLibraryKey(olKey)) sent.set(authorKey(name), olKey);
    }
  }
  return names.flatMap((name) => {
    const key = authorKey(name);
    return sent.has(key) ? [{ key, name, olKey: sent.get(key)! }] : [];
  });
}

/** Una imagen JPEG, PNG o WebP enviada como data URL, si no pasa de `maxBytes`. */
function parseImage(dataUrl: unknown, maxBytes: number) {
  if (typeof dataUrl !== "string") return null;
  const match = COVER_DATA_URL.exec(dataUrl);

  if (!match) return null;
  const data = new Uint8Array(Buffer.from(match[2], "base64"));
  if (data.byteLength === 0 || data.byteLength > maxBytes) return null;

  return { data, type: match[1] };
}

function parseCover(dataUrl: string) {
  const image = parseImage(dataUrl, MAX_COVER_BYTES);
  if (!image) return null;

  return { 
    coverImage: image.data, 
    coverImageType: image.type 
  };

}

/** La foto nueva de un autor, o ambos null para quitarla. */
type AuthorPhoto =
  | { photo: Uint8Array<ArrayBuffer>; photoType: string }
  | { photo: null; photoType: null };

/**
 * Las fotos enviadas para los autores del libro, por clave de autor: una
 * imagen la reemplaza y null la quita. Un autor que no venga conserva la
 * suya. Lanza InvalidInput si alguna imagen no es válida.
 */
function authorPhotos(value: unknown, names: string[]): Map<string, AuthorPhoto> {
  const sent = new Map<string, AuthorPhoto>();
  if (value && typeof value === "object" && !Array.isArray(value)) {
    for (const [name, dataUrl] of Object.entries(value)) {
      if (dataUrl === null) {
        sent.set(authorKey(name), { photo: null, photoType: null });
        continue;
      }
      const image = parseImage(dataUrl, MAX_AUTHOR_PHOTO_BYTES);
      if (!image) {
        throw new InvalidInput(`La foto de ${name} no es válida o es demasiado grande.`);
      }
      sent.set(authorKey(name), { photo: image.data, photoType: image.type });
    }
  }
  // Solo los autores del libro: no se puede cambiar la foto de otro autor desde aquí.
  return new Map(
    names.flatMap((name) => {
      const photo = sent.get(authorKey(name));
      return photo ? [[authorKey(name), photo] as const] : [];
    }),
  );
}

/**
 * `today`, la fecha local del navegador (que el servidor no conoce), si es
 * un día completo a lo sumo a un día de hoy en UTC.
 */
function browserToday(today: unknown, what: string): PartialDate {
  const date = readingDate(today, what);
  if (!date || date.day === null || Math.abs(daysBetween(utcToday(), date)) > 1) {
    throw new Error(`Fecha ${what} inválida`);
  }
  return date;
}

/**
 * Marca como terminado hoy un libro que se está leyendo o que estaba por
 * leer; así pasa a la biblioteca. `today` es la fecha local del navegador.
 */
export async function finishReading(id: string, today: PartialDate) {
  const { id: userId } = await requireUser();
  if (!isBookId(id)) throw new Error("Id de libro inválido");
  const date = browserToday(today, "de fin");
  const unfinished = { id, userId, status: { not: "read" as const } };
  const book = await prisma.book.findFirst({
    where: unfinished,
    select: { startedOn: true, startedPrecision: true },
  });
  // Ya terminado (p. ej. desde otra pestaña) o de otro usuario: nada que hacer.
  if (!book) return;
  const started = fromDbDate(book.startedOn, book.startedPrecision);
  if (started && comparePartialDates(started, date) > 0) {
    throw new Error("La fecha de fin es anterior al inicio");
  }
  await prisma.book.updateMany({
    where: unfinished,
    data: { status: "read", finishedOn: toDbDate(date), finishedPrecision: "day" },
  });
  refresh();
}

/**
 * Empieza hoy un libro de la lista "Por leer": pasa a la biblioteca como
 * "Leyendo ahora". `today` es la fecha local del navegador.
 */
export async function startReading(id: string, today: PartialDate) {
  const { id: userId } = await requireUser();
  if (!isBookId(id)) throw new Error("Id de libro inválido");
  const date = browserToday(today, "de inicio");
  // Si ya no está por leer (p. ej. se empezó desde otra pestaña), no cambia nada.
  await prisma.book.updateMany({
    where: { id, userId, status: "want" },
    data: { status: "reading", startedOn: toDbDate(date), startedPrecision: "day" },
  });
  refresh();
}

/** Califica un libro de 1 a 5 estrellas (null: quita la calificación). */
export async function setRating(id: string, stars: number | null) {
  const { id: userId } = await requireUser();
  if (!isBookId(id)) throw new Error("Id de libro inválido");
  await prisma.book.updateMany({
    where: { id, userId },
    data: { rating: rating(stars) },
  });
  refresh();
}

/** Elimina un libro. Después, quien lo llama sale de su página. */
export async function deleteBook(id: string) {
  const { id: userId } = await requireUser();
  if (!isBookId(id)) throw new Error("Id de libro inválido");
  await prisma.book.deleteMany({ where: { id, userId } });
  refresh();
}

export type SaveBookResult = { ok: true; id: string } | { ok: false; error: string };

/**
 * Crea un libro (`id` null) o actualiza uno. Devuelve su id para que el
 * formulario lo abra: un `redirect()` aquí llegaría al cliente como una
 * excepción de la acción esperada con await.
 */
export async function saveBook(
  id: string | null,
  input: BookInput,
): Promise<SaveBookResult> {
  const { id: userId } = await requireUser();
  if (id !== null && !isBookId(id)) {
    return { 
      ok: false, 
      error: "Este libro no existe." 
    };
  }
  const title = text(input.title, MAX_TITLE);
  if (!title) return { 
    ok: false, 
    error: "El título es obligatorio." 
  };

  // undefined: conserva la portada actual; null: la quita; string: la reemplaza.
  let cover = {};
  if (input.coverImage === null) {

    cover = { coverImage: null, coverImageType: null };

  } else if (typeof input.coverImage === "string") {

    const parsed = parseCover(input.coverImage);
    if (!parsed) {
      return { 
        ok: false, 
        error: "La portada no es válida o es demasiado grande." 
      };
    }

    cover = parsed;
  }

  let status: ReadingStatus;
  let started: PartialDate | null;
  let finished: PartialDate | null;
  try {
    status = readingStatus(input.status);
    // Lo que está por leer no tiene fechas; lo que se está leyendo, todavía no tiene fin.
    started = status === "want" ? null : readingDate(input.startedOn, "de inicio");
    finished = status === "read" ? readingDate(input.finishedOn, "de fin") : null;
  } catch (e) {
    if (e instanceof InvalidInput) return { ok: false, error: e.message };
    throw e;
  }
  if (started && finished && comparePartialDates(started, finished) > 0) {
    return { ok: false, error: "Lo terminaste antes de empezarlo: revisa las fechas." };
  }
  const startedCols = dateColumns(started);
  const finishedCols = dateColumns(finished);

  let stars: number | null;
  try {
    // Un libro que no se ha empezado no se califica.
    stars = status === "want" ? null : rating(input.rating ?? null);
  } catch {
    return { ok: false, error: "La calificación no es válida." };
  }

  const genreIds = genreIdList(input.genreIds);
  if (genreIds === null) return { ok: false, error: "Los géneros no son válidos." };
  if (genreIds.length > 0) {
    const owned = await prisma.genre.count({ where: { id: { in: genreIds }, userId } });
    if (owned !== genreIds.length) {
      return { ok: false, error: "Alguno de esos géneros ya no existe. Revisa la lista." };
    }
  }

  const bookAuthors = authors(input.authors);

  // Se valida antes de guardar el libro, para no guardarlo a medias.
  let photos: Map<string, AuthorPhoto>;
  try {
    photos = authorPhotos(input.authorPhotos, bookAuthors);
  } catch (e) {
    if (e instanceof InvalidInput) return { ok: false, error: e.message };
    throw e;
  }
  
  const data = {
    title,
    authors: bookAuthors,
    firstPublishYear: int(input.firstPublishYear, 9999),
    pages: int(input.pages, 100_000),
    description: text(input.description, MAX_DESCRIPTION),
    notes: text(input.notes, MAX_NOTES),
    status,
    startedOn: startedCols.on,
    startedPrecision: startedCols.precision,
    finishedOn: finishedCols.on,
    finishedPrecision: finishedCols.precision,
    rating: stars,
    ...cover,
  };
  const bookGenres = genreIds.map((genreId) => ({ genreId }));

  let bookId: string;
  if (id === null) {
    
    ({ id: bookId } = await prisma.book.create({
      data: { ...data, userId, genres: { createMany: { data: bookGenres } } },
      select: { id: true },
    }));

  } else {

    bookId = id;

    // Los géneros se reemplazan junto con el libro: o cambia todo o nada.
    const updated = await prisma.$transaction(async (tx) => {
      const { count } = await tx.book.updateMany({ where: { id, userId }, data });
      if (count === 0) return false;
      await tx.bookGenre.deleteMany({ where: { bookId: id } });
      await tx.bookGenre.createMany({
        data: bookGenres.map((g) => ({ ...g, bookId: id })),
      });
      return true;
    });
    if (!updated) return { 
      ok: false, 
      error: "Este libro ya no existe." 
    };

  }

  // El país, la foto y la clave de Open Library son del autor, compartidos por
  // todos los libros del usuario. Por clave de autor: solo lo que cambia (un
  // autor sin cambios no se toca).
  const changes = new Map<
    string,
    { name: string; country?: string | null; olKey?: string } & Partial<AuthorPhoto>
  >();
  for (const { key, name, country } of authorCountries(input.authorCountries, bookAuthors)) {
    changes.set(key, { name, country });
  }
  for (const { key, name, olKey } of authorOlKeys(input.authorOlKeys, bookAuthors)) {
    changes.set(key, { ...changes.get(key), name, olKey });
  }
  for (const [key, photo] of photos) {
    const name = bookAuthors.find((a) => authorKey(a) === key)!;
    changes.set(key, { ...changes.get(key), name, ...photo });
  }
  if (changes.size > 0) {
    await prisma.$transaction(
      [...changes].map(([key, author]) =>
        prisma.author.upsert({
          where: { userId_key: { userId, key } },
          create: { userId, key, ...author },
          update: author,
        }),
      ),
    );
  }

  // Actualiza el número de libros de la cabecera antes de que el formulario navegue.
  refresh();

  return { 
    ok: true, 
    id: bookId 
  };
}
