export const MAX_RATING = 5;

/** "4 de 5 estrellas", para lectores de pantalla y tooltips. */
export function ratingLabel(stars: number): string {
  return `${stars} de ${MAX_RATING} ${stars === 1 ? "estrella" : "estrellas"}`;
}

/** "★★★★☆" */
export function ratingStars(stars: number): string {
  return "★".repeat(stars) + "☆".repeat(MAX_RATING - stars);
}
