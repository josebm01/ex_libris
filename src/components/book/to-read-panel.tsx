"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { finishReading, startReading } from "@/lib/collection-actions";
import { localToday } from "@/lib/reading-date";

type Action = "start" | "finish";

/**
 * Empezar o terminar hoy un libro de "Por leer", lo que lo pasa a la
 * biblioteca. `saving` dice qué acción se está guardando.
 */
function useToReadActions(bookId: string) {
  const [pending, startTransition] = useTransition();
  const [action, setAction] = useState<Action | null>(null);
  const [error, setError] = useState<string | null>(null);

  function run(which: Action) {
    setError(null);
    setAction(which);
    startTransition(async () => {
      try {
        await (which === "start" ? startReading : finishReading)(bookId, localToday());
      } catch {
        setError("No pudimos guardar el cambio. Inténtalo de nuevo.");
      }
    });
  }

  return { run, pending, saving: pending ? action : null, error };
}

/** Panel de la página de un libro de "Por leer". Para otra fecha, se edita el libro. */
export function ToReadPanel({ bookId }: { bookId: string }) {
  const { run, pending, saving, error } = useToReadActions(bookId);

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-sky-200 bg-sky-50 p-4 dark:border-sky-900 dark:bg-sky-950/40">
      <div>
        <p className="flex items-center gap-2 text-sm font-semibold text-sky-800 dark:text-sky-300">
          <span aria-hidden className="size-2 rounded-full bg-sky-500" />
          Por leer
        </p>
        <p className="mt-1 text-sm text-stone-700 dark:text-stone-300">
          Está en tu lista. Al empezarlo o terminarlo pasa a tu biblioteca.
        </p>
      </div>
      <button
        type="button"
        onClick={() => run("start")}
        disabled={pending}
        className="rounded-md bg-sky-700 px-4 py-2 text-sm font-medium text-white hover:bg-sky-800 disabled:cursor-wait disabled:opacity-60 dark:bg-sky-500 dark:text-sky-950 dark:hover:bg-sky-400"
      >
        {saving === "start" ? "Guardando…" : "Empezar a leerlo hoy"}
      </button>
      <button
        type="button"
        onClick={() => run("finish")}
        disabled={pending}
        className="rounded-md border border-sky-300 px-4 py-2 text-sm font-medium text-sky-800 hover:bg-sky-100 disabled:cursor-wait disabled:opacity-60 dark:border-sky-800 dark:text-sky-300 dark:hover:bg-sky-900/50"
      >
        {saving === "finish" ? "Guardando…" : "Lo terminé hoy"}
      </button>
      <p className="text-xs text-stone-500">
        ¿Lo leíste en otra fecha?{" "}
        <Link href={`/book/${bookId}/edit`} className="underline">
          Edita el libro
        </Link>{" "}
        y elige «Ya lo leí».
      </p>
      {error && (
        <p role="alert" className="text-xs text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}

/** Los mismos botones, compactos, para una fila de la lista "Por leer". */
export function ToReadQuickActions({ bookId, title }: { bookId: string; title: string }) {
  const { run, pending, saving, error } = useToReadActions(bookId);
  const button =
    "rounded-md px-3 py-1.5 text-xs font-medium disabled:cursor-wait disabled:opacity-60";

  return (
    <div className="flex flex-col items-stretch gap-1.5 sm:items-end">
      <div className="flex gap-1.5">
        <button
          type="button"
          onClick={() => run("start")}
          disabled={pending}
          aria-label={`Empezar a leer ${title} hoy`}
          className={`${button} bg-sky-700 text-white hover:bg-sky-800 dark:bg-sky-500 dark:text-sky-950 dark:hover:bg-sky-400`}
        >
          {saving === "start" ? "Guardando…" : "Empezar hoy"}
        </button>
        <button
          type="button"
          onClick={() => run("finish")}
          disabled={pending}
          aria-label={`Marcar ${title} como terminado hoy`}
          className={`${button} border border-stone-300 text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300 dark:hover:bg-stone-800`}
        >
          {saving === "finish" ? "Guardando…" : "Lo terminé"}
        </button>
      </div>
      {error && (
        <p role="alert" className="text-xs text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
