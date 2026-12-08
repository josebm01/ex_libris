export type Theme = "system" | "light" | "dark";

export const THEME_STORAGE_KEY = "theme";

/** Lo que hay guardado; cualquier otro valor cuenta como "seguir al sistema". */
export function readStoredTheme(): Theme {
  try {
    const value = localStorage.getItem(THEME_STORAGE_KEY);
    return value === "light" || value === "dark" ? value : "system";
  } catch {
    return "system";
  }
}

/** Pone (o quita) data-theme en <html>; sin atributo manda prefers-color-scheme. */
export function applyTheme(theme: Theme) {
  const root = document.documentElement;
  if (theme === "system") root.removeAttribute("data-theme");
  else root.setAttribute("data-theme", theme);
}

/**
 * Se ejecuta en <head> mientras se analiza el HTML, antes del primer pintado,
 * para que no parpadee el tema del sistema cuando hay otro elegido.
 */
export const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem(${JSON.stringify(
  THEME_STORAGE_KEY,
)});if(t==="light"||t==="dark")document.documentElement.setAttribute("data-theme",t)}catch(e){}})()`;
