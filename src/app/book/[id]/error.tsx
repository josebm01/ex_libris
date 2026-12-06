"use client";

export default function BookError({ reset }: { reset: () => void }) {
  return (
    <div className="rounded-lg border border-dashed border-stone-300 px-6 py-16 text-center dark:border-stone-700">
      <p className="font-semibold">No pudimos cargar el libro</p>
      <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
        Algo falló al leer la base de datos. Inténtalo de nuevo.
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-4 rounded-md bg-stone-900 px-4 py-2 text-sm font-medium text-white dark:bg-stone-100 dark:text-stone-900"
      >
        Reintentar
      </button>
    </div>
  );
}
