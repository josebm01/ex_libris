"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLayoutEffect, useRef, useState, useTransition } from "react";
import { authorKey } from "@/lib/authors";
import { saveBook } from "@/lib/collection-actions";
import { localToday, type PartialDate, type ReadingStatus } from "@/lib/reading-date";
import type { Book, Genre } from "@/lib/types";
import { AuthorsInput } from "@/components/book-form/authors-input";
import { BookCover } from "@/components/book/book-cover";
import { AuthorPhotoInput } from "@/components/book-form/author-photo-input";
import { CountryInput } from "@/components/book-form/country-input";
import { ReadingDateInput } from "@/components/book-form/reading-date-input";
import { StarRating } from "@/components/ui/star-rating";

// Portadas pequeñas: se guardan en la base de datos y se envían por una Server Action.
const COVER_MAX_WIDTH = 400;
const COVER_MAX_HEIGHT = 600;

async function resizeCover(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(
    1,
    COVER_MAX_WIDTH / bitmap.width,
    COVER_MAX_HEIGHT / bitmap.height,
  );
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D no disponible");
  // JPEG no tiene transparencia: pinta un fondo blanco para los PNG.
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.8);
}

function positiveInt(value: FormDataEntryValue | null) {
  const n = Number.parseInt(String(value ?? ""), 10);
  return Number.isFinite(n) && n > 0 ? n : null;
}

const STATUS_OPTIONS: { value: ReadingStatus; label: string }[] = [
  { value: "read", label: "Ya lo leí" },
  { value: "reading", label: "Lo estoy leyendo" },
  { value: "want", label: "Quiero leerlo" },
];

const inputClass =
  "w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm outline-none focus:border-stone-900 dark:border-stone-700 dark:bg-stone-900 dark:focus:border-stone-100";
const labelClass = "mb-1 block text-sm font-medium";

type Props = {
  /** El libro a editar. Omítelo para añadir uno nuevo. */
  book?: Book;
  /** Estado con que empieza un libro nuevo: "want" para añadirlo a "Por leer". */
  initialStatus?: ReadingStatus;
  currentYear: number;
  /** Los géneros configurables entre los que elegir. */
  genres: Genre[];
  /** Autores que ya están en la biblioteca, sugeridos en el campo de autores. */
  authors: string[];
  /** País conocido de cada autor, indexado por clave de autor (ver authorKey). */
  authorCountries: Record<string, string>;
  /** URL de la foto de cada autor que la tiene, indexada por clave de autor. */
  authorPhotos: Record<string, string>;
};

/**
 * Con Cache Components, Next.js oculta la página al navegar en vez de
 * desmontarla, así que un formulario guardado reaparecería con sus valores
 * anteriores. Tras guardar con éxito, vuelve a montar el formulario cuando la
 * página se oculta: la próxima visita empieza de cero, y un borrador sin
 * guardar se sigue conservando.
 */
export function BookForm(props: Props) {
  const [formKey, setFormKey] = useState(0);
  const saved = useRef(false);

  useLayoutEffect(() => {
    return () => {
      if (saved.current) {
        saved.current = false;
        setFormKey((key) => key + 1);
      }
    };
  }, []);

  return (
    <BookFormFields
      key={formKey}
      {...props}
      onSaved={() => {
        saved.current = true;
      }}
    />
  );
}

function BookFormFields({
  book,
  initialStatus = "read",
  currentYear,
  genres,
  authors,
  authorCountries,
  authorPhotos,
  onSaved,
}: Props & { onSaved: () => void }) {
  const router = useRouter();
  const [title, setTitle] = useState(book?.title ?? "");
  const [selectedAuthors, setSelectedAuthors] = useState(book?.authors ?? []);
  // País por clave de autor: al elegir un autor conocido se completa su país.
  const [countries, setCountries] = useState(authorCountries);
  // Foto que se muestra por clave de autor: la guardada o una recién elegida.
  const [photos, setPhotos] = useState<Record<string, string | null>>(authorPhotos);
  // Solo las fotos que cambian: data URL nueva o null para quitarla.
  const [photoChanges, setPhotoChanges] = useState<Record<string, string | null>>({});
  // Clave de Open Library por clave de autor, de los autores elegidos de sus sugerencias.
  const [olKeys, setOlKeys] = useState<Record<string, string>>({});
  // País que sugirió Wikidata por clave de autor, para decir de dónde salió.
  const [suggestedCountries, setSuggestedCountries] = useState<Record<string, string>>({});
  const [rating, setRating] = useState(book?.rating ?? null);
  const [status, setStatus] = useState<ReadingStatus>(book?.status ?? initialStatus);
  const [startedOn, setStartedOn] = useState<PartialDate | null>(
    book?.startedOn ?? null,
  );
  // Un libro nuevo se da por leído este año; el mes y el día quedan por indicar.
  const [finishedOn, setFinishedOn] = useState<PartialDate | null>(
    book ? book.finishedOn : { year: currentYear, month: null, day: null },
  );
  // Lo que muestra la portada: la URL de la portada guardada o un data URL recién redimensionado.
  const [coverImage, setCoverImage] = useState(book?.coverImage ?? null);
  // undefined: conserva la portada guardada; null: la quita; string: portada nueva.
  const [coverChange, setCoverChange] = useState<string | null | undefined>();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function changeStatus(next: ReadingStatus) {
    setStatus(next);
    // Lo normal es registrarlo el día que se empieza a leer.
    if (next === "reading" && !startedOn) setStartedOn(localToday());
    // Un libro de "Por leer" que se marca como leído se da por leído este año,
    // como uno nuevo. Uno que ya estaba leído conserva su "No lo recuerdo".
    if (next === "read" && !finishedOn && book && book.status !== "read") {
      setFinishedOn({ year: currentYear, month: null, day: null });
    }
  }

  /** Al elegir autores de Open Library, pide el país de los que no tienen. */
  function handleOpenLibraryKeys(next: Record<string, string>) {
    for (const [key, olKey] of Object.entries(next)) {
      if (olKeys[key] !== olKey && !(key in countries)) suggestCountry(key, olKey);
    }
    setOlKeys(next);
  }

  async function suggestCountry(key: string, olKey: string) {
    let country: string | null = null;
    try {
      const res = await fetch(`/api/authors/country?${new URLSearchParams({ key: olKey })}`);
      if (res.ok) ({ country } = await res.json());
    } catch {
      // Sin sugerencia: el país se elige a mano.
    }
    if (!country) return;
    // Solo si sigue sin país: no pisa uno elegido (o quitado) mientras llegaba.
    setCountries((c) => (key in c ? c : { ...c, [key]: country }));
    setSuggestedCountries((s) => ({ ...s, [key]: country }));
  }

  async function handleCoverChange(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await resizeCover(file);
      setCoverImage(dataUrl);
      setCoverChange(dataUrl);
      setError(null);
    } catch {
      setError("No pudimos leer esa imagen. Prueba con un JPG o PNG.");
    }
    // Permite elegir de nuevo el mismo archivo después de quitarlo.
    input.value = "";
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setError("El título es obligatorio.");
      return;
    }

    const bookAuthors = data
      .getAll("authors")
      .map((a) => String(a).trim())
      .filter(Boolean);
    const input = {
      title: cleanTitle,
      authors: bookAuthors,
      authorCountries: Object.fromEntries(
        // "" es "Sin especificar": borra el país.
        bookAuthors.map((a) => [a, countries[authorKey(a)] || null]),
      ),
      authorPhotos: Object.fromEntries(
        bookAuthors
          .filter((a) => authorKey(a) in photoChanges)
          .map((a) => [a, photoChanges[authorKey(a)]]),
      ),
      authorOlKeys: Object.fromEntries(
        bookAuthors
          .filter((a) => authorKey(a) in olKeys)
          .map((a) => [a, olKeys[authorKey(a)]]),
      ),
      // Lo que está por leer no se califica ni tiene fechas.
      rating: status === "want" ? null : positiveInt(data.get("rating")),
      firstPublishYear: positiveInt(data.get("year")),
      pages: positiveInt(data.get("pages")),
      description: String(data.get("description") ?? "").trim() || null,
      notes: String(data.get("notes") ?? "").trim() || null,
      status,
      startedOn: status === "want" ? null : startedOn,
      finishedOn: status === "read" ? finishedOn : null,
      genreIds: data
        .getAll("genreIds")
        .map(positiveInt)
        .filter((id) => id !== null),
      coverImage: coverChange,
    };

    setError(null);
    startTransition(async () => {
      let result;
      try {
        result = await saveBook(book?.id ?? null, input);
      } catch {
        setError("No pudimos guardar el libro. Inténtalo de nuevo.");
        return;
      }
      if (result.ok) {
        onSaved();
        router.push(`/book/${result.id}`);
      } else {
        setError(result.error);
      }
    });
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="grid gap-8 md:grid-cols-[220px_1fr]"
      noValidate
    >
      <div className="flex flex-col gap-3">
        <div className="mx-auto w-40 md:w-full">
          <BookCover
            coverImage={coverImage}
            title={title.trim() || "Sin título"}
          />
        </div>
        <label className="cursor-pointer rounded-md border border-stone-300 px-3 py-2 text-center text-sm font-medium hover:bg-stone-100 focus-within:outline-2 focus-within:outline-stone-900 dark:border-stone-700 dark:hover:bg-stone-900">
          {coverImage ? "Cambiar portada" : "Subir portada"}
          <input
            type="file"
            accept="image/*"
            onChange={handleCoverChange}
            className="sr-only"
          />
        </label>
        {coverImage && (
          <button
            type="button"
            onClick={() => {
              setCoverImage(null);
              setCoverChange(null);
            }}
            className="text-xs text-stone-500 underline hover:text-stone-900 dark:hover:text-stone-100"
          >
            Quitar portada
          </button>
        )}
      </div>

      <div className="flex flex-col gap-5">
        <div>
          <label htmlFor="title" className={labelClass}>
            Título <span className="text-red-600">*</span>
          </label>
          <input
            id="title"
            name="title"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            autoFocus={!book}
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="authors" className={labelClass}>
            Autor(es)
          </label>
          <AuthorsInput
            id="authors"
            name="authors"
            suggestions={authors}
            defaultValue={book?.authors}
            onChange={setSelectedAuthors}
            onOpenLibraryKeysChange={handleOpenLibraryKeys}
          />
          {selectedAuthors.length > 0 && (
            <div className="mt-3 flex flex-col gap-2">
              {selectedAuthors.map((author, i) => {
                const key = authorKey(author);
                return (
                  <div
                    key={key}
                    className="grid grid-cols-[auto_minmax(0,1fr)_minmax(0,15rem)] items-center gap-3"
                  >
                    <AuthorPhotoInput
                      author={author}
                      src={photos[key] ?? null}
                      onChange={(dataUrl) => {
                        setPhotos({ ...photos, [key]: dataUrl });
                        setPhotoChanges({ ...photoChanges, [key]: dataUrl });
                        setError(null);
                      }}
                      onError={setError}
                    />
                    <label
                      htmlFor={`country-${i}`}
                      className="min-w-0 text-sm text-stone-600 dark:text-stone-400"
                      title={author}
                    >
                      <span className="block truncate">País de {author}</span>
                      {countries[key] && countries[key] === suggestedCountries[key] && (
                        <span className="block text-xs text-stone-500">
                          Sugerido por Wikidata; puedes cambiarlo
                        </span>
                      )}
                    </label>
                    <CountryInput
                      id={`country-${i}`}
                      value={countries[key] || null}
                      onChange={(code) =>
                        // "" (no una clave ausente) para que al guardar se borre.
                        setCountries({ ...countries, [key]: code ?? "" })
                      }
                    />
                  </div>
                );
              })}
              <p className="text-xs text-stone-500">
                El país y la foto se guardan en el autor: aplican a todos sus libros.
              </p>
            </div>
          )}
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="year" className={labelClass}>
              Año de publicación
            </label>
            <input
              id="year"
              name="year"
              type="number"
              inputMode="numeric"
              min={1}
              max={2100}
              defaultValue={book?.firstPublishYear ?? undefined}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="pages" className={labelClass}>
              Páginas
            </label>
            <input
              id="pages"
              name="pages"
              type="number"
              inputMode="numeric"
              min={1}
              defaultValue={book?.pages ?? undefined}
              className={inputClass}
            />
          </div>
        </div>

        <div role="group" aria-labelledby="genres-label">
          <div className="mb-2 flex items-baseline justify-between gap-2">
            <span id="genres-label" className="text-sm font-medium">
              Géneros{" "}
              <span className="font-normal text-stone-500">(elige los que quieras)</span>
            </span>
            <Link
              href="/settings"
              className="text-xs text-stone-500 underline hover:text-stone-900 dark:hover:text-stone-100"
            >
              Gestionar géneros
            </Link>
          </div>
          {genres.length === 0 ? (
            <p className="text-sm text-stone-500">
              No tienes géneros. Puedes crearlos en Ajustes.
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {genres.map((genre) => (
                <label
                  key={genre.id}
                  className="cursor-pointer rounded-full border border-stone-300 px-3 py-1 text-sm text-stone-700 select-none hover:border-stone-500 has-checked:border-stone-900 has-checked:bg-stone-900 has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-amber-400 dark:border-stone-700 dark:text-stone-300 dark:hover:border-stone-500 dark:has-checked:border-stone-100 dark:has-checked:bg-stone-100 dark:has-checked:text-stone-900"
                >
                  <input
                    type="checkbox"
                    name="genreIds"
                    value={genre.id}
                    defaultChecked={book?.genres.some((g) => g.id === genre.id)}
                    className="sr-only"
                  />
                  {genre.name}
                </label>
              ))}
            </div>
          )}
        </div>

        <fieldset className="flex flex-col gap-4 rounded-lg border border-stone-200 p-4 dark:border-stone-800">
          <legend className="px-1 text-sm font-medium">Lectura</legend>
          <div
            role="radiogroup"
            aria-label="Estado de lectura"
            className="grid grid-cols-3 rounded-md border border-stone-300 p-0.5 dark:border-stone-700"
          >
            {STATUS_OPTIONS.map((option) => (
              <label
                key={option.value}
                className="cursor-pointer rounded px-3 py-1.5 text-center text-sm font-medium text-stone-600 has-checked:bg-stone-900 has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-amber-400 dark:text-stone-400 dark:has-checked:bg-stone-100 dark:has-checked:text-stone-900"
              >
                <input
                  type="radio"
                  name="status"
                  value={option.value}
                  checked={status === option.value}
                  onChange={() => changeStatus(option.value)}
                  className="sr-only"
                />
                {option.label}
              </label>
            ))}
          </div>

          {status === "read" && (
            <ReadingDateInput
              id="finishedOn"
              legend="¿Cuándo lo terminaste?"
              value={finishedOn}
              onChange={setFinishedOn}
              currentYear={currentYear}
            />
          )}
          {status === "want" ? (
            <p className="text-xs text-stone-500">
              Se guarda en tu lista «Por leer», fuera de la biblioteca y de las
              estadísticas. Cuando lo empieces o lo termines, márcalo desde su
              página y pasará a la biblioteca.
            </p>
          ) : (
            <>
              <ReadingDateInput
                id="startedOn"
                legend={
                  <>
                    ¿Cuándo lo empezaste?
                    {status === "read" && (
                      <span className="font-normal text-stone-500"> (opcional)</span>
                    )}
                  </>
                }
                value={startedOn}
                onChange={setStartedOn}
                currentYear={currentYear}
              />
              <p className="text-xs text-stone-500">
                Si no recuerdas el mes o el día, déjalos vacíos. Con el día de
                inicio y de fin verás cuánto tardaste en leerlo; sin mes, el libro
                no aparece en la gráfica por mes.
              </p>
            </>
          )}
        </fieldset>

        {status !== "want" && (
          <div>
            <p className={labelClass}>
              Calificación{" "}
              <span className="font-normal text-stone-500">(opcional)</span>
            </p>
            <StarRating
              name="rating"
              value={rating}
              onChange={setRating}
              size="lg"
            />
          </div>
        )}

        <div>
          <label htmlFor="description" className={labelClass}>
            Descripción/Sinopsis
          </label>
          <textarea
            id="description"
            name="description"
            rows={6}
            defaultValue={book?.description ?? undefined}
            placeholder="¿De qué trata el libro?"
            className={inputClass}
          />
        </div>

        <div>
          <label htmlFor="notes" className={labelClass}>
            Notas{" "}
            <span className="font-normal text-stone-500">(opcional)</span>
          </label>
          <textarea
            id="notes"
            name="notes"
            rows={4}
            defaultValue={book?.notes ?? undefined}
            placeholder="Cualquier cosa extra: dónde lo conseguiste, a quién se lo prestaste, citas favoritas…"
            className={inputClass}
          />
        </div>

        {error && (
          <p role="alert" className="text-sm text-red-600 dark:text-red-400">
            {error}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={pending}
            className="rounded-md bg-stone-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-stone-700 disabled:cursor-wait disabled:opacity-60 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-stone-300"
          >
            {pending
              ? "Guardando…"
              : book
                ? "Guardar cambios"
                : status === "want"
                  ? "Añadir a Por leer"
                  : "Añadir a mi biblioteca"}
          </button>
          <Link
            href={
              book
                ? `/book/${book.id}`
                : initialStatus === "want"
                  ? "/to-read"
                  : "/library"
            }
            className="text-sm text-stone-600 hover:text-stone-900 hover:underline dark:text-stone-400 dark:hover:text-stone-100"
          >
            Cancelar
          </Link>
        </div>
      </div>
    </form>
  );
}

export function BookFormSkeleton() {
  return (
    <div className="grid animate-pulse gap-8 md:grid-cols-[220px_1fr]">
      <div className="mx-auto aspect-2/3 w-40 rounded-md bg-stone-200 md:w-full dark:bg-stone-800" />
      <div className="flex flex-col gap-5">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-14 rounded bg-stone-200 dark:bg-stone-800" />
        ))}
        <div className="h-36 rounded bg-stone-200 dark:bg-stone-800" />
      </div>
    </div>
  );
}
