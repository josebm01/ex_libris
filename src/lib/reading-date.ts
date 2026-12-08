/**
 * Fechas de lectura que pueden ser parciales: de un libro leído hace años
 * quizá solo se recuerda el año; de uno que se acaba de terminar, el día.
 * La base guarda una fecha con su precisión (ver `books.finished_on`); aquí
 * se trabaja con las partes que se conocen.
 */
export type PartialDate = {
  year: number;
  /** 1–12, o null si no se sabe. */
  month: number | null;
  /** 1–31, o null si no se sabe. Solo puede tenerlo una fecha con mes. */
  day: number | null;
};

export type DatePrecision = "year" | "month" | "day";

/** "want": en la lista "Por leer", fuera de la biblioteca y sin fechas. */
export type ReadingStatus = "want" | "reading" | "read";

/** Primer año que se ofrece al elegir cuándo se leyó un libro. */
export const MIN_READ_YEAR = 2005;

/** Años para elegir, el más reciente primero. */
export function readYearChoices(currentYear: number): number[] {
  return Array.from(
    { length: currentYear - MIN_READ_YEAR + 1 },
    (_, i) => currentYear - i,
  );
}

/**
 * Nombres escritos a mano en vez de salir de `Intl`: Node y los navegadores
 * podrían formatearlos distinto y romper la hidratación.
 */
export const MONTH_NAMES = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
];

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

export function precisionOf(date: PartialDate): DatePrecision {
  return date.day !== null ? "day" : date.month !== null ? "month" : "year";
}

/** Si las partes forman una fecha que existe (el 30 de febrero no). */
export function isValidPartialDate(date: PartialDate): boolean {
  const { year, month, day } = date;
  if (!Number.isInteger(year) || year < 1 || year > 9999) return false;
  if (month === null) return day === null;
  if (!Number.isInteger(month) || month < 1 || month > 12) return false;
  if (day === null) return true;
  return Number.isInteger(day) && day >= 1 && day <= daysInMonth(year, month);
}

/** La fecha que se guarda: las partes que faltan se rellenan con 1. */
export function toDbDate(date: PartialDate): Date {
  return new Date(Date.UTC(date.year, (date.month ?? 1) - 1, date.day ?? 1));
}

/** Lo contrario de toDbDate. Prisma entrega las columnas DATE a medianoche UTC. */
export function fromDbDate(
  date: Date | null,
  precision: DatePrecision | null,
): PartialDate | null {
  if (!date || !precision) return null;
  return {
    year: date.getUTCFullYear(),
    month: precision === "year" ? null : date.getUTCMonth() + 1,
    day: precision === "day" ? date.getUTCDate() : null,
  };
}

/**
 * Compara dos fechas solo hasta la precisión que ambas tienen: "marzo de
 * 2024" y "14 de marzo de 2024" son iguales. Negativo si `a` va antes.
 */
export function comparePartialDates(a: PartialDate, b: PartialDate): number {
  if (a.year !== b.year) return a.year - b.year;
  if (a.month === null || b.month === null) return 0;
  if (a.month !== b.month) return a.month - b.month;
  if (a.day === null || b.day === null) return 0;
  return a.day - b.day;
}

/** Días naturales de `from` a `to`. Solo tiene sentido con fechas de día. */
export function daysBetween(from: PartialDate, to: PartialDate): number {
  return Math.round((toDbDate(to).getTime() - toDbDate(from).getTime()) / 86_400_000);
}

/**
 * Cuántos días duró una lectura, contando el primero y el último (empezar y
 * terminar el mismo día es 1). Null si alguna fecha no llega al día.
 */
export function readingDays(
  started: PartialDate | null,
  finished: PartialDate | null,
): number | null {
  if (started?.day == null || finished?.day == null) return null;
  return daysBetween(started, finished) + 1;
}

/** "14 de marzo de 2026", "marzo de 2026" o "2026". */
export function formatPartialDate(date: PartialDate): string {
  if (date.month === null) return String(date.year);
  const month = `${MONTH_NAMES[date.month - 1]} de ${date.year}`;
  return date.day === null ? month : `${date.day} de ${month}`;
}

/** "el 14 de marzo de 2026", "en marzo de 2026" o "en 2026", tras un verbo. */
export function formatPartialDateAfterVerb(date: PartialDate): string {
  return `${date.day === null ? "en" : "el"} ${formatPartialDate(date)}`;
}

/** "Leído el 14 de marzo de 2026", "Leyendo desde marzo de 2026"… */
export function readingLabel(book: {
  status: ReadingStatus;
  startedOn: PartialDate | null;
  finishedOn: PartialDate | null;
}): string {
  if (book.status === "want") return "Por leer";
  if (book.status === "reading") {
    const from = book.startedOn;
    if (!from) return "Leyendo ahora";
    return `Leyendo desde ${from.day === null ? "" : "el "}${formatPartialDate(from)}`;
  }
  return book.finishedOn
    ? `Leído ${formatPartialDateAfterVerb(book.finishedOn)}`
    : "Fecha de lectura sin indicar";
}

/**
 * Hoy en la zona horaria del navegador. Solo en el cliente y fuera del
 * render (en un evento), para no depender de la hora del servidor.
 */
export function localToday(): PartialDate {
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() + 1, day: now.getDate() };
}

/** "1 día", "12 días". */
export function formatDays(days: number): string {
  return `${days.toLocaleString("es")} ${days === 1 ? "día" : "días"}`;
}
