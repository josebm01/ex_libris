"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLayoutEffect, useRef, useState, useTransition } from "react";
import { saveBook } from "@/lib/collection-actions";
import { readYearChoices } from "@/lib/read-year";
import type { Book, Genre } from "@/lib/types";
import { AuthorsInput } from "./authors-input";
import { BookCover } from "./book-cover";

// Keep covers small: they're stored in the database and sent through a Server Action.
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
  // JPEG has no transparency: paint a white background for PNGs.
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

const inputClass =
  "w-full rounded-md border border-stone-300 bg-white px-3 py-2 text-sm outline-none focus:border-stone-900 dark:border-stone-700 dark:bg-stone-900 dark:focus:border-stone-100";
const labelClass = "mb-1 block text-sm font-medium";

type Props = {
  /** The book to edit. Omit to add a new one. */
  book?: Book;
  currentYear: number;
  /** The configurable genres to choose from. */
  genres: Genre[];
  /** Authors already in the library, suggested in the authors field. */
  authors: string[];
};

/**
 * With Cache Components, Next.js hides the page on navigation instead of
 * unmounting it, so a saved form would reappear with its old values. After a
 * successful save, remount the form when the page is hidden: the next visit
 * starts fresh, while an unsaved draft is still kept.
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
  currentYear,
  genres,
  authors,
  onSaved,
}: Props & { onSaved: () => void }) {
  const router = useRouter();
  const [title, setTitle] = useState(book?.title ?? "");
  // What the cover shows: the saved cover URL or a freshly resized data URL.
  const [coverImage, setCoverImage] = useState(book?.coverImage ?? null);
  // undefined: keep the saved cover; null: remove it; string: new cover.
  const [coverChange, setCoverChange] = useState<string | null | undefined>();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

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
    // Allow choosing the same file again after removing it.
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

    const input = {
      title: cleanTitle,
      authors: data
        .getAll("authors")
        .map((a) => String(a).trim())
        .filter(Boolean),
      firstPublishYear: positiveInt(data.get("year")),
      pages: positiveInt(data.get("pages")),
      description: String(data.get("description") ?? "").trim() || null,
      notes: String(data.get("notes") ?? "").trim() || null,
      readYear: positiveInt(data.get("readYear")),
      genreId: positiveInt(data.get("genreId")),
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
          />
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

        <div>
          <div className="mb-1 flex items-baseline justify-between gap-2">
            <label htmlFor="genreId" className="text-sm font-medium">
              Género
            </label>
            <Link
              href="/settings"
              className="text-xs text-stone-500 underline hover:text-stone-900 dark:hover:text-stone-100"
            >
              Gestionar géneros
            </Link>
          </div>
          <select
            id="genreId"
            name="genreId"
            defaultValue={book?.genre?.id ?? ""}
            className={inputClass}
          >
            <option value="">Sin género</option>
            {genres.map((genre) => (
              <option key={genre.id} value={genre.id}>
                {genre.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="readYear" className={labelClass}>
            ¿Cuándo lo leíste?
          </label>
          <select
            id="readYear"
            name="readYear"
            // New books default to this year.
            defaultValue={book ? (book.readYear ?? "") : currentYear}
            className={inputClass}
          >
            {readYearChoices(currentYear).map((year) => (
              <option key={year} value={year}>
                {year}
                {year === currentYear ? " (este año)" : ""}
              </option>
            ))}
            <option value="">No lo recuerdo</option>
          </select>
          <p className="mt-1 text-xs text-stone-500">
            Los libros leídos en otros años no cuentan en las estadísticas de
            este año.
          </p>
        </div>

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
                : "Añadir a mi biblioteca"}
          </button>
          <Link
            href={book ? `/book/${book.id}` : "/library"}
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
      <div className="mx-auto aspect-[2/3] w-40 rounded-md bg-stone-200 md:w-full dark:bg-stone-800" />
      <div className="flex flex-col gap-5">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-14 rounded bg-stone-200 dark:bg-stone-800" />
        ))}
        <div className="h-36 rounded bg-stone-200 dark:bg-stone-800" />
      </div>
    </div>
  );
}
