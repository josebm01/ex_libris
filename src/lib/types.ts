import type { PartialDate, ReadingStatus } from "./reading-date";

/** Un género de la lista configurable (Ajustes). */
export type Genre = { id: number; name: string };

export type GenreWithCount = Genre & { bookCount: number };

/**
 * Un libro de la biblioteca o de la lista "Por leer" (una fila de la tabla
 * `books`, sin los bytes de la portada).
 */
export type Book = {
  /** UUID. */
  id: string;
  title: string;
  authors: string[];
  firstPublishYear: number | null;
  /** URL de la portada subida (/book/{id}/cover), o null si no tiene. */
  coverImage: string | null;
  description: string | null;
  notes: string | null;
  pages: number | null;
  status: ReadingStatus;
  /** Cuándo lo empezó; null si no lo sabe o si todavía no lo empieza. */
  startedOn: PartialDate | null;
  /** Cuándo lo terminó; null si no lo recuerda o si todavía lo está leyendo. */
  finishedOn: PartialDate | null;
  /** De 1 a 5 estrellas; null si no está calificado. */
  rating: number | null;
  /**
   * País (ISO 3166-1 alfa-2) de cada autor que lo tiene, por el nombre tal
   * como aparece en `authors`.
   */
  authorCountries: Record<string, string>;
  /** URL de la foto (/author/photo?key=…) de cada autor que la tiene, por nombre. */
  authorPhotos: Record<string, string>;
  /** En orden alfabético; vacío si no tiene. */
  genres: Genre[];
  /** Fecha ISO de cuándo se añadió. */
  addedAt: string;
};

/** Lo que el usuario llena para añadir o editar un libro. */
export type BookInput = {
  title: string;
  authors: string[];
  firstPublishYear: number | null;
  pages: number | null;
  description: string | null;
  notes: string | null;
  status: ReadingStatus;
  startedOn: PartialDate | null;
  /** Se ignora si `status` no es "read". */
  finishedOn: PartialDate | null;
  /** De 1 a 5 estrellas; null si no está calificado. */
  rating: number | null;
  /**
   * Código de país de cada autor, por nombre de autor; null lo borra. El país
   * es del autor, así que aplica a todos sus libros.
   */
  authorCountries: Record<string, string | null>;
  /**
   * Fotos de autor que cambian, por nombre de autor: un data URL la reemplaza
   * y null la quita. Un autor que no venga conserva la suya. Como el país, la
   * foto es del autor.
   */
  authorPhotos?: Record<string, string | null>;
  /**
   * Clave de Open Library de los autores elegidos de sus sugerencias, por
   * nombre de autor. Un autor que no venga conserva la que tuviera.
   */
  authorOlKeys?: Record<string, string>;
  /** Ids de géneros del usuario; vacío para ninguno. */
  genreIds: number[];
  /** Una portada nueva como data URL, null para quitarla, undefined para conservarla. */
  coverImage?: string | null;
};

/** Un autor sugerido por Open Library en el campo de autores. */
export type OpenLibraryAuthor = {
  /** Su clave en Open Library, como "OL27363A". */
  key: string;
  /** El nombre, en alfabeto latino si Open Library lo tiene así. */
  name: string;
  /** Su obra más conocida, para distinguirlo de otros con el mismo nombre. */
  topWork: string | null;
  workCount: number;
  /** "1927–2014", "1980" o null. */
  years: string | null;
};
