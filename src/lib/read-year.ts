/** Earliest year offered when choosing when a book was read. */
export const MIN_READ_YEAR = 2005;

/** Years to choose from, most recent first. */
export function readYearChoices(currentYear: number): number[] {
  return Array.from(
    { length: currentYear - MIN_READ_YEAR + 1 },
    (_, i) => currentYear - i,
  );
}
