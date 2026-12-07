"use client";

import { useId, useState } from "react";
import { MAX_RATING, ratingLabel } from "@/lib/rating";

type Props = {
  /** 1–5, o null si no está calificado. */
  value: number | null;
  onChange: (stars: number | null) => void;
  size?: "md" | "lg";
  disabled?: boolean;
  /** Nombre del campo del formulario: envía las estrellas, o "" si no está calificado. */
  name?: string;
};

/**
 * Cinco estrellas para calificar un libro. Elegir de nuevo la calificación
 * actual la quita. Por debajo son botones de radio, así que las flechas del
 * teclado se mueven entre las estrellas.
 */
export function StarRating({ value, onChange, size = "md", disabled, name }: Props) {
  const group = useId();
  const [hover, setHover] = useState<number | null>(null);
  const shown = hover ?? value ?? 0;
  const starSize = size === "lg" ? "size-8" : "size-6";

  return (
    <div className="flex items-center gap-3">
      <div
        role="radiogroup"
        aria-label="Calificación"
        onMouseLeave={() => setHover(null)}
        className={`flex ${disabled ? "opacity-60" : ""}`}
      >
        {Array.from({ length: MAX_RATING }, (_, i) => i + 1).map((stars) => (
          <label
            key={stars}
            onMouseEnter={() => !disabled && setHover(stars)}
            title={ratingLabel(stars)}
            className={`rounded p-0.5 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-stone-900 dark:has-[:focus-visible]:outline-stone-100 ${
              disabled ? "cursor-wait" : "cursor-pointer"
            }`}
          >
            <input
              type="radio"
              name={group}
              value={stars}
              checked={value === stars}
              disabled={disabled}
              onChange={() => onChange(stars)}
              // Un clic en la estrella marcada no dispara change: la borra.
              onClick={() => value === stars && onChange(null)}
              aria-label={ratingLabel(stars)}
              className="sr-only"
            />
            <StarIcon
              filled={stars <= shown}
              className={`${starSize} transition-colors`}
            />
          </label>
        ))}
      </div>
      {value !== null && !disabled && (
        <button
          type="button"
          onClick={() => onChange(null)}
          className="text-xs text-stone-500 underline hover:text-stone-900 dark:hover:text-stone-100"
        >
          Quitar
        </button>
      )}
      {name && <input type="hidden" name={name} value={value ?? ""} />}
    </div>
  );
}

function StarIcon({ filled, className }: { filled: boolean; className: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden
      className={`${className} ${
        filled
          ? "fill-amber-400 stroke-amber-500"
          : "fill-transparent stroke-stone-300 dark:stroke-stone-600"
      }`}
      strokeWidth={1.5}
      strokeLinejoin="round"
    >
      <path d="M12 2.75l2.85 5.78 6.38.93-4.62 4.5 1.09 6.35L12 17.31l-5.7 3 1.09-6.35-4.62-4.5 6.38-.93L12 2.75z" />
    </svg>
  );
}
