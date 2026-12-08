"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState, type ReactNode } from "react";
import { countryFlag, countryName } from "@/lib/countries";
import { toDbDate } from "@/lib/reading-date";
import type { Book } from "@/lib/types";
import { BookList } from "@/components/library/book-list";
import { BookSpines } from "@/components/library/book-spines";
import { Bookshelf } from "@/components/library/bookshelf";

type Sort = "recent" | "read" | "title" | "author" | "year" | "rating";

/** Filtro de género: "" todos, "none" libros sin género, o el id de un género. */
const ALL = "";
const NONE = "none";
/** Filtro de año de lectura: los libros que se están leyendo. */
const READING = "reading";

/** En celulares, dos selectores por fila; desde sm, cada uno a su ancho. */
const selectClass =
  "min-w-0 flex-1 basis-[calc(50%-0.25rem)] rounded-md border border-stone-300 bg-white px-2 py-1.5 text-sm sm:flex-none sm:basis-auto dark:border-stone-700 dark:bg-stone-900";

/** Cómo muestra el estante los libros: por sus portadas o por sus lomos. */
export type LibraryLayout = "covers" | "spines" | "list";

type LibraryViewProps = {
  books: Book[];
  currentYear: number;
  initialLayout?: LibraryLayout;
  /** Filtro de año de lectura: "" todos, "none" sin año, "reading" leyendo ahora, o un año. */
  initialReadYear?: string;
};

/**
 * Con cacheComponents, Next oculta la página al salir en vez de desmontarla, y
 * al volver con un enlace (p. ej. la tarjeta "Leídos en 2026") se restauraría
 * el filtro de antes en lugar del que pide la URL. bfcacheId cambia en cada
 * navegación con enlace y no al cambiar solo los parámetros ni con atrás/adelante,
 * así que los filtros se reinician desde la URL al llegar y se conservan al volver.
 */
export function LibraryView(props: LibraryViewProps) {
  const { bfcacheId } = useRouter();
  return <LibraryViewContent key={bfcacheId} {...props} />;
}

function LibraryViewContent({
  books,
  currentYear,
  initialLayout = "covers",
  initialReadYear = ALL,
}: LibraryViewProps) {
  const [layout, setLayout] = useState(initialLayout);
  const [readYear, setReadYear] = useState(initialReadYear);
  const [filter, setFilter] = useState("");
  const [sort, setSort] = useState<Sort>("recent");
  const [genre, setGenre] = useState(ALL);
  /** Filtro de país: "" todos, "none" ningún autor con país, o un código. */
  const [country, setCountry] = useState(ALL);

  // Solo los géneros que usa algún libro, en orden alfabético.
  const genres = useMemo(() => {
    const used = new Map<number, string>();
    for (const b of books) if (b.genre) used.set(b.genre.id, b.genre.name);
    return [...used]
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name, "es"));
  }, [books]);
  const hasUngenred = books.some((b) => !b.genre);

  // Solo los países de donde es algún autor, en orden alfabético.
  const countries = useMemo(() => {
    const used = new Set(books.flatMap((b) => Object.values(b.authorCountries)));
    return [...used]
      .map((code) => ({ code, name: countryName(code) }))
      .sort((a, b) => a.name.localeCompare(b.name, "es"));
  }, [books]);
  const hasNoCountry = books.some(
    (b) => Object.keys(b.authorCountries).length === 0,
  );

  // Años en que se terminaron los libros, del más reciente al más antiguo. El
  // año actual siempre aparece, aunque todavía no haya libros leídos en él.
  const readYears = useMemo(() => {
    const years = new Set(books.flatMap((b) => (b.finishedOn ? [b.finishedOn.year] : [])));
    years.add(currentYear);
    return [...years].sort((a, b) => b - a);
  }, [books, currentYear]);
  const hasNoReadYear = books.some((b) => b.status === "read" && !b.finishedOn);
  const hasReading = books.some((b) => b.status === "reading");

  function changeReadYear(value: string) {
    setReadYear(value);
    setUrlParam("year", value || null);
  }

  const visible = useMemo(() => {
    const needle = filter.trim().toLocaleLowerCase("es");
    const filtered = books.filter((b) => {
      if (
        readYear === READING
          ? b.status !== "reading"
          : readYear === NONE
            ? b.status !== "read" || b.finishedOn !== null
            : readYear !== ALL && String(b.finishedOn?.year) !== readYear
      ) {
        return false;
      }
      if (genre === NONE ? b.genre : genre !== ALL && String(b.genre?.id) !== genre) {
        return false;
      }
      const codes = Object.values(b.authorCountries);
      if (
        country === NONE
          ? codes.length > 0
          : country !== ALL && !codes.includes(country)
      ) {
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
      // Mejor calificados primero; sin calificar al final.
      if (sort === "rating") return (b.rating ?? 0) - (a.rating ?? 0);
      // Infinity - Infinity es NaN: dos libros en lectura empatan.
      if (sort === "read") return readOrder(b) - readOrder(a) || 0;
      return b.addedAt.localeCompare(a.addedAt);
    });
  }, [books, filter, sort, genre, country, readYear]);

  return (
    <div className="flex flex-col gap-6">
      {/* Conteo y selector de vista en una línea, filtros debajo. */}
      <div className="flex flex-wrap items-center gap-x-2 gap-y-3">
        <p className="mr-auto text-sm text-stone-600 dark:text-stone-400">
          {visible.length === books.length
            ? `${books.length} ${books.length === 1 ? "libro" : "libros"} en tu estante`
            : `${visible.length} de ${books.length} libros`}
        </p>
        <div className="order-last flex basis-full flex-wrap gap-2 lg:flex-nowrap">
          <input
            type="search"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            placeholder="Filtrar por título o autor"
            aria-label="Filtrar biblioteca"
            className="min-w-0 flex-1 basis-full rounded-md border border-stone-300 bg-white px-3 py-1.5 text-sm outline-none focus:border-stone-900 sm:basis-auto dark:border-stone-700 dark:bg-stone-900"
          />
          <select
            value={readYear}
            onChange={(e) => changeReadYear(e.target.value)}
            aria-label="Filtrar por año de lectura"
            className={selectClass}
          >
            <option value={ALL}>Todos los años</option>
            {readYears.map((year) => (
              <option key={year} value={year}>
                {year === currentYear ? `Este año (${year})` : `Leídos en ${year}`}
              </option>
            ))}
            {hasReading && <option value={READING}>Leyendo ahora</option>}
            {hasNoReadYear && <option value={NONE}>Sin año de lectura</option>}
          </select>
          {(genres.length > 0 || hasUngenred) && (
            <select
              value={genre}
              onChange={(e) => setGenre(e.target.value)}
              aria-label="Filtrar por género"
              className={selectClass}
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
          {countries.length > 0 && (
            <select
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              aria-label="Filtrar por país del autor"
              className={selectClass}
            >
              <option value={ALL}>Todos los países</option>
              {countries.map((c) => (
                <option key={c.code} value={c.code}>
                  {countryFlag(c.code)} {c.name}
                </option>
              ))}
              {hasNoCountry && <option value={NONE}>Sin país</option>}
            </select>
          )}
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as Sort)}
            aria-label="Ordenar biblioteca"
            className={selectClass}
          >
            <option value="recent">Añadidos recientemente</option>
            <option value="read">Leídos recientemente</option>
            <option value="title">Título (A–Z)</option>
            <option value="author">Autor (A–Z)</option>
            <option value="year">Año de publicación</option>
            <option value="rating">Mejor calificados</option>
          </select>
        </div>
        <LayoutToggle value={layout} onChange={setLayout} />
      </div>

      {visible.length === 0 ? (
        <p className="py-10 text-center text-sm text-stone-600 dark:text-stone-400">
          Ningún libro coincide con los filtros.
        </p>
      ) : layout === "spines" ? (
        <BookSpines books={visible} />
      ) : layout === "list" ? (
        <BookList books={visible} />
      ) : (
        <Bookshelf books={visible} />
      )}
    </div>
  );
}

/**
 * Para ordenar por fecha de lectura, la más reciente primero: lo que se está
 * leyendo va antes que todo y lo que no tiene fecha de fin, al final. Una fecha
 * parcial cuenta desde su primer día.
 */
function readOrder(book: Book): number {
  if (book.status === "reading") return Infinity;
  return book.finishedOn ? toDbDate(book.finishedOn).getTime() : -Infinity;
}

const LAYOUTS: { value: LibraryLayout; label: string; icon: ReactNode }[] = [
  {
    value: "covers",
    label: "Ver portadas",
    icon: (
      <>
        <rect x="3" y="4" width="7" height="16" rx="1" />
        <rect x="14" y="4" width="7" height="16" rx="1" />
      </>
    ),
  },
  {
    value: "spines",
    label: "Ver lomos",
    icon: (
      <>
        <rect x="3" y="5" width="4" height="15" rx="0.5" />
        <rect x="8" y="3" width="4" height="17" rx="0.5" />
        <path d="m14.5 6.5 3.9-1 3.6 13.6-3.9 1z" />
      </>
    ),
  },
  {
    value: "list",
    label: "Ver lista",
    icon: (
      <>
        <rect x="3" y="4" width="4" height="6" rx="0.5" />
        <rect x="3" y="14" width="4" height="6" rx="0.5" />
        <path d="M10 6h11M10 9h7M10 16h11M10 19h7" />
      </>
    ),
  },
];

/**
 * Alterna entre portadas y lomos. La elección va en la URL
 * (?view=spines, ?view=list) para que una recarga o un enlace compartido la conserve.
 */
function LayoutToggle({
  value,
  onChange,
}: {
  value: LibraryLayout;
  onChange: (layout: LibraryLayout) => void;
}) {
  function select(layout: LibraryLayout) {
    onChange(layout);
    setUrlParam("vista", null); // Nombre antiguo del mismo parámetro.
    setUrlParam("view", layout === "covers" ? null : layout);
  }

  return (
    <div
      role="group"
      aria-label="Vista de la biblioteca"
      className="flex shrink-0 rounded-md border border-stone-300 p-0.5 dark:border-stone-700"
    >
      {LAYOUTS.map((option) => (
        <button
          key={option.value}
          type="button"
          onClick={() => select(option.value)}
          aria-pressed={value === option.value}
          aria-label={option.label}
          title={option.label}
          className="rounded px-2 py-1 text-stone-500 hover:text-stone-900 aria-pressed:bg-stone-200 aria-pressed:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100 dark:aria-pressed:bg-stone-700 dark:aria-pressed:text-stone-100"
        >
          <svg
            aria-hidden
            viewBox="0 0 24 24"
            className="h-4 w-4"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinejoin="round"
            strokeLinecap="round"
          >
            {option.icon}
          </svg>
        </button>
      ))}
    </div>
  );
}

/**
 * Guarda un filtro o la vista en la URL sin recargar, para que una recarga o
 * un enlace compartido los conserven. null quita el parámetro.
 */
function setUrlParam(name: string, value: string | null) {
  const url = new URL(window.location.href);
  if (value === null) url.searchParams.delete(name);
  else url.searchParams.set(name, value);
  window.history.replaceState(null, "", url);
}
