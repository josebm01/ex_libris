"use client";

import {
  MONTH_NAMES,
  daysInMonth,
  localToday,
  readYearChoices,
  type PartialDate,
} from "@/lib/reading-date";

const selectClass =
  "w-full min-w-0 rounded-md border border-stone-300 bg-white px-2 py-2 text-sm outline-none focus:border-stone-900 disabled:opacity-50 dark:border-stone-700 dark:bg-stone-900 dark:focus:border-stone-100";

type Props = {
  id: string;
  legend: React.ReactNode;
  value: PartialDate | null;
  onChange: (date: PartialDate | null) => void;
  currentYear: number;
};

/**
 * Una fecha de lectura de la que quizá solo se sabe el año, o el año y el mes:
 * el mes y el día son opcionales. "Hoy" la completa con la fecha local.
 */
export function ReadingDateInput({ id, legend, value, onChange, currentYear }: Props) {
  const years = readYearChoices(currentYear);
  // "Hoy" puede caer en un año que el servidor aún no cuenta (Año Nuevo en otra zona horaria).
  if (value && !years.includes(value.year)) years.unshift(value.year);

  function change(next: PartialDate | null) {
    // Al cambiar de mes o de año, el 31 pasa a ser el último día que exista.
    if (next?.month && next.day) {
      next = { ...next, day: Math.min(next.day, daysInMonth(next.year, next.month)) };
    }
    onChange(next);
  }

  return (
    <fieldset>
      <legend className="mb-1 block text-sm font-medium">{legend}</legend>
      <div className="grid grid-cols-[minmax(0,1.1fr)_minmax(0,1.4fr)_minmax(0,0.8fr)_auto] gap-2">
        <select
          id={id}
          aria-label="Año"
          value={value?.year ?? ""}
          onChange={(e) =>
            change(
              e.target.value
                ? { year: Number(e.target.value), month: value?.month ?? null, day: value?.day ?? null }
                : null,
            )
          }
          className={selectClass}
        >
          {years.map((year) => (
            <option key={year} value={year}>
              {year}
              {year === currentYear ? " (este año)" : ""}
            </option>
          ))}
          <option value="">No lo recuerdo</option>
        </select>
        <select
          aria-label="Mes"
          value={value?.month ?? ""}
          disabled={!value}
          onChange={(e) => {
            if (!value) return;
            const month = e.target.value ? Number(e.target.value) : null;
            change({ ...value, month, day: month === null ? null : value.day });
          }}
          className={`${selectClass} capitalize`}
        >
          <option value="">Mes (opcional)</option>
          {MONTH_NAMES.map((name, i) => (
            <option key={name} value={i + 1}>
              {name}
            </option>
          ))}
        </select>
        <select
          aria-label="Día"
          value={value?.day ?? ""}
          disabled={!value?.month}
          onChange={(e) => {
            if (!value?.month) return;
            change({ ...value, day: e.target.value ? Number(e.target.value) : null });
          }}
          className={selectClass}
        >
          <option value="">Día</option>
          {value?.month &&
            Array.from({ length: daysInMonth(value.year, value.month) }, (_, i) => (
              <option key={i + 1} value={i + 1}>
                {i + 1}
              </option>
            ))}
        </select>
        <button
          type="button"
          onClick={() => change(localToday())}
          className="rounded-md border border-stone-300 px-3 text-sm font-medium hover:bg-stone-100 dark:border-stone-700 dark:hover:bg-stone-900"
        >
          Hoy
        </button>
      </div>
    </fieldset>
  );
}
