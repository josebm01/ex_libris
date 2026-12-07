"use client";

import { useRef, useState, type ReactNode } from "react";
import { countryFlag, countryName } from "@/lib/countries";

type Hover = { code: string; x: number; y: number; width: number };

/**
 * Muestra el país y su cantidad de libros sobre la forma del mapa en la que
 * esté el puntero. Las formas llegan del servidor, cada una con un data-code,
 * así que un solo listener aquí sirve para todas.
 */
export function MapTooltip({
  counts,
  children,
}: {
  counts: Record<string, number>;
  children: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<Hover | null>(null);

  function onPointerMove(e: React.PointerEvent) {
    const target = (e.target as Element).closest("[data-code]");
    const rect = box.current?.getBoundingClientRect();
    if (!target || !rect) return setHover(null);
    setHover({
      code: target.getAttribute("data-code")!,
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      width: rect.width,
    });
  }

  const count = hover ? (counts[hover.code] ?? 0) : 0;
  // Mantiene el tooltip dentro de la tarjeta cerca de los bordes izquierdo y derecho.
  const align = !hover
    ? ""
    : hover.x < 90
      ? "translate-x-0"
      : hover.x > hover.width - 90
        ? "-translate-x-full"
        : "-translate-x-1/2";

  return (
    <div
      ref={box}
      className="relative"
      onPointerMove={onPointerMove}
      onPointerLeave={() => setHover(null)}
    >
      {children}
      {hover && (
        <div
          role="tooltip"
          className={`pointer-events-none absolute z-10 w-max max-w-56 -translate-y-full rounded-md bg-stone-900 px-2.5 py-1.5 text-xs text-white shadow-lg dark:bg-stone-100 dark:text-stone-900 ${align}`}
          style={{ left: hover.x, top: hover.y - 12 }}
        >
          <p className="font-semibold">
            <span aria-hidden>{countryFlag(hover.code)} </span>
            {countryName(hover.code)}
          </p>
          <p className="opacity-75">
            {count === 0 ? "Sin libros" : `${count} ${count === 1 ? "libro" : "libros"}`}
          </p>
        </div>
      )}
    </div>
  );
}
