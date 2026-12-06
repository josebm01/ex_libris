"use client";

import { useMemo, useState } from "react";
import type { Book } from "@/lib/types";
import { Bookshelf } from "./bookshelf";

type Sort = "recent" | "title" | "author" | "year";

/** Genre filter: "" all, "none" books without a genre, or a genre id. */
const ALL = "";
const NONE = "none";

export function LibraryView({ books }: { books: Book[] }) {
  const [filter, setFilter] = useState("");
  const [sort, setSort] = useState<Sort>("recent");
  const [genre, setGenre] = useState(ALL);

  // Only the genres some book uses, alphabetically.
  const genres = useMemo(() => {
    const used = new Map<number, string>();
    for (const b of books) if (b.genre) used.set(b.genre.id, b.genre.name);
    return [...used]
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name, "es"));
  }, [books]);
  const hasUngenred = books.some((b) => !b.genre);

  const visible = useMemo(() => {
    const needle = filter.trim().toLocaleLowerCase("es");
    const filtered = books.filter((b) => {
      if (genre === NONE ? b.genre : genre !== ALL && String(b.genre?.id) !== genre) {
        return false;
      }
      return (
        !needle ||
        b.title.toLocaleLowerCase("es").includes(needle) ||
        b.authors.some((a) => a.toLocaleLowerCase("es").includes(needle))
      );
    });

    return [...filtered].sort((a, b) => {
      if (sort === "title") return a.title.localeCompare(b.title, "es");
      if (sort === "author")
        return (a.authors[0] ?? "").localeCompare(b.authors[0] ?? "", "es");
      if (sort === "year")
        return (a.firstPublishYear ?? Infinity) - (b.firstPublishYear ?? Infinity);
      return b.addedAt.localeCompare(a.addedAt);
    });
  }, [books, filter, sort, genre]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-stone-600 dark:text-stone-400">
          {visible.length === books.length
            ? `${books.length} ${books.length === 1 ? "libro" : "libros"} en tu estante`
            : `${visible.length} de ${books.length} libros`}
        </p>
        <div className="flex flex-wrap gap-2 sm:flex-nowrap">
          <input
            type="search"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filtrar por título o autor"
            aria-label="Filtrar biblioteca"
            className="min-w-0 flex-1 basis-full rounded-md border border-stone-300 bg-white px-3 py-1.5 text-sm outline-none focus:border-stone-900 sm:w-56 sm:basis-auto dark:border-stone-700 dark:bg-stone-900"
          />
          {(genres.length > 0 || hasUngenred) && (
            <select
              value={genre}
              onChange={(e) => setGenre(e.target.value)}
              aria-label="Filtrar por género"
              className="min-w-0 flex-1 rounded-md border border-stone-300 bg-white px-2 py-1.5 text-sm sm:flex-none dark:border-stone-700 dark:bg-stone-900"
            >
              <option value={ALL}>Todos los géneros</option>
              {genres.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
              {hasUngenred && <option value={NONE}>Sin género</option>}
            </select>
          )}
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as Sort)}
            aria-label="Ordenar biblioteca"
            className="rounded-md border border-stone-300 bg-white px-2 py-1.5 text-sm dark:border-stone-700 dark:bg-stone-900"
          >
            <option value="recent">Más recientes</option>
            <option value="title">Título (A–Z)</option>
            <option value="author">Autor (A–Z)</option>
            <option value="year">Año de publicación</option>
          </select>
        </div>
      </div>

      {visible.length === 0 ? (
        <p className="py-10 text-center text-sm text-stone-600 dark:text-stone-400">
          Ningún libro coincide con los filtros.
        </p>
      ) : (
        <Bookshelf books={visible} />
      )}
    </div>
  );
}
