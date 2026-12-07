"use server";

import { refresh } from "next/cache";
import { authorKey, cleanAuthor } from "./authors";
import { isBookId } from "./book-id";
import { isCountryCode } from "./countries";
import { prisma } from "./prisma";
import { MIN_READ_YEAR } from "./read-year";
import type { BookInput } from "./types";

// Las Server Actions son endpoints públicos: nunca confíes en lo que manda el navegador.

const MAX_TITLE = 300;
const MAX_AUTHOR = 200;
const MAX_AUTHORS = 20;
const MAX_DESCRIPTION = 10_000;
const MAX_NOTES = 10_000;
const MAX_COVER_BYTES = 512 * 1024;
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

/** Un año entre MIN_READ_YEAR y el actual, o null ("no recuerdo"). */
function readYear(value: unknown): number | null {
  const max = new Date().getFullYear();
  if (value === null) return null;
  if (
    typeof value === "number" &&
    Number.isInteger(value) &&
    value >= MIN_READ_YEAR &&
    value <= max
  ) {
    return value;
  }
  throw new Error("Año de lectura inválido");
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

function parseCover(dataUrl: string) {
  const match = COVER_DATA_URL.exec(dataUrl);
  if (!match) return null;
  const data = new Uint8Array(Buffer.from(match[2], "base64"));
  if (data.byteLength === 0 || data.byteLength > MAX_COVER_BYTES) return null;
  return { coverImage: data, coverImageType: match[1] };
}

/** Cambia el año en que se leyó un libro (null: no lo recuerda). */
export async function setReadYear(id: string, year: number | null) {
  if (!isBookId(id)) throw new Error("Id de libro inválido");
  await prisma.book.updateMany({
    where: { id },
    data: { readYear: readYear(year) },
  });
  refresh();
}

/** Califica un libro de 1 a 5 estrellas (null: quita la calificación). */
export async function setRating(id: string, stars: number | null) {
  if (!isBookId(id)) throw new Error("Id de libro inválido");
  await prisma.book.updateMany({
    where: { id },
    data: { rating: rating(stars) },
  });
  refresh();
}

/** Elimina un libro. Después, quien lo llama sale de su página. */
export async function deleteBook(id: string) {
  if (!isBookId(id)) throw new Error("Id de libro inválido");
  await prisma.book.deleteMany({ where: { id } });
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
  if (id !== null && !isBookId(id)) {
    return { ok: false, error: "Este libro no existe." };
  }
  const title = text(input.title, MAX_TITLE);
  if (!title) return { ok: false, error: "El título es obligatorio." };

  // undefined: conserva la portada actual; null: la quita; string: la reemplaza.
  let cover = {};
  if (input.coverImage === null) {
    cover = { coverImage: null, coverImageType: null };
  } else if (typeof input.coverImage === "string") {
    const parsed = parseCover(input.coverImage);
    if (!parsed) {
      return { ok: false, error: "La portada no es válida o es demasiado grande." };
    }
    cover = parsed;
  }

  let year: number | null;
  try {
    year = readYear(input.readYear);
  } catch {
    return { ok: false, error: "El año de lectura no es válido." };
  }

  let stars: number | null;
  try {
    stars = rating(input.rating ?? null);
  } catch {
    return { ok: false, error: "La calificación no es válida." };
  }

  const genreId = input.genreId ?? null;
  if (genreId !== null) {
    const genre = Number.isInteger(genreId)
      ? await prisma.genre.findUnique({ where: { id: genreId }, select: { id: true } })
      : null;
    if (!genre) {
      return { ok: false, error: "Ese género ya no existe. Elige otro." };
    }
  }

  const bookAuthors = authors(input.authors);
  const data = {
    title,
    authors: bookAuthors,
    firstPublishYear: int(input.firstPublishYear, 9999),
    pages: int(input.pages, 100_000),
    description: text(input.description, MAX_DESCRIPTION),
    notes: text(input.notes, MAX_NOTES),
    readYear: year,
    rating: stars,
    genreId,
    ...cover,
  };

  let bookId: string;
  if (id === null) {
    ({ id: bookId } = await prisma.book.create({ data, select: { id: true } }));
  } else {
    bookId = id;
    const { count } = await prisma.book.updateMany({ where: { id }, data });
    if (count === 0) return { ok: false, error: "Este libro ya no existe." };
  }

  // El país es del autor, compartido por todos sus libros.
  const countries = authorCountries(input.authorCountries, bookAuthors);
  if (countries.length > 0) {
    await prisma.$transaction(
      countries.map(({ key, name, country }) =>
        prisma.author.upsert({
          where: { key },
          create: { key, name, country },
          update: { name, country },
        }),
      ),
    );
  }

  // Actualiza el número de libros de la cabecera antes de que el formulario navegue.
  refresh();
  return { ok: true, id: bookId };
}
