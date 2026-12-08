"use client";

import { useId, useLayoutEffect, useSyncExternalStore } from "react";
import {
  applyTheme,
  readStoredTheme,
  THEME_STORAGE_KEY,
  type Theme,
} from "@/lib/theme";

// ---- Almacén: localStorage + aviso a los selectores montados ---------------

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function setTheme(theme: Theme) {
  try {
    if (theme === "system") localStorage.removeItem(THEME_STORAGE_KEY);
    else localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Sin localStorage (modo privado estricto): el cambio dura hasta recargar.
  }
  applyTheme(theme);
  listeners.forEach((listener) => listener());
}

/**
 * Va en el layout raíz. Vuelve a aplicar el tema guardado al montar (en
 * desarrollo, Strict Mode borra el atributo que puso el script de <head>) y
 * sigue los cambios hechos en otras pestañas.
 */
export function ThemeSync() {
  useLayoutEffect(() => {
    applyTheme(readStoredTheme());

    function onStorage(event: StorageEvent) {
      if (event.key !== THEME_STORAGE_KEY && event.key !== null) return;
      applyTheme(readStoredTheme());
      listeners.forEach((listener) => listener());
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);
  return null;
}

// ---- Selector --------------------------------------------------------------

const OPTIONS: { value: Theme; label: string; icon: React.ReactNode }[] = [
  {
    value: "system",
    label: "Sistema",
    icon: (
      <>
        <rect x="3" y="4" width="18" height="12" rx="2" />
        <path d="M8 20h8M12 16v4" />
      </>
    ),
  },
  {
    value: "light",
    label: "Claro",
    icon: (
      <>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
      </>
    ),
  },
  {
    value: "dark",
    label: "Oscuro",
    icon: <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9z" />,
  },
];

type Props = {
  /** Oculta la etiqueta "Tema" (sigue disponible para lectores de pantalla). */
  hideLegend?: boolean;
};

/**
 * Sistema / Claro / Oscuro como radios nativos, así las flechas del teclado
 * funcionan sin código extra. En el servidor no se conoce la preferencia, así
 * que hidrata con "Sistema" y se corrige justo después.
 */
export function ThemeSwitcher({ hideLegend = false }: Props) {
  const theme = useSyncExternalStore(subscribe, readStoredTheme, () => "system" as const);
  const name = useId();

  return (
    <fieldset>
      <legend
        className={hideLegend ? "sr-only" : "mb-1.5 text-xs text-stone-500 dark:text-stone-400"}
      >
        Tema
      </legend>
      <div className="grid grid-cols-3 gap-0.5 rounded-md bg-stone-200/70 p-0.5 dark:bg-stone-800">
        {OPTIONS.map((option) => (
          <label
            key={option.value}
            title={option.label}
            className="flex cursor-pointer items-center justify-center gap-1.5 rounded px-2 py-1 text-xs font-medium text-stone-600 hover:text-stone-900 has-checked:bg-white has-checked:text-stone-900 has-checked:shadow-sm has-focus-visible:outline-2 has-focus-visible:outline-emerald-600 dark:text-stone-400 dark:hover:text-stone-100 dark:has-checked:bg-stone-600 dark:has-checked:text-white"
          >
            <input
              type="radio"
              name={name}
              value={option.value}
              checked={theme === option.value}
              onChange={() => setTheme(option.value)}
              className="sr-only"
            />
            <svg
              aria-hidden
              viewBox="0 0 24 24"
              className="size-3.5 shrink-0"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              {option.icon}
            </svg>
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
