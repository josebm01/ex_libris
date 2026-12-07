"use client";

import { useEffect, useId, useRef, useState } from "react";
import { authorKey, cleanAuthor } from "@/lib/authors";

type Option = { name: string; isNew: boolean };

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
};

/**
 * Elige uno o más autores. Sugiere los autores que ya están en la biblioteca
 * para no tener que reescribirlos; un nombre que no esté se añade como autor
 * nuevo.
 */
export function AuthorsInput({
  id,
  name,
  suggestions,
  defaultValue = [],
  onChange,
}: Props) {
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [selected, setSelected] = useState(defaultValue);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  // Opción resaltada; -1 si no hay ninguna.
  const [active, setActive] = useState(-1);

  const selectedKeys = new Set(selected.map(authorKey));
  const q = authorKey(query);
  const matches = suggestions
    .filter((a) => !selectedKeys.has(authorKey(a)) && authorKey(a).includes(q))
    // Primero los nombres que empiezan con lo escrito; sort es estable, así
    // que el resto queda en orden alfabético.
    .sort(
      (a, b) =>
        Number(!authorKey(a).startsWith(q)) - Number(!authorKey(b).startsWith(q)),
    );
  const isKnown =
    selectedKeys.has(q) || suggestions.some((a) => authorKey(a) === q);
  const options: Option[] = [
    ...matches.map((a) => ({ name: a, isNew: false })),
    ...(q && !isKnown ? [{ name: cleanAuthor(query), isNew: true }] : []),
  ];
  const expanded = open && options.length > 0;

  useEffect(() => {
    listRef.current
      ?.querySelector(`[data-index="${active}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [active]);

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

  function remove(author: string) {
    select(selected.filter((a) => a !== author));
  }

  function select(next: string[]) {
    setSelected(next);
    onChange?.(next);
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
          add([option.name]);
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
        hidden={!expanded}
        className="absolute z-20 mt-1 max-h-60 w-full overflow-auto rounded-md border border-stone-300 bg-white py-1 text-sm shadow-lg dark:border-stone-700 dark:bg-stone-900"
      >
        {options.map((option, i) => (
          <li
            key={option.isNew ? "\0new" : option.name}
            id={`${listId}-${i}`}
            data-index={i}
            role="option"
            aria-selected={i === active}
            // Mantiene el foco en el campo, para que blur no añada antes el texto escrito.
            onMouseDown={(e) => e.preventDefault()}
            onMouseEnter={() => setActive(i)}
            onClick={() => add([option.name])}
            className={`cursor-pointer px-3 py-1.5 ${
              i === active ? "bg-stone-100 dark:bg-stone-800" : ""
            }`}
          >
            {option.isNew ? (
              <>
                <span className="text-stone-500">Añadir</span> «{option.name}»
              </>
            ) : (
              option.name
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
