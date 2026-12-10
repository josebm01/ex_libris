"use client";

import { useEffect, useId, useRef, useState } from "react";
import { authorKey, cleanAuthor } from "@/lib/authors";
import type { OpenLibraryAuthor } from "@/lib/types";

type Option =
  | { kind: "library"; name: string }
  | { kind: "new"; name: string }
  | { kind: "openLibrary"; author: OpenLibraryAuthor };

/** Letras (sin contar espacios ni acentos) a partir de las que se busca en Open Library. */
const MIN_REMOTE_QUERY = 2;
/** Espera tras la última tecla antes de buscar, para no buscar en cada letra. */
const REMOTE_DELAY_MS = 300;

type Props = {
  /** id del campo de texto, para el <label> del formulario. */
  id: string;
  /** Nombre del campo del formulario: cada autor se envía como un valor aparte. */
  name: string;
  /** Autores que ya están en la biblioteca, ofrecidos como sugerencias. */
  suggestions: string[];
  defaultValue?: string[];
  /** Se llama con los autores elegidos cada vez que se añade o quita uno. */
  onChange?: (authors: string[]) => void;
  /**
   * Se llama con la clave de Open Library de los autores elegidos de sus
   * sugerencias, por clave de autor (ver authorKey).
   */
  onOpenLibraryKeysChange?: (keys: Record<string, string>) => void;
};

function workCount(n: number) {
  return n === 1 ? "1 obra" : `${n.toLocaleString("es")} obras`;
}

/**
 * Elige uno o más autores. Sugiere primero los autores que ya están en la
 * biblioteca, para no tener que reescribirlos, y después los de Open Library.
 * Un nombre que no esté en ninguno se añade tal como se escribe.
 */
export function AuthorsInput({
  id,
  name,
  suggestions,
  defaultValue = [],
  onChange,
  onOpenLibraryKeysChange,
}: Props) {
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [selected, setSelected] = useState(defaultValue);
  const [olKeys, setOlKeys] = useState<Record<string, string>>({});
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  // Opción resaltada; -1 si no hay ninguna.
  const [active, setActive] = useState(-1);
  // Resultados de Open Library y la búsqueda a la que responden: si no es la
  // actual, todavía se está buscando.
  const [remote, setRemote] = useState<{ query: string; authors: OpenLibraryAuthor[] }>({
    query: "",
    authors: [],
  });

  const selectedKeys = new Set(selected.map(authorKey));
  const libraryKeys = new Set(suggestions.map(authorKey));
  const q = authorKey(query);
  const remoteQuery = q.length >= MIN_REMOTE_QUERY ? q : "";
  const matches = suggestions
    .filter((a) => !selectedKeys.has(authorKey(a)) && authorKey(a).includes(q))
    // Primero los nombres que empiezan con lo escrito; sort es estable, así
    // que el resto queda en orden alfabético.
    .sort(
      (a, b) =>
        Number(!authorKey(a).startsWith(q)) - Number(!authorKey(b).startsWith(q)),
    );
  const isKnown = selectedKeys.has(q) || libraryKeys.has(q);
  // Un autor de Open Library que ya está en la biblioteca o elegido no se repite.
  const remoteAuthors =
    remoteQuery && remote.query === remoteQuery
      ? remote.authors.filter((a) => {
          const key = authorKey(a.name);
          return !selectedKeys.has(key) && !libraryKeys.has(key);
        })
      : [];
  const searching = open && remoteQuery !== "" && remote.query !== remoteQuery;
  // "Añadir" va antes que Open Library: Enter añade lo escrito aunque sus
  // resultados lleguen mientras se escribe.
  const options: Option[] = [
    ...matches.map((a) => ({ kind: "library" as const, name: a })),
    ...(q && !isKnown ? [{ kind: "new" as const, name: cleanAuthor(query) }] : []),
    ...remoteAuthors.map((author) => ({ kind: "openLibrary" as const, author })),
  ];
  const firstRemote = options.findIndex((o) => o.kind === "openLibrary");
  const expanded = open && (options.length > 0 || searching);

  useEffect(() => {
    listRef.current
      ?.querySelector(`[data-index="${active}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [active]);

  // Busca en Open Library cuando se deja de escribir. Si falla, el campo
  // sigue funcionando con la biblioteca y lo escrito a mano.
  useEffect(() => {
    if (!open || !remoteQuery) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      let authors: OpenLibraryAuthor[] = [];
      try {
        const res = await fetch(
          `/api/authors/search?${new URLSearchParams({ q: remoteQuery })}`,
          { signal: controller.signal },
        );
        if (res.ok) ({ authors } = await res.json());
      } catch {
        if (controller.signal.aborted) return;
      }
      setRemote({ query: remoteQuery, authors });
    }, REMOTE_DELAY_MS);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [open, remoteQuery]);

  /** Añade autores, reutilizando la grafía de la biblioteca si ya lo tiene. */
  function add(names: string[]) {
    const next = [...selected];
    const keys = new Set(next.map(authorKey));
    for (const raw of names) {
      const clean = cleanAuthor(raw);
      const key = authorKey(clean);
      if (!clean || keys.has(key)) continue;
      keys.add(key);
      next.push(suggestions.find((a) => authorKey(a) === key) ?? clean);
    }
    select(next);
    setQuery("");
    setActive(-1);
  }

  /** Añade un autor de Open Library y recuerda su clave. */
  function addFromOpenLibrary(author: OpenLibraryAuthor) {
    add([author.name]);
    link({ ...olKeys, [authorKey(author.name)]: author.key });
  }

  function choose(option: Option) {
    if (option.kind === "openLibrary") addFromOpenLibrary(option.author);
    else add([option.name]);
  }

  function remove(author: string) {
    select(selected.filter((a) => a !== author));
    const key = authorKey(author);
    if (key in olKeys) {
      link(Object.fromEntries(Object.entries(olKeys).filter(([k]) => k !== key)));
    }
  }

  function select(next: string[]) {
    setSelected(next);
    onChange?.(next);
  }

  function link(next: Record<string, string>) {
    setOlKeys(next);
    onOpenLibraryKeysChange?.(next);
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    // Una coma termina un autor: al escribir "Ana, " o pegar "Ana, Luis".
    const parts = e.target.value.split(",");
    const rest = parts.pop() ?? "";
    if (parts.length > 0) add(parts);
    setQuery(rest);
    setOpen(true);
    setActive(rest.trim() ? 0 : -1);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setOpen(true);
        setActive((i) => Math.min(i + 1, options.length - 1));
        break;
      case "ArrowUp":
        e.preventDefault();
        setActive((i) => Math.max(i - 1, q ? 0 : -1));
        break;
      case "Enter": {
        // Enter añade un autor; si no hay nada escrito, envía el formulario.
        const option = expanded ? options[active] : undefined;
        if (option) {
          e.preventDefault();
          choose(option);
          setOpen(false);
        } else if (query.trim()) {
          e.preventDefault();
          add([query]);
          setOpen(false);
        }
        break;
      }
      case "Escape":
        if (expanded) {
          e.preventDefault();
          setOpen(false);
        }
        break;
      case "Backspace":
        if (!query && selected.length > 0) remove(selected[selected.length - 1]);
        break;
    }
  }

  return (
    <div className="relative">
      <div
        onClick={() => inputRef.current?.focus()}
        className="flex min-h-[38px] w-full cursor-text flex-wrap items-center gap-1.5 rounded-md border border-stone-300 bg-white px-2 py-1.5 text-sm focus-within:border-stone-900 dark:border-stone-700 dark:bg-stone-900 dark:focus-within:border-stone-100"
      >
        {selected.map((author) => (
          <span
            key={author}
            className="inline-flex items-center gap-1 rounded bg-stone-200 py-0.5 pr-1 pl-2 dark:bg-stone-800"
          >
            {author}
            <button
              type="button"
              onClick={() => remove(author)}
              aria-label={`Quitar a ${author}`}
              className="rounded px-1 text-stone-500 hover:bg-stone-300 hover:text-stone-900 dark:hover:bg-stone-700 dark:hover:text-stone-100"
            >
              ×
            </button>
            <input type="hidden" name={name} value={author} />
          </span>
        ))}
        <input
          ref={inputRef}
          id={id}
          // También se envía, por si el formulario se manda antes de añadir el autor.
          name={name}
          value={query}
          onChange={handleChange}
          onKeyDown={handleKeyDown}
          onFocus={() => setOpen(true)}
          onBlur={() => {
            if (query.trim()) add([query]);
            setOpen(false);
          }}
          role="combobox"
          aria-expanded={expanded}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={
            expanded && active >= 0 ? `${listId}-${active}` : undefined
          }
          autoComplete="off"
          spellCheck={false}
          placeholder={
            selected.length > 0 ? "Añadir otro autor" : "Escribe o elige un autor"
          }
          className="min-w-32 flex-1 bg-transparent px-1 py-0.5 outline-none"
        />
      </div>

      <ul
        ref={listRef}
        id={listId}
        role="listbox"
        aria-label="Autores"
        aria-busy={searching}
        hidden={!expanded}
        className="absolute z-20 mt-1 max-h-72 w-full overflow-auto rounded-md border border-stone-300 bg-white py-1 text-sm shadow-lg dark:border-stone-700 dark:bg-stone-900"
      >
        {options.map((option, i) => (
          <OptionItem
            key={
              option.kind === "openLibrary"
                ? option.author.key
                : option.kind === "new"
                  ? "\0new"
                  : option.name
            }
            option={option}
            id={`${listId}-${i}`}
            index={i}
            active={i === active}
            heading={i === firstRemote}
            onHover={() => setActive(i)}
            onChoose={() => choose(option)}
          />
        ))}
        {searching && (
          <li role="presentation" className="px-3 py-1.5 text-xs text-stone-500">
            Buscando en Open Library…
          </li>
        )}
      </ul>
    </div>
  );
}

function OptionItem({
  option,
  id,
  index,
  active,
  heading,
  onHover,
  onChoose,
}: {
  option: Option;
  id: string;
  index: number;
  active: boolean;
  /** Si es la primera de Open Library, lleva el encabezado de la sección. */
  heading: boolean;
  onHover: () => void;
  onChoose: () => void;
}) {
  const item = (
    <li
      id={id}
      data-index={index}
      role="option"
      aria-selected={active}
      // Mantiene el foco en el campo, para que blur no añada antes el texto escrito.
      onMouseDown={(e) => e.preventDefault()}
      onMouseEnter={onHover}
      onClick={onChoose}
      className={`cursor-pointer px-3 py-1.5 ${
        active ? "bg-stone-100 dark:bg-stone-800" : ""
      }`}
    >
      {option.kind === "openLibrary" ? (
        <>
          <span className="block">{option.author.name}</span>
          <span className="block truncate text-xs text-stone-500">
            {[
              option.author.topWork,
              workCount(option.author.workCount),
              option.author.years,
            ]
              .filter(Boolean)
              .join(" · ")}
          </span>
        </>
      ) : option.kind === "new" ? (
        <>
          <span className="text-stone-500">Añadir</span> «{option.name}»
        </>
      ) : (
        option.name
      )}
    </li>
  );
  if (!heading) return item;
  return (
    <>
      <li
        role="presentation"
        className="mt-1 border-t border-stone-200 px-3 pt-2 pb-1 text-xs font-medium tracking-wide text-stone-500 uppercase dark:border-stone-800"
      >
        En Open Library
      </li>
      {item}
    </>
  );
}
