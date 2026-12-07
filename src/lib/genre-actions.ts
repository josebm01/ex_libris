"use server";

import { refresh } from "next/cache";
import { MAX_GENRE_NAME } from "./genre";
import { prisma } from "./prisma";

// Las Server Actions son endpoints públicos: nunca confíes en lo que manda el navegador.

export type GenreResult = { ok: true } | { ok: false; error: string };

function cleanName(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const name = value.trim().replace(/\s+/g, " ");
  return name ? name.slice(0, MAX_GENRE_NAME) : null;
}

/** Otro género que ya se llama así, sin importar mayúsculas. */
async function nameTaken(name: string, exceptId?: number) {
  const other = await prisma.genre.findFirst({
    where: {
      name: { equals: name, mode: "insensitive" },
      ...(exceptId !== undefined ? { id: { not: exceptId } } : {}),
    },
    select: { id: true },
  });
  return other !== null;
}

export async function createGenre(rawName: string): Promise<GenreResult> {
  const name = cleanName(rawName);
  if (!name) return { ok: false, error: "Escribe un nombre para el género." };
  if (await nameTaken(name)) {
    return { ok: false, error: `Ya existe el género “${name}”.` };
  }
  await prisma.genre.create({ data: { name } });
  refresh();
  return { ok: true };
}

export async function renameGenre(
  id: number,
  rawName: string,
): Promise<GenreResult> {
  if (!Number.isInteger(id)) return { ok: false, error: "Género inválido." };
  const name = cleanName(rawName);
  if (!name) return { ok: false, error: "El nombre no puede quedar vacío." };
  if (await nameTaken(name, id)) {
    return { ok: false, error: `Ya existe el género “${name}”.` };
  }
  const { count } = await prisma.genre.updateMany({ where: { id }, data: { name } });
  if (count === 0) return { ok: false, error: "Este género ya no existe." };
  refresh();
  return { ok: true };
}

/** Elimina un género. Sus libros se quedan, sin género (ON DELETE SET NULL). */
export async function deleteGenre(id: number): Promise<GenreResult> {
  if (!Number.isInteger(id)) return { ok: false, error: "Género inválido." };
  await prisma.genre.deleteMany({ where: { id } });
  refresh();
  return { ok: true };
}
