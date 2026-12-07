import type { Metadata } from "next";
import { Suspense } from "react";
import { GenreManager } from "@/components/settings/genre-manager";
import { getGenresWithCounts } from "@/lib/collection";

export const metadata: Metadata = { title: "Ajustes" };

export default function SettingsPage() {
  return (
    <div className="flex max-w-2xl flex-col gap-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Ajustes</h1>
        <p className="mt-1 text-stone-600 dark:text-stone-400">
          Configura las opciones que aparecen al añadir un libro.
        </p>
      </div>

      <section aria-labelledby="genres-title" className="flex flex-col gap-4">
        <div>
          <h2 id="genres-title" className="text-xl font-bold tracking-tight">
            Géneros
          </h2>
          <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
            Los géneros que puedes elegir en el formulario de un libro.
          </p>
        </div>
        <Suspense fallback={<GenresSkeleton />}>
          <Genres />
        </Suspense>
      </section>
    </div>
  );
}

async function Genres() {
  const genres = await getGenresWithCounts();
  return <GenreManager genres={genres} />;
}

function GenresSkeleton() {
  return (
    <div className="flex animate-pulse flex-col gap-3">
      <div className="h-10 rounded-md bg-stone-200 dark:bg-stone-800" />
      <div className="h-80 rounded-lg bg-stone-200 dark:bg-stone-800" />
    </div>
  );
}
