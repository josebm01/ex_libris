import Link from "next/link";
import { countryFlag, countryName } from "@/lib/countries";
import { ratingStars } from "@/lib/rating";
import { AuthorMap } from "@/components/stats/author-map";
import type { LibraryStats, MonthCount, NamedCount } from "@/lib/stats";

const fmt = (n: number) => n.toLocaleString("es");
const plural = (n: number, one: string, many: string) =>
  `${fmt(n)} ${n === 1 ? one : many}`;

const card =
  "rounded-lg border border-stone-200 bg-white p-4 dark:border-stone-800 dark:bg-stone-900";

export function LibrarySummary({ stats }: { stats: LibraryStats }) {
  return (
    <section aria-labelledby="summary-title" className="flex flex-col gap-4">
      <h2 id="summary-title" className="sr-only">
        Resumen
      </h2>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile
          label="Libros leídos"
          value={fmt(stats.total)}
          detail={
            stats.total === stats.thisYear
              ? "Todos este año"
              : `${fmt(stats.total - stats.thisYear)} de otros años`
          }
        />
        <StatTile
          label={`Leídos en ${stats.year}`}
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

function StatTile({
  label,
  value,
  detail,
  href,
}: {
  label: string;
  value: string;
  detail: string;
  /** Si lo tiene, la tarjeta entera lleva a esos libros. */
  href?: string;
}) {
  const content = (
    <>
      <p className="flex items-center justify-between gap-2 text-sm text-stone-600 dark:text-stone-400">
        {label}
        {href && <span aria-hidden>→</span>}
      </p>
      <p className="mt-1 text-3xl font-semibold tracking-tight">{value}</p>
      <p className="mt-1 truncate text-xs text-stone-500" title={detail}>
        {detail}
      </p>
    </>
  );
  return href ? (
    <Link
      href={href}
      className={`${card} block outline-none hover:border-stone-400 focus-visible:ring-2 focus-visible:ring-amber-400 dark:hover:border-stone-600`}
    >
      {content}
    </Link>
  ) : (
    <div className={card}>{content}</div>
  );
}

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
              <span className="mb-1 text-xs font-medium text-stone-700 tabular-nums dark:text-stone-300">
                {m.count}
              </span>
            )}
            {m.count > 0 && (
              <div
                className="w-full max-w-6 rounded-t bg-emerald-600 transition-opacity group-hover:opacity-80 dark:bg-emerald-500"
                style={{ height: `${(m.count / max) * 85}%` }}
              />
            )}
            <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-stone-900 px-2 py-1 text-xs text-white shadow-lg group-hover:block dark:bg-stone-100 dark:text-stone-900">
              <span className="capitalize">{m.fullLabel}</span>:{" "}
              <span className="font-semibold">{plural(m.count, "libro", "libros")}</span>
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
  className = "",
}: {
  title: string;
  items: NamedCount[];
  empty: string;
  className?: string;
}) {
  const max = Math.max(1, ...items.map((i) => i.count));
  return (
    <div className={`${card} ${className}`}>
      <h3 className="font-semibold">{title}</h3>
      {items.length === 0 ? (
        <p className="mt-4 text-sm text-stone-500">{empty}</p>
      ) : (
        <ul className="mt-4 flex flex-col gap-3">
          {items.map((item) => (
            <li
              key={item.name}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 text-sm sm:grid-cols-[minmax(0,12rem)_1fr_auto]"
            >
              <span className="truncate" title={item.name}>
                {item.name}
              </span>
              <span className="order-last col-span-2 h-2 rounded-full bg-stone-100 sm:order-0 sm:col-span-1 dark:bg-stone-800">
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
