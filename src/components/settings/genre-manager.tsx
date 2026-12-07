"use client";

import { useState, useTransition } from "react";
import { MAX_GENRE_NAME } from "@/lib/genre";
import {
  createGenre,
  deleteGenre,
  renameGenre,
  type GenreResult,
} from "@/lib/genre-actions";
import type { GenreWithCount } from "@/lib/types";

const inputClass =
  "min-w-0 flex-1 rounded-md border border-stone-300 bg-white px-3 py-2 text-sm outline-none focus:border-stone-900 dark:border-stone-700 dark:bg-stone-900 dark:focus:border-stone-100";
const primaryButton =
  "rounded-md bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-700 disabled:cursor-wait disabled:opacity-60 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-stone-300";
const textButton =
  "rounded px-2 py-1 text-xs font-medium text-stone-600 hover:bg-stone-100 hover:text-stone-900 disabled:opacity-50 dark:text-stone-400 dark:hover:bg-stone-800 dark:hover:text-stone-100";

export function GenreManager({ genres }: { genres: GenreWithCount[] }) {
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleAdd(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    startTransition(async () => {
      const result = await run(() => createGenre(name));
      if (result.ok) {
        setName("");
        setError(null);
      } else {
        setError(result.error);
      }
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <form onSubmit={handleAdd} className="flex flex-col gap-1">
        <div className="flex gap-2">
          <label htmlFor="new-genre" className="sr-only">
            Nuevo género
          </label>
          <input
            id="new-genre"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={MAX_GENRE_NAME}
            placeholder="Nuevo género, ej. Crónica"
            className={inputClass}
          />
          <button type="submit" disabled={pending} className={primaryButton}>
            Añadir
          </button>
        </div>
        {error && (
          <p role="alert" className="text-sm text-red-600 dark:text-red-400">
            {error}
          </p>
        )}
      </form>

      {genres.length === 0 ? (
        <p className="rounded-lg border border-dashed border-stone-300 px-6 py-10 text-center text-sm text-stone-500 dark:border-stone-700">
          Aún no hay géneros. Añade el primero arriba.
        </p>
      ) : (
        <ul className="divide-y divide-stone-200 rounded-lg border border-stone-200 bg-white dark:divide-stone-800 dark:border-stone-800 dark:bg-stone-900">
          {genres.map((genre) => (
            <GenreRow key={genre.id} genre={genre} />
          ))}
        </ul>
      )}
      <p className="text-xs text-stone-500">
        {genres.length} {genres.length === 1 ? "género" : "géneros"}. Al
        eliminar uno, sus libros se quedan sin género; no se borra ningún libro.
      </p>
    </div>
  );
}

function GenreRow({ genre }: { genre: GenreWithCount }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(genre.name);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function handleRename(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (name.trim() === genre.name) {
      setEditing(false);
      return;
    }
    startTransition(async () => {
      const result = await run(() => renameGenre(genre.id, name));
      if (result.ok) {
        setEditing(false);
        setError(null);
      } else {
        setError(result.error);
      }
    });
  }

  function handleDelete() {
    const message =
      genre.bookCount > 0
        ? `¿Eliminar “${genre.name}”? ${genre.bookCount === 1 ? "1 libro se quedará" : `${genre.bookCount} libros se quedarán`} sin género.`
        : `¿Eliminar “${genre.name}”?`;
    if (!window.confirm(message)) return;
    startTransition(async () => {
      const result = await run(() => deleteGenre(genre.id));
      if (!result.ok) setError(result.error);
    });
  }

  function cancel() {
    setName(genre.name);
    setError(null);
    setEditing(false);
  }

  return (
    <li className="px-4 py-2.5" aria-busy={pending}>
      {editing ? (
        <form onSubmit={handleRename} className="flex items-center gap-2">
          <label htmlFor={`genre-${genre.id}`} className="sr-only">
            Nuevo nombre de {genre.name}
          </label>
          <input
            id={`genre-${genre.id}`}
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === "Escape" && cancel()}
            maxLength={MAX_GENRE_NAME}
            autoFocus
            className={`${inputClass} py-1`}
          />
          <button type="submit" disabled={pending} className={textButton}>
            Guardar
          </button>
          <button type="button" onClick={cancel} className={textButton}>
            Cancelar
          </button>
        </form>
      ) : (
        <div className="flex items-center gap-3">
          <span className="min-w-0 flex-1 truncate text-sm font-medium">
            {genre.name}
          </span>
          <span className="text-xs text-stone-500 tabular-nums">
            {genre.bookCount === 0
              ? "Sin libros"
              : `${genre.bookCount} ${genre.bookCount === 1 ? "libro" : "libros"}`}
          </span>
          <button
            type="button"
            onClick={() => setEditing(true)}
            disabled={pending}
            className={textButton}
            aria-label={`Renombrar ${genre.name}`}
          >
            Renombrar
          </button>
          <button
            type="button"
            onClick={handleDelete}
            disabled={pending}
            className={`${textButton} hover:text-red-600 dark:hover:text-red-400`}
            aria-label={`Eliminar ${genre.name}`}
          >
            Eliminar
          </button>
        </div>
      )}
      {error && (
        <p role="alert" className="mt-1 text-xs text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </li>
  );
}

/** Ejecuta una acción y convierte un fallo de red o del servidor en un resultado de error. */
async function run(action: () => Promise<GenreResult>): Promise<GenreResult> {
  try {
    return await action();
  } catch {
    return { ok: false, error: "No pudimos guardar el cambio. Inténtalo de nuevo." };
  }
}
