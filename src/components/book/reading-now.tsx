"use client";

import { useState, useSyncExternalStore, useTransition } from "react";
import { finishReading } from "@/lib/collection-actions";
import {
  daysBetween,
  formatPartialDateAfterVerb,
  localToday,
  type PartialDate,
} from "@/lib/reading-date";

const noSubscribe = () => () => {};
// Una cadena y no un objeto, para que React vea el mismo valor en cada lectura.
const todaySnapshot = () => JSON.stringify(localToday());

/**
 * Hoy según el navegador, o null mientras se renderiza en el servidor (cuya
 * zona horaria puede ser otra): el valor aparece al hidratar.
 */
function useLocalToday(): PartialDate | null {
  const today = useSyncExternalStore(noSubscribe, todaySnapshot, () => null);
  return today ? (JSON.parse(today) as PartialDate) : null;
}

/** Panel de un libro que se está leyendo: desde cuándo y el botón para terminarlo. */
export function ReadingNow({
  bookId,
  startedOn,
}: {
  bookId: string;
  startedOn: PartialDate | null;
}) {
  const today = useLocalToday();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const day = today && startedOn?.day != null ? daysBetween(startedOn, today) + 1 : null;

  function finish() {
    setError(null);
    startTransition(async () => {
      try {
        await finishReading(bookId, localToday());
      } catch {
        setError("No pudimos marcarlo como terminado. Inténtalo de nuevo.");
      }
    });
  }

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-900 dark:bg-emerald-950/40">
      <div>
        <p className="flex items-center gap-2 text-sm font-semibold text-emerald-800 dark:text-emerald-300">
          <span aria-hidden className="size-2 rounded-full bg-emerald-500" />
          Leyendo ahora
        </p>
        <p className="mt-1 text-sm text-stone-700 dark:text-stone-300">
          {startedOn
            ? `Lo empezaste ${formatPartialDateAfterVerb(startedOn)}`
            : "Sin fecha de inicio"}
          {day !== null && day > 0 && (
            <span className="text-stone-500"> · día {day.toLocaleString("es")}</span>
          )}
        </p>
      </div>
      <button
        type="button"
        onClick={finish}
        disabled={pending}
        className="rounded-md bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800 disabled:cursor-wait disabled:opacity-60 dark:bg-emerald-500 dark:text-emerald-950 dark:hover:bg-emerald-400"
      >
        {pending ? "Guardando…" : "Lo terminé hoy"}
      </button>
      {error && (
        <p role="alert" className="text-xs text-red-600 dark:text-red-400">
          {error}
        </p>
      )}
    </div>
  );
}
