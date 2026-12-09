import Link from "next/link";
import { Suspense } from "react";
import { Bookshelf } from "@/components/library/bookshelf";
import { EmptyLibrary } from "@/components/library/empty-library";
import { LibrarySummary } from "@/components/stats/library-summary";
import { getCurrentUser } from "@/lib/auth";
import { getCollection } from "@/lib/collection";
import { getLibraryStats } from "@/lib/stats";

const RECENT = 6;

export default function HomePage() {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">
            {/* El nombre llega con la sesión; mientras tanto, el saludo sin él. */}
            <Suspense fallback="¡Hola!">
              <Greeting />
            </Suspense>
          </h1>
          <p className="mt-1 text-stone-600 dark:text-stone-400">
            Qué bueno verte por aquí. Esto es lo que estás leyendo y un resumen de lo que has leído.
          </p>
        </div>
        <Link
          href="/book/new"
          className="shrink-0 self-start rounded-md bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-700 sm:self-auto dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-stone-300"
        >
          + Añadir libro
        </Link>
      </div>
      <Suspense fallback={<StatsSkeleton />}>
        <Stats />
      </Suspense>
    </div>
  );
}

/** "¡Hola, Jose!" con el primer nombre de la cuenta de Google. */
async function Greeting() {
  const user = await getCurrentUser();
  const firstName = user?.name.trim().split(/\s+/)[0];
  return firstName ? `¡Hola, ${firstName}!` : "¡Hola!";
}

async function Stats() {
  const books = await getCollection();

  if (books.length === 0) return <EmptyLibrary />;

  // getCollection() ya optó por el renderizado dinámico, así que `now` es por solicitud.
  const stats = getLibraryStats(books, new Date());
  const reading = books.filter((b) => b.status === "reading");
  return (
    <div className="flex flex-col gap-10">
      {reading.length > 0 && (
        <section aria-labelledby="reading-title" className="flex flex-col gap-4">
          <h2 id="reading-title" className="text-xl font-bold tracking-tight">
            Leyendo ahora
          </h2>
          <Bookshelf books={reading} />
        </section>
      )}
      <LibrarySummary stats={stats} />
      <section aria-labelledby="recent-title" className="flex flex-col gap-4">
        <div className="flex items-baseline justify-between gap-4">
          <h2 id="recent-title" className="text-xl font-bold tracking-tight">
            Últimos añadidos
          </h2>
          <Link
            href="/library"
            className="text-sm font-medium text-stone-600 hover:text-stone-900 hover:underline dark:text-stone-400 dark:hover:text-stone-100"
          >
            Ver biblioteca →
          </Link>
        </div>
        {/* getCollection() devuelve primero los más recientes. */}
        <Bookshelf books={books.slice(0, RECENT)} />
      </section>
    </div>
  );
}

function StatsSkeleton() {
  return (
    <div className="flex animate-pulse flex-col gap-3">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {
          Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="h-40 rounded-3xl bg-stone-200 dark:bg-stone-800" />
          ))
        }
      </div>
      <div className="h-60 rounded-3xl bg-stone-200 dark:bg-stone-800" />
      <div className="grid gap-3 lg:grid-cols-2">
        <div className="h-48 rounded-3xl bg-stone-200 dark:bg-stone-800" />
        <div className="h-48 rounded-3xl bg-stone-200 dark:bg-stone-800" />
      </div>
    </div>
  );
}
