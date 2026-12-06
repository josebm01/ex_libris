"use client";

import { useEffect, useId, useRef, useState } from "react";
import { authorKey, cleanAuthor } from "@/lib/authors";

type Option = { name: string; isNew: boolean };

type Props = {
  /** id of the text input, for the form's <label>. */
  id: string;
  /** Form field name: each author is submitted as its own value. */
  name: string;
  /** Authors already in the library, offered as suggestions. */
  suggestions: string[];
  defaultValue?: string[];
};

/**
 * Picks one or more authors. Suggests the authors already in the library so
 * they don't need retyping; a name that isn't there is added as a new author.
 */
export function AuthorsInput({ id, name, suggestions, defaultValue = [] }: Props) {
  const listId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [selected, setSelected] = useState(defaultValue);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  // Highlighted option; -1 when none.
  const [active, setActive] = useState(-1);

  const selectedKeys = new Set(selected.map(authorKey));
  const q = authorKey(query);
  const matches = suggestions
    .filter((a) => !selectedKeys.has(authorKey(a)) && authorKey(a).includes(q))
    // Names that start with what was typed first; sort is stable, so the
    // rest stay alphabetical.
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

  /** Adds authors, reusing the library's spelling for one it already has. */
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
    setSelected(next);
    setQuery("");
    setActive(-1);
  }

  function remove(author: string) {
    setSelected(selected.filter((a) => a !== author));
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    // A comma finishes an author: typing "Ana, " or pasting "Ana, Luis".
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
        // Enter adds an author; with nothing typed it submits the form.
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
          // Submitted too, in case the form is sent before the author is added.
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
            // Keep focus in the input, so blur doesn't add the typed text first.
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
