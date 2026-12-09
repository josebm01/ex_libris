import Link from "next/link";
import { getCollectionBook } from "@/lib/collection";
import { countryFlag, countryName } from "@/lib/countries";
import { formatDays, formatPartialDate, readingDays } from "@/lib/reading-date";
import { AuthorAvatar } from "@/components/book/author-avatar";
import { BookCover } from "@/components/book/book-cover";
import { BookRating } from "@/components/book/book-rating";
import { DeleteBookButton } from "@/components/book/delete-book-button";
import { ReadingNow } from "@/components/book/reading-now";
import { ToReadPanel } from "@/components/book/to-read-panel";

export async function BookDetail({ id }: { id: string }) {
  const book = await getCollectionBook(id);
  if (!book) return <MissingBook />;

  const days = readingDays(book.startedOn, book.finishedOn);

  const facts = [
    {
      label: book.genres.length > 1 ? "Géneros" : "Género",
      value: book.genres.map((g) => g.name).join(", "),
    },
    { label: "Publicación", value: book.firstPublishYear?.toString() },
    { label: "Páginas", value: book.pages?.toLocaleString("es") },
    // Lo que se está leyendo muestra su inicio en el panel "Leyendo ahora".
    {
      label: "Empezado",
      value: book.status === "read" && book.startedOn && formatPartialDate(book.startedOn),
    },
    {
      label: "Terminado",
      value:
        book.status === "read" &&
        (book.finishedOn ? formatPartialDate(book.finishedOn) : "No lo recuerdo"),
    },
    { label: "Lo leíste en", value: days !== null && formatDays(days) },
    {
      label: book.status === "want" ? "En tu lista desde" : "Añadido",
      value: new Date(book.addedAt).toLocaleDateString("es", {
        dateStyle: "medium",
      }),
    },
  ].filter((f) => f.value);

  return (
    <article className="grid gap-8 md:grid-cols-[260px_1fr] lg:grid-cols-[300px_1fr]">
      <aside className="flex flex-col gap-3">
        <div className="mx-auto w-48 md:w-full">
          <BookCover
            coverImage={book.coverImage}
            title={book.title}
          />
        </div>
        <Link
          href={`/book/${book.id}/edit`}
          className="rounded-md bg-stone-900 px-4 py-2.5 text-center text-sm font-medium text-white hover:bg-stone-700 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-stone-300"
        >
          Editar libro
        </Link>
        {book.status === "reading" && (
          <ReadingNow bookId={book.id} startedOn={book.startedOn} />
        )}
        {book.status === "want" && <ToReadPanel bookId={book.id} />}
        <DeleteBookButton
          id={book.id}
          title={book.title}
          backTo={book.status === "want" ? "/to-read" : "/library"}
        />
      </aside>

      <div className="flex flex-col gap-6">
        <header>
          <h1 className="text-3xl font-bold tracking-tight md:text-4xl">
            {book.title}
          </h1>
          {book.authors.length === 0 ? (
            <p className="mt-2 text-lg text-stone-700 dark:text-stone-300">
              Autor desconocido
            </p>
          ) : (
            <ul className="mt-3 flex flex-wrap gap-x-6 gap-y-3 text-lg text-stone-700 dark:text-stone-300">
              {book.authors.map((author) => {
                const country = book.authorCountries[author];
                return (
                  <li key={author} className="flex items-center gap-3">
                    {/* Las iniciales miden 0.7em: este tamaño las escala con el círculo. */}
                    <div className="text-2xl">
                      <AuthorAvatar
                        name={author}
                        src={book.authorPhotos[author]}
                        className="size-16"
                      />
                    </div>
                    <span className="flex flex-col leading-tight">
                      {author}
                      {country && (
                        <span className="text-sm text-stone-500">
                          <span aria-hidden>{countryFlag(country)} </span>
                          {countryName(country)}
                        </span>
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
          {/* Un libro que no se ha empezado no se califica. */}
          {book.status !== "want" && (
            <div className="mt-3">
              <BookRating bookId={book.id} rating={book.rating} />
            </div>
          )}
        </header>

        {facts.length > 0 && (
          <dl className="grid grid-cols-2 gap-4 rounded-lg border border-stone-200 bg-white p-4 sm:grid-cols-4 dark:border-stone-800 dark:bg-stone-900">
            {facts.map((f) => (
              <div key={f.label}>
                <dt className="text-xs text-stone-500">{f.label}</dt>
                <dd className="font-semibold">{f.value}</dd>
              </div>
            ))}
          </dl>
        )}

        <section>
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-stone-500">
            Descripción/Sinopsis
          </h2>
          {book.description ? (
            <div className="space-y-3 leading-relaxed text-stone-800 dark:text-stone-200">
              {book.description.split(/\n{2,}/).map((p, i) => (
                <p key={i} className="whitespace-pre-line">
                  {p}
                </p>
              ))}
            </div>
          ) : (
            <p className="text-stone-500">
              Sin descripción.{" "}
              <Link href={`/book/${book.id}/edit`} className="underline">
                Añadir una
              </Link>
            </p>
          )}
        </section>

        {book.notes && (
          <section>
            <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-stone-500">
              Notas
            </h2>
            <div className="whitespace-pre-line rounded-lg border border-amber-200 bg-amber-50 p-4 leading-relaxed text-stone-800 dark:border-amber-900 dark:bg-amber-950/40 dark:text-stone-200">
              {book.notes}
            </div>
          </section>
        )}
      </div>
    </article>
  );
}

export function MissingBook() {
  return (
    <div className="rounded-lg border border-dashed border-stone-300 px-6 py-16 text-center dark:border-stone-700">
      <p className="font-semibold">No encontramos este libro</p>
      <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
        Puede que lo hayas eliminado de tu biblioteca.
      </p>
      <Link href="/library" className="mt-4 inline-block text-sm underline">
        Ir a mi biblioteca
      </Link>
    </div>
  );
}
