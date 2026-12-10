/** Quita espacios repetidos: "Gabriel  García " → "Gabriel García". */
export function cleanAuthor(name: string): string {
  return name.trim().replace(/\s+/g, " ");
}

/**
 * Clave para comparar autores sin importar mayúsculas ni acentos, así
 * "defreds" y "Defreds", o "Garcia" y "García", cuentan como el mismo autor.
 */
export function authorKey(name: string): string {
  return cleanAuthor(name)
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}

/** Si es una clave de autor de Open Library, como "OL27363A". */
export function isOpenLibraryKey(value: unknown): value is string {
  return typeof value === "string" && /^OL\d{1,12}A$/.test(value);
}
