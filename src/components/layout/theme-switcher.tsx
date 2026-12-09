"use client";

import { useLayoutEffect, useSyncExternalStore } from "react";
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

// ---- Interruptor -----------------------------------------------------------

const DARK_QUERY = "(prefers-color-scheme: dark)";

function subscribeToSystem(listener: () => void) {
  const media = window.matchMedia(DARK_QUERY);
  media.addEventListener("change", listener);
  return () => media.removeEventListener("change", listener);
}

/** El tema elegido ("system" mientras no se toque el interruptor). */
function useStoredTheme() {
  return useSyncExternalStore(subscribe, readStoredTheme, () => "system" as const);
}

/**
 * Interruptor claro/oscuro: sol a la izquierda, luna a la derecha. Mientras no
 * se toque sigue al sistema. La posición y los colores salen de la variante
 * `dark:`, así se pinta bien desde el primer momento aunque el servidor no
 * conozca el tema; solo `aria-checked` espera a hidratar.
 */
export function ThemeSwitcher() {
  const stored = useStoredTheme();
  const systemDark = useSyncExternalStore(
    subscribeToSystem,
    () => window.matchMedia(DARK_QUERY).matches,
    () => false,
  );
  const isDark = stored === "dark" || (stored === "system" && systemDark);

  return (
    <button
      type="button"
      role="switch"
      aria-checked={isDark}
      aria-label="Modo oscuro"
      title={isDark ? "Cambiar a modo claro" : "Cambiar a modo oscuro"}
      onClick={() => setTheme(isDark ? "light" : "dark")}
      className="flex h-8 w-14 shrink-0 cursor-pointer items-center rounded-full bg-stone-800 p-1 shadow-inner transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 motion-reduce:transition-none dark:bg-stone-100"
    >
      <span className="flex size-6 items-center justify-center rounded-full bg-white text-stone-900 shadow transition-[translate,background-color] motion-reduce:transition-none dark:translate-x-6 dark:bg-stone-950 dark:text-white">
        <svg
          aria-hidden
          viewBox="0 0 24 24"
          className="size-4 dark:hidden"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        >
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
        </svg>
        <svg aria-hidden viewBox="0 0 24 24" className="hidden size-4 dark:block" fill="currentColor">
          <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9z" />
        </svg>
      </span>
    </button>
  );
}

/** "Usar el del sistema", solo cuando se eligió claro u oscuro con el interruptor. */
export function ThemeSystemReset() {
  const stored = useStoredTheme();
  if (stored === "system") return null;
  return (
    <button
      type="button"
      onClick={() => setTheme("system")}
      className="w-full rounded px-3 py-2 text-left text-sm text-stone-700 hover:bg-stone-100 dark:text-stone-300 dark:hover:bg-stone-800"
    >
      Usar el tema del sistema
    </button>
  );
}
