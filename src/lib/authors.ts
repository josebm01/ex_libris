/** Collapses repeated spaces: "Gabriel  García " → "Gabriel García". */
export function cleanAuthor(name: string): string {
  return name.trim().replace(/\s+/g, " ");
}

/**
 * Comparison key for an author, ignoring case and accents, so "defreds" and
 * "Defreds", or "Garcia" and "García", count as the same author.
 */
export function authorKey(name: string): string {
  return cleanAuthor(name)
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();
}
