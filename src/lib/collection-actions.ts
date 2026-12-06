"use server";

import { refresh } from "next/cache";
import { authorKey, cleanAuthor } from "./authors";
import { isBookId } from "./book-id";
import { prisma } from "./prisma";
import { MIN_READ_YEAR } from "./read-year";
import type { BookInput } from "./types";

// Server Actions are public endpoints: never trust what the browser sends.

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

/** Clean, non-empty authors, each once (ignoring case and accents). */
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

/** A year between MIN_READ_YEAR and the current one, or null ("no recuerdo"). */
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

function parseCover(dataUrl: string) {
  const match = COVER_DATA_URL.exec(dataUrl);
  if (!match) return null;
  const data = new Uint8Array(Buffer.from(match[2], "base64"));
  if (data.byteLength === 0 || data.byteLength > MAX_COVER_BYTES) return null;
  return { coverImage: data, coverImageType: match[1] };
}

/** Changes the year a book was read (null: doesn't remember). */
export async function setReadYear(id: string, year: number | null) {
  if (!isBookId(id)) throw new Error("Id de libro inválido");
  await prisma.book.updateMany({
    where: { id },
    data: { readYear: readYear(year) },
  });
  refresh();
}

/** Deletes a book. The caller then navigates away from its page. */
export async function deleteBook(id: string) {
  if (!isBookId(id)) throw new Error("Id de libro inválido");
  await prisma.book.deleteMany({ where: { id } });
  refresh();
}

export type SaveBookResult = { ok: true; id: string } | { ok: false; error: string };

/**
 * Creates a book (`id` null) or updates one. Returns its id so the form can
 * open it: a `redirect()` here would surface on the client as an exception
 * from the awaited action.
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

  // undefined: keep the current cover; null: remove it; string: replace it.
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

  const genreId = input.genreId ?? null;
  if (genreId !== null) {
    const genre = Number.isInteger(genreId)
      ? await prisma.genre.findUnique({ where: { id: genreId }, select: { id: true } })
      : null;
    if (!genre) {
      return { ok: false, error: "Ese género ya no existe. Elige otro." };
    }
  }

  const data = {
    title,
    authors: authors(input.authors),
    firstPublishYear: int(input.firstPublishYear, 9999),
    pages: int(input.pages, 100_000),
    description: text(input.description, MAX_DESCRIPTION),
    notes: text(input.notes, MAX_NOTES),
    readYear: year,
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

  // Updates the book count in the header before the form navigates.
  refresh();
  return { ok: true, id: bookId };
}
