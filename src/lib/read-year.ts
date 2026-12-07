/** Primer año que se ofrece al elegir cuándo se leyó un libro. */
export const MIN_READ_YEAR = 2005;

/** Años para elegir, el más reciente primero. */
export function readYearChoices(currentYear: number): number[] {
  return Array.from(
    { length: currentYear - MIN_READ_YEAR + 1 },
    (_, i) => currentYear - i,
  );
}
