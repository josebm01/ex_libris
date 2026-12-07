"use client";

import { useEffect, useId, useRef, useState } from "react";
import { countryFlag, countryName, searchCountries } from "@/lib/countries";

type Props = {
  /** id del campo de texto, para el <label> del formulario. */
  id: string;
  /** Código ISO del país elegido, o null. */
  value: string | null;
  onChange: (code: string | null) => void;
};

/**
 * Elige un país escribiendo parte de su nombre. Muestra el país elegido
 * cuando no se está usando; al enfocarlo empieza una nueva búsqueda.
 */
export function CountryInput({ id, value, onChange }: Props) {
  const listId = useId();
  const listRef = useRef<HTMLUListElement>(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  // Opción resaltada; -1 si no hay ninguna.
  const [active, setActive] = useState(-1);

  const options = searchCountries(query);
  const expanded = open && options.length > 0;

  useEffect(() => {
    if (!open) return;
    listRef.current
      ?.querySelector(`[data-index="${active}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  function openList() {
    setOpen(true);
    setQuery("");
    // Empieza en el país elegido, para que la lista se abra donde está.
    setActive(value ? searchCountries("").findIndex((c) => c.code === value) : -1);
  }

  function choose(code: string) {
    onChange(code);
    setOpen(false);
    setQuery("");
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        if (!open) openList();
        else setActive((i) => Math.min(i + 1, options.length - 1));
        break;
      case "ArrowUp":
        e.preventDefault();
        setActive((i) => Math.max(i - 1, 0));
        break;
      case "Enter":
        // Nunca envía el formulario mientras se busca.
        if (open) {
          e.preventDefault();
          const option = options[active] ?? (query.trim() ? options[0] : undefined);
          if (option) choose(option.code);
          else setOpen(false);
        }
        break;
      case "Escape":
        if (open) {
          e.preventDefault();
          setOpen(false);
          setQuery("");
        }
        break;
    }
  }

  const showFlag = value !== null && !open;

  return (
    <div className="relative">
      {showFlag && (
        <span
          aria-hidden
          className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm"
        >
          {countryFlag(value)}
        </span>
      )}
      <input
        id={id}
        value={open ? query : value ? countryName(value) : ""}
        onChange={(e) => {
          setQuery(e.target.value);
          setOpen(true);
          setActive(e.target.value.trim() ? 0 : -1);
        }}
        onKeyDown={handleKeyDown}
        onFocus={openList}
        onClick={() => !open && openList()}
        onBlur={() => {
          setOpen(false);
          setQuery("");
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
          open && value ? countryName(value) : "Buscar país…"
        }
        className={`w-full rounded-md border border-stone-300 bg-white py-2 pr-8 text-sm outline-none focus:border-stone-900 dark:border-stone-700 dark:bg-stone-900 dark:focus:border-stone-100 ${
          showFlag ? "pl-9" : "pl-3"
        }`}
      />
      {value !== null && !open && (
        <button
          type="button"
          onClick={() => onChange(null)}
          aria-label="Quitar país"
          className="absolute top-1/2 right-1.5 -translate-y-1/2 rounded px-1.5 text-stone-500 hover:bg-stone-100 hover:text-stone-900 dark:hover:bg-stone-800 dark:hover:text-stone-100"
        >
          ×
        </button>
      )}

      <ul
        ref={listRef}
        id={listId}
        role="listbox"
        aria-label="Países"
        hidden={!open}
        className="absolute z-20 mt-1 max-h-60 w-full overflow-auto rounded-md border border-stone-300 bg-white py-1 text-sm shadow-lg dark:border-stone-700 dark:bg-stone-900"
      >
        {options.length === 0 ? (
          <li className="px-3 py-1.5 text-stone-500">Ningún país coincide.</li>
        ) : (
          options.map((country, i) => (
            <li
              key={country.code}
              id={`${listId}-${i}`}
              data-index={i}
              role="option"
              aria-selected={country.code === value}
              // Mantiene el foco en el campo hasta que se complete el clic.
              onMouseDown={(e) => e.preventDefault()}
              onMouseEnter={() => setActive(i)}
              onClick={() => choose(country.code)}
              className={`flex cursor-pointer items-center gap-2 px-3 py-1.5 ${
                i === active ? "bg-stone-100 dark:bg-stone-800" : ""
              }`}
            >
              <span aria-hidden>{countryFlag(country.code)}</span>
              <span className="flex-1">{country.name}</span>
              {country.code === value && (
                <span aria-hidden className="text-stone-500">
                  ✓
                </span>
              )}
            </li>
          ))
        )}
      </ul>
    </div>
  );
}
