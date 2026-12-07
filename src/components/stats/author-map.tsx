import { countryName } from "@/lib/countries";
import {
  COUNTRY_POINTS,
  COUNTRY_SHAPES,
  WORLD_MAP_HEIGHT,
  WORLD_MAP_WIDTH,
} from "@/lib/world-map";
import { MapTooltip } from "./map-tooltip";

/**
 * Mapa mundial con los países de los autores leídos, sombreados según cuántos
 * libros vienen de cada uno. Se renderiza en el servidor: solo el tooltip corre
 * en el navegador. La lista "Por país del autor" de al lado es su equivalente en texto.
 */
export function AuthorMap({
  countries,
  className = "",
}: {
  countries: { code: string | null; count: number }[];
  className?: string;
}) {
  const counts: Record<string, number> = {};
  for (const c of countries) if (c.code) counts[c.code] = c.count;
  const read = Object.keys(counts);
  const bins = makeBins(Math.max(0, ...Object.values(counts)));
  const binOf = (count: number) => bins.findIndex((b) => count <= b.to);

  const summary =
    read.length === 0
      ? "Aún no hay países de autores."
      : `${read.length} ${read.length === 1 ? "país" : "países"}`;

  return (
    <figure
      className={`rounded-lg border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900 ${className}`}
    >
      <figcaption className="flex items-baseline justify-between gap-3">
        <h3 className="font-semibold">Mapa de autores</h3>
        <span className="text-sm text-stone-600 dark:text-stone-400">{summary}</span>
      </figcaption>

      <MapTooltip counts={counts}>
        <svg
          viewBox={`0 0 ${WORLD_MAP_WIDTH} ${WORLD_MAP_HEIGHT}`}
          role="img"
          aria-label={`Mapa mundial con los países de los autores: ${
            read.length === 0
              ? "ninguno"
              : [...read]
                  .sort((a, b) => counts[b] - counts[a])
                  .map((code) => `${countryName(code)}, ${counts[code]}`)
                  .join("; ")
          }.`}
          className="author-map mt-4 h-auto w-full text-stone-900 [--map-gap:var(--color-white)] dark:text-white dark:[--map-gap:var(--color-stone-900)]"
        >
          {Object.entries(COUNTRY_SHAPES).map(([code, d]) => (
            <path
              key={code}
              d={d}
              data-code={code}
              className={code in counts ? bins[binOf(counts[code])].fill : NO_BOOKS}
            />
          ))}
          {/* Países demasiado pequeños para dibujar: un punto, solo si algún autor es de ahí. */}
          {Object.entries(COUNTRY_POINTS)
            .filter(([code]) => code in counts)
            .map(([code, [x, y]]) => (
              <circle
                key={code}
                cx={x}
                cy={y}
                r={4}
                data-code={code}
                className={bins[binOf(counts[code])].fill}
              />
            ))}
        </svg>
      </MapTooltip>

      <div
        aria-hidden
        className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-stone-600 dark:text-stone-400"
      >
        <span>Libros:</span>
        {bins.map((b) => (
          <span key={b.label} className="flex items-center gap-1.5">
            <svg viewBox="0 0 12 12" className="h-3 w-3">
              <rect width="12" height="12" rx="2" className={b.fill} />
            </svg>
            {b.label}
          </span>
        ))}
        <span className="flex items-center gap-1.5">
          <svg viewBox="0 0 12 12" className="h-3 w-3">
            <rect width="12" height="12" rx="2" className={NO_BOOKS} />
          </svg>
          Ninguno
        </span>
      </div>
    </figure>
  );
}

const NO_BOOKS = "fill-stone-200 dark:fill-stone-800";

/**
 * Un solo tono, de claro a oscuro (de oscuro a brillante en el tema oscuro):
 * más libros, color más intenso.
 */
const RAMP = [
  "fill-emerald-200 dark:fill-emerald-800",
  "fill-emerald-300 dark:fill-emerald-700",
  "fill-emerald-500 dark:fill-emerald-500",
  "fill-emerald-600 dark:fill-emerald-400",
  "fill-emerald-800 dark:fill-emerald-200",
];

/**
 * Hasta cinco rangos de conteo en escala logarítmica, porque un par de países
 * suele concentrar la mayoría de los libros: con un máximo de 11, 1 · 2 · 3–5 · 6–10 · 11.
 */
function makeBins(max: number) {
  if (max === 0) return [];
  const starts =
    max <= RAMP.length
      ? Array.from({ length: max }, (_, i) => i + 1)
      : [...new Set([0, 1, 2, 3, 4].map((i) => Math.max(1, Math.round(max ** (i / 4)))))];
  return starts.map((from, i) => {
    const to = i + 1 < starts.length ? starts[i + 1] - 1 : max;
    // Menos rangos que colores: se reparten en la escala, conservando sus extremos.
    const step =
      starts.length === 1
        ? RAMP.length - 2
        : Math.round((i * (RAMP.length - 1)) / (starts.length - 1));
    return { to, label: from === to ? `${from}` : `${from}–${to}`, fill: RAMP[step] };
  });
}
