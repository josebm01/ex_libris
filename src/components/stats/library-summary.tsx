import Link from "next/link";
import { countryFlag, countryName } from "@/lib/countries";
import { ratingStars } from "@/lib/rating";
import { AuthorAvatar } from "@/components/book/author-avatar";
import { AuthorMap } from "@/components/stats/author-map";
import { statCard as card } from "@/components/stats/card";
import type { LibraryStats, MonthCount, NamedCount } from "@/lib/stats";

const fmt = (n: number) => n.toLocaleString("es");
const plural = (n: number, one: string, many: string) =>
  `${fmt(n)} ${n === 1 ? one : many}`;

export function LibrarySummary({ stats }: { stats: LibraryStats }) {
  return (
    <section aria-labelledby="summary-title" className="flex flex-col gap-4">
      <h2 id="summary-title" className="sr-only">
        Resumen
      </h2>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label="Libros leídos"
          tone="ink"
          icon={ICONS.book}
          value={fmt(stats.total)}
          detail={
            stats.total === stats.thisYear
              ? "Todos este año"
              : `${fmt(stats.total - stats.thisYear)} de otros años`
          }
        />
        <StatTile
          label={`Leídos en ${stats.year}`}
          tone="teal"
          icon={ICONS.calendar}
          value={fmt(stats.thisYear)}
          href={`/library?year=${stats.year}`}
          detail={
            stats.thisMonth > 0
              ? `+${fmt(stats.thisMonth)} este mes · ${(stats.thisYear / stats.monthsThisYear).toLocaleString("es", { maximumFractionDigits: 1 })} al mes`
              : `${(stats.thisYear / stats.monthsThisYear).toLocaleString("es", { maximumFractionDigits: 1 })} al mes de media`
          }
        />
        <StatTile
          label="Autores distintos"
          tone="rose"
          icon={ICONS.authors}
          value={fmt(stats.authorCount)}
          detail={
            (stats.topAuthors[0]?.count ?? 0) > 1
              ? `Favorito: ${stats.topAuthors[0].name}`
              : "Sin autor repetido aún"
          }
        />
        {stats.booksWithPages > 0 ? (
          <StatTile
            label="Páginas leídas"
            tone="clay"
            icon={ICONS.pages}
            value={fmt(stats.pages)}
            detail={
              stats.booksWithPages < stats.total
                ? `En ${plural(stats.booksWithPages, "libro", "libros")} con páginas`
                : `${fmt(Math.round(stats.pages / stats.total))} por libro de media`
            }
          />
        ) : (
          <StatTile
            label="Época"
            tone="clay"
            icon={ICONS.hourglass}
            value={
              stats.oldestYear === null
                ? "—"
                : stats.oldestYear === stats.newestYear
                  ? String(stats.oldestYear)
                  : `${stats.oldestYear}–${stats.newestYear}`
            }
            detail="Años de publicación"
          />
        )}
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <MonthlyChart months={stats.monthly} className="lg:col-span-2" />
        <MeterList
          title="Por género"
          items={foldGenres(stats.genres)}
          empty="Sin géneros."
        />
        <MeterList
          title="Autores más leídos"
          items={stats.topAuthors}
          empty="Aún no hay autores."
          avatars
        />
        <MeterList
          title="Por año de lectura"
          items={foldReadYears(stats.readYears)}
          empty="Sin años de lectura."
        />
        <MeterList
          title="Por década de publicación"
          items={foldDecades(stats.decades)}
          empty="Sin años de publicación."
        />
        <MeterList
          title={
            stats.averageRating === null
              ? "Por calificación"
              : `Por calificación · media ${stats.averageRating.toLocaleString("es", { maximumFractionDigits: 1 })} ★`
          }
          items={stats.ratings.map((r) => ({
            name: r.stars === null ? "Sin calificar" : ratingStars(r.stars),
            count: r.count,
          }))}
          empty="Sin calificaciones."
        />
        <MeterList
          title="Por país del autor"
          items={foldCountries(stats.countries)}
          empty="Sin países."
        />
        <AuthorMap countries={stats.countries} className="lg:col-span-2" />
      </div>
    </section>
  );
}

/**
 * Cada tarjeta tiene su propio tono. "ink" es la destacada: oscura en el tema
 * claro y clara en el oscuro. Las demás son un tinte suave del color en el tema
 * claro y una veladura translúcida del mismo color en el oscuro.
 */
const TONES = {
  ink: {
    tile: "bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900",
    label: "text-stone-300 dark:text-stone-600",
    icon: "bg-white/10 text-white dark:bg-stone-900/10 dark:text-stone-900",
    accent: "text-amber-300 dark:text-amber-700",
    hover: "hover:bg-stone-800 dark:hover:bg-white",
  },
  teal: {
    tile: "bg-teal-100 ring-1 ring-inset ring-teal-900/5 dark:bg-teal-400/10 dark:ring-teal-300/15",
    label: "text-teal-900/70 dark:text-teal-100/60",
    icon: "bg-white text-teal-700 dark:bg-teal-300/15 dark:text-teal-200",
    accent: "text-teal-700 dark:text-teal-300",
    hover: "hover:bg-teal-200/70 dark:hover:bg-teal-400/15",
  },
  rose: {
    tile: "bg-rose-100 ring-1 ring-inset ring-rose-900/5 dark:bg-rose-400/10 dark:ring-rose-300/15",
    label: "text-rose-900/70 dark:text-rose-100/60",
    icon: "bg-white text-rose-700 dark:bg-rose-300/15 dark:text-rose-200",
    accent: "text-rose-700 dark:text-rose-300",
    hover: "hover:bg-rose-200/70 dark:hover:bg-rose-400/15",
  },
  clay: {
    tile: "bg-orange-100 ring-1 ring-inset ring-orange-900/5 dark:bg-orange-400/10 dark:ring-orange-300/15",
    label: "text-orange-900/70 dark:text-orange-100/60",
    icon: "bg-white text-orange-700 dark:bg-orange-300/15 dark:text-orange-200",
    accent: "text-orange-700 dark:text-orange-300",
    hover: "hover:bg-orange-200/70 dark:hover:bg-orange-400/15",
  },
} as const;

type Tone = keyof typeof TONES;

function StatTile({
  label,
  value,
  detail,
  tone,
  icon,
  href,
}: {
  label: string;
  value: string;
  detail: string;
  tone: Tone;
  icon: React.ReactNode;
  /** Si lo tiene, la tarjeta entera lleva a esos libros. */
  href?: string;
}) {
  const t = TONES[tone];
  const content = (
    <>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-2xl font-semibold tracking-tight tabular-nums sm:text-3xl">
            {value}
          </p>
          <p className={`mt-1 text-sm ${t.label}`}>{label}</p>
        </div>
        {href && (
          <span
            aria-hidden
            className={`grid size-8 shrink-0 place-items-center rounded-full transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 ${t.icon}`}
          >
            <Icon className="size-4">{ICONS.arrow}</Icon>
          </span>
        )}
      </div>
      <div className="flex items-end justify-between gap-3">
        <span
          aria-hidden
          className={`grid size-11 shrink-0 place-items-center rounded-2xl shadow-sm shadow-stone-900/5 ${t.icon}`}
        >
          <Icon className="size-5">{icon}</Icon>
        </span>
        <p className={`line-clamp-2 text-right text-xs font-medium ${t.accent}`} title={detail}>
          {detail}
        </p>
      </div>
    </>
  );
  const base = `flex h-full flex-col justify-between gap-6 rounded-3xl p-5 ${t.tile}`;
  return href ? (
    <Link
      href={href}
      className={`${base} ${t.hover} group outline-none transition-colors focus-visible:ring-2 focus-visible:ring-amber-400 focus-visible:ring-offset-2 focus-visible:ring-offset-stone-50 dark:focus-visible:ring-offset-stone-950`}
    >
      {content}
    </Link>
  ) : (
    <div className={base}>{content}</div>
  );
}

function Icon({ className, children }: { className: string; children: React.ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}

const ICONS = {
  arrow: <path d="M7 17 17 7M7 7h10v10" />,
  book: <path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20" />,
  calendar: (
    <>
      <rect x="3" y="4" width="18" height="18" rx="2" />
      <path d="M16 2v4M8 2v4M3 10h18" />
    </>
  ),
  authors: (
    <>
      <circle cx="9" cy="7" r="4" />
      <path d="M3 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2M16 3.13a4 4 0 0 1 0 7.75M21 21v-2a4 4 0 0 0-3-3.85" />
    </>
  ),
  pages: (
    <>
      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
      <path d="M14 2v6h6M16 13H8M16 17H8M10 9H8" />
    </>
  ),
  hourglass: (
    <path d="M5 22h14M5 2h14M17 22v-4.17a2 2 0 0 0-.59-1.42L12 12l-4.41 4.41A2 2 0 0 0 7 17.83V22M7 2v4.17a2 2 0 0 0 .59 1.42L12 12l4.41-4.41A2 2 0 0 0 17 6.17V2" />
  ),
};

function MonthlyChart({
  months,
  className = "",
}: {
  months: MonthCount[];
  className?: string;
}) {
  const max = Math.max(1, ...months.map((m) => m.count));
  const total = months.reduce((sum, m) => sum + m.count, 0);
  // Solo se etiqueta el mes con más libros; el tooltip y la tabla muestran el resto.
  const peak = months.reduce((best, m) => (m.count > best.count ? m : best));

  return (
    <figure className={`${card} ${className}`}>
      <figcaption className="flex items-baseline justify-between gap-2">
        <span className="font-semibold">Libros leídos por mes</span>
        <span className="text-xs text-stone-500">
          {plural(total, "libro", "libros")} en los últimos 12 meses
        </span>
      </figcaption>

      <div aria-hidden className="mt-6 flex h-32 items-end border-b border-stone-200 dark:border-stone-800">
        {months.map((m) => (
          <div
            key={m.key}
            className="group relative flex h-full flex-1 flex-col items-center justify-end"
          >
            {m === peak && m.count > 0 && (
              <span className="mb-1.5 rounded-full bg-stone-100 px-2 py-0.5 text-xs font-semibold text-stone-700 tabular-nums group-hover:invisible dark:bg-stone-800 dark:text-stone-300">
                {m.count}
              </span>
            )}
            {m.count > 0 && (
              <div
                className="w-full max-w-7 rounded-lg bg-emerald-600 transition-opacity group-hover:opacity-80 dark:bg-emerald-500"
                style={{ height: `${(m.count / max) * 80}%` }}
              />
            )}
            <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 hidden -translate-x-1/2 whitespace-nowrap rounded-full bg-stone-900 px-3 py-1.5 text-xs text-white shadow-lg group-hover:block dark:bg-stone-100 dark:text-stone-900">
              <span className="capitalize">{m.fullLabel}</span>:{" "}
              <span className="font-semibold">{plural(m.count, "libro", "libros")}</span>
              <span className="absolute top-full left-1/2 -translate-x-1/2 border-x-[5px] border-t-[5px] border-x-transparent border-t-stone-900 dark:border-t-stone-100" />
            </div>
          </div>
        ))}
      </div>
      <div aria-hidden className="mt-2 flex text-[11px] text-stone-500">
        {months.map((m) => (
          <span key={m.key} className="flex-1 text-center capitalize">
            {m.label}
          </span>
        ))}
      </div>

      <table className="sr-only">
        <caption>Libros leídos por mes, últimos 12 meses</caption>
        <thead>
          <tr>
            <th scope="col">Mes</th>
            <th scope="col">Libros</th>
          </tr>
        </thead>
        <tbody>
          {months.map((m) => (
            <tr key={m.key}>
              <td>{m.fullLabel}</td>
              <td>{m.count}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}

function MeterList({
  title,
  items,
  empty,
  avatars = false,
  className = "",
}: {
  title: string;
  items: (NamedCount & { photo?: string | null })[];
  empty: string;
  /** Pone delante de cada nombre la foto del autor, o sus iniciales. */
  avatars?: boolean;
  className?: string;
}) {
  const max = Math.max(1, ...items.map((i) => i.count));
  return (
    <div className={`${card} ${className}`}>
      <h3 className="font-semibold">{title}</h3>
      {items.length === 0 ? (
        <p className="mt-4 text-sm text-stone-500">{empty}</p>
      ) : (
        <ul className={`mt-4 flex flex-col ${avatars ? "gap-2.5" : "gap-3"}`}>
          {items.map((item) => (
            <li
              key={item.name}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 text-sm sm:grid-cols-[minmax(0,12rem)_1fr_auto]"
            >
              <span className="flex min-w-0 items-center gap-3">
                {avatars && (
                  // Las iniciales miden 0.7em: con text-base quedan a 11px en el círculo.
                  <span className="text-base">
                    <AuthorAvatar name={item.name} src={item.photo} className="size-8" />
                  </span>
                )}
                <span className="truncate" title={item.name}>
                  {item.name}
                </span>
              </span>
              {/* En celulares la barra va en su propia fila, alineada con el nombre. */}
              <span
                className={`order-last col-span-2 h-2.5 rounded-full bg-stone-100 sm:order-0 sm:col-span-1 dark:bg-stone-800 ${avatars ? "ml-11 sm:ml-0" : ""}`}
              >
                <span
                  className="block h-full rounded-full bg-emerald-600 dark:bg-emerald-500"
                  style={{ width: `${(item.count / max) * 100}%` }}
                />
              </span>
              <span className="text-right text-stone-600 tabular-nums dark:text-stone-400">
                {item.count}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Los géneros más leídos, el resto agrupado en "Otros", sin género al final. */
function foldGenres(
  genres: { name: string | null; count: number }[],
  keep = 5,
): NamedCount[] {
  const named = genres.filter((g) => g.name !== null) as NamedCount[];
  const none = genres.find((g) => g.name === null);
  const rows = named.slice(0, keep);
  const rest = named.slice(keep);
  if (rest.length > 0) {
    rows.push({ name: "Otros", count: rest.reduce((sum, g) => sum + g.count, 0) });
  }
  if (none) rows.push({ name: "Sin género", count: none.count });
  return rows;
}

/** Los años más recientes, los anteriores agrupados en una fila, desconocido al final. */
function foldReadYears(
  years: { year: number | null; count: number }[],
  keep = 4,
): NamedCount[] {
  const known = years.filter((y) => y.year !== null);
  const unknown = years.find((y) => y.year === null);
  const rows: NamedCount[] = known
    .slice(0, keep)
    .map((y) => ({ name: String(y.year), count: y.count }));
  const older = known.slice(keep);
  if (older.length > 0) {
    rows.push({
      name: `Antes de ${known[keep - 1].year}`,
      count: older.reduce((sum, y) => sum + y.count, 0),
    });
  }
  if (unknown) rows.push({ name: "No recuerdo", count: unknown.count });
  return rows;
}

/** Los países más leídos, el resto agrupado en "Otros", desconocido al final. */
function foldCountries(
  countries: { code: string | null; count: number }[],
  keep = 5,
): NamedCount[] {
  const known = countries.filter((c) => c.code !== null);
  const none = countries.find((c) => c.code === null);
  const rows: NamedCount[] = known
    .slice(0, keep)
    .map((c) => ({
      name: `${countryFlag(c.code!)} ${countryName(c.code!)}`,
      count: c.count,
    }));
  const rest = known.slice(keep);
  if (rest.length > 0) {
    rows.push({ name: "Otros", count: rest.reduce((sum, c) => sum + c.count, 0) });
  }
  if (none) rows.push({ name: "Sin país", count: none.count });
  return rows;
}

/** Mantiene la lista corta: las décadas más antiguas se agrupan en una fila. */
function foldDecades(decades: NamedCount[], keep = 5): NamedCount[] {
  if (decades.length <= keep + 1) return decades;
  const older = decades.slice(0, decades.length - keep);
  return [
    {
      name: `Antes de ${decades[decades.length - keep].name}`,
      count: older.reduce((sum, d) => sum + d.count, 0),
    },
    ...decades.slice(-keep),
  ];
}
