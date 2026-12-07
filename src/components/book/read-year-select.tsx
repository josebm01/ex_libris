"use client";

import { useOptimistic, useTransition } from "react";
import { setReadYear } from "@/lib/collection-actions";
import { readYearChoices } from "@/lib/read-year";

type Props = {
  bookId: string;
  readYear: number | null;
  currentYear: number;
  variant?: "compact" | "full";
  disabled?: boolean;
};

/** Cambia el año en que se leyó un libro guardado. Guarda al cambiar. */
export function ReadYearSelect({
  bookId,
  readYear,
  currentYear,
  variant = "compact",
  disabled,
}: Props) {
  const [value, setValue] = useOptimistic(readYear);
  const [pending, startTransition] = useTransition();

  function handleChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const year = e.target.value === "" ? null : Number(e.target.value);
    startTransition(async () => {
      setValue(year);
      await setReadYear(bookId, year);
    });
  }

  const size =
    variant === "full" ? "px-3 py-2 text-sm" : "px-2 py-1 text-xs";

  return (
    <select
      value={value ?? ""}
      onChange={handleChange}
      disabled={disabled || pending}
      aria-label="Año en que lo leíste"
      aria-busy={pending}
      className={`${size} w-full rounded-md border border-stone-300 bg-white text-center text-stone-700 disabled:cursor-wait disabled:opacity-60 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-300`}
    >
      {readYearChoices(currentYear).map((year) => (
        <option key={year} value={year}>
          Leído en {year}
          {year === currentYear ? " (este año)" : ""}
        </option>
      ))}
      <option value="">No recuerdo cuándo</option>
    </select>
  );
}
