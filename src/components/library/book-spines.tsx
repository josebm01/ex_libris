"use client";

import Link from "next/link";
import { useEffect, useState, type CSSProperties } from "react";
import type { Book } from "@/lib/types";
import { BookTooltip, bookAuthor } from "@/components/library/bookshelf";

/**
 * Libros vistos por el lomo, como estarían en una biblioteca: distintas alturas
 * y grosores (según el número de páginas), cada tantos libros una pequeña pila
 * acostada y, de vez en cuando, uno inclinado sobre su vecino. Cada lomo toma
 * el color de su portada.
 */
export function BookSpines({ books }: { books: Book[] }) {
  return (
    <ul className="spine-shelf" aria-label="Libros vistos por el lomo">
      {arrange(books).map((item) =>
        item.kind === "book" ? (
          <li key={item.book.id}>
            <Spine book={item.book} />
          </li>
        ) : item.kind === "lean" ? (
          // El inclinado y su apoyo van en el mismo <li> para que un salto de
          // línea nunca los separe.
          <li key={item.books[0].id}>
            {item.books.map((book, i) => (
              <Spine
                key={book.id}
                book={book}
                lean={
                  i === item.leaning
                    ? { angle: item.angle, support: item.books[1 - item.leaning] }
                    : undefined
                }
              />
            ))}
          </li>
        ) : (
          <li key={item.books[0].id} className="spine-stack">
            <ul className="flex flex-col items-center">
              {item.books.map((book, i) => (
                <li
                  key={book.id}
                  // Una pila nunca está perfectamente alineada.
                  style={{ translate: `${STACK_OFFSETS[i % STACK_OFFSETS.length]}px 0` }}
                >
                  <Spine book={book} flat />
                </li>
              ))}
            </ul>
          </li>
        ),
      )}
    </ul>
  );
}

type Lean = {
  /** Grados; positivo cae a la derecha y negativo a la izquierda. */
  angle: number;
  /** El libro en el que se apoya. */
  support: Book;
};

function Spine({ book, flat = false, lean }: { book: Book; flat?: boolean; lean?: Lean }) {
  const author = bookAuthor(book);
  const thickness = spineThickness(book);
  const bg = useCoverColor(book.coverImage) ?? FALLBACK_COLORS[hash(book.id) % FALLBACK_COLORS.length];
  const style = {
    "--h": spineHeight(book.id),
    "--t": thickness,
    "--spine-bg": bg,
    "--spine-fg": textColorFor(bg),
    ...(lean && {
      "--lean": `${Math.abs(lean.angle)}deg`,
      "--support-h": spineHeight(lean.support.id),
    }),
  } as CSSProperties;
  const className = flat
    ? "spine spine-flat"
    : lean
      ? `spine ${lean.angle > 0 ? "spine-lean-right" : "spine-lean-left"}`
      : "spine";

  return (
    <Link
      href={`/book/${book.id}`}
      aria-label={`${book.title}, de ${author}`}
      className="group relative block outline-none"
    >
      <div className={className} style={style}>
        <div className="spine-label">
          <span className="spine-title">{book.title}</span>
          {/* Los libros delgados solo tienen espacio para el título (aún más delgados en celulares). */}
          {thickness >= 30 && book.authors.length > 0 && (
            <span className={thickness < 38 ? "spine-author max-sm:hidden" : "spine-author"}>
              {book.authors[0]}
            </span>
          )}
        </div>
      </div>
      <BookTooltip book={book} />
    </Link>
  );
}

/* ---- Disposición --------------------------------------------------------- */

type Item =
  | { kind: "book"; book: Book }
  | { kind: "stack"; books: Book[] }
  /** Dos libros: uno de pie y el otro (índice `leaning`) inclinado sobre él. */
  | { kind: "lean"; books: [Book, Book]; leaning: 0 | 1; angle: number };

const STACK_OFFSETS = [0, -5, 4];

/**
 * Libros de pie con alguna pila ocasional de 2–3 acostados y algún libro
 * inclinado. Qué libros inician una pila o se inclinan depende solo de su id,
 * así que el estante se ve igual en cada visita.
 */
function arrange(books: Book[]): Item[] {
  const items: Item[] = [];
  let sinceStack = 0;
  let sinceLean = 0;
  for (let i = 0; i < books.length; ) {
    const h = hash(books[i].id);
    const size = 2 + (h % 2);
    const lean = hash(`${books[i].id}:lean`);
    if (sinceStack >= 5 && h % 4 === 0 && books.length - i >= size) {
      items.push({ kind: "stack", books: books.slice(i, i + size) });
      i += size;
      sinceStack = 0;
      sinceLean += 1;
    } else if (sinceLean >= 6 && lean % 6 === 0 && i + 1 < books.length) {
      // Cae hacia el otro: el primero a la derecha o el segundo a la izquierda.
      const leaning = Math.floor(lean / 6) % 2 === 0 ? 0 : 1;
      const angle = 8 + (Math.floor(lean / 12) % 12);
      items.push({
        kind: "lean",
        books: [books[i], books[i + 1]],
        leaning,
        angle: leaning === 0 ? angle : -angle,
      });
      i += 2;
      sinceStack += 2;
      sinceLean = 0;
    } else {
      items.push({ kind: "book", book: books[i] });
      i += 1;
      sinceStack += 1;
      sinceLean += 1;
    }
  }
  return items;
}

/** Ancho del lomo en px (antes de escalar para pantallas pequeñas), según el número de páginas. */
function spineThickness(book: Book) {
  if (book.pages) return Math.round(Math.min(50, Math.max(18, 14 + book.pages / 14)));
  return 22 + (hash(book.id) % 12);
}

/** Una altura estable entre el 78% y el 100% del lomo más alto. */
function spineHeight(id: string) {
  // Con sal para que la altura no siga el mismo patrón que las pilas.
  return (0.78 + (hash(`${id}:height`) % 23) / 100).toFixed(2);
}

function hash(value: string) {
  let h = 0;
  for (const char of value) h = (h * 31 + char.charCodeAt(0)) | 0;
  return Math.abs(h);
}

/* ---- Colores ------------------------------------------------------------- */

/** Colores clásicos de encuadernación en tela para libros sin portada. */
const FALLBACK_COLORS = [
  "#7f1d1d",
  "#1e3a5f",
  "#14532d",
  "#78350f",
  "#3f3f46",
  "#a16207",
  "#4c1d95",
  "#9f1239",
  "#115e59",
  "#e7e0d4",
];

/** Color dominante de cada portada, por URL (la URL cambia con la portada). */
const coverColors = new Map<string, string>();

function useCoverColor(src: string | null) {
  const [, rerender] = useState(0);

  useEffect(() => {
    if (!src || coverColors.has(src)) return;
    let cancelled = false;
    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      const color = dominantColor(img);
      if (!color) return;
      coverColors.set(src, color);
      if (!cancelled) rerender((n) => n + 1);
    };
    img.src = src;
    return () => {
      cancelled = true;
    };
  }, [src]);

  return src ? (coverColors.get(src) ?? null) : null;
}

/**
 * El color más prominente de una imagen: los píxeles se agrupan en rangos de
 * color amplios, los saturados cuentan más (para que una portada colorida no
 * salga gris) y el ganador es el promedio de su grupo.
 */
function dominantColor(img: HTMLImageElement) {
  const w = 24;
  const h = 36;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(img, 0, 0, w, h);
  const { data } = ctx.getImageData(0, 0, w, h);

  const buckets = new Map<number, { r: number; g: number; b: number; n: number; weight: number }>();
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 128) continue;
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const max = Math.max(r, g, b);
    const saturation = max === 0 ? 0 : (max - Math.min(r, g, b)) / max;
    const key = ((r >> 5) << 6) | ((g >> 5) << 3) | (b >> 5);
    const bucket = buckets.get(key) ?? { r: 0, g: 0, b: 0, n: 0, weight: 0 };
    bucket.r += r;
    bucket.g += g;
    bucket.b += b;
    bucket.n += 1;
    bucket.weight += 1 + saturation * 3;
    buckets.set(key, bucket);
  }

  let best: { r: number; g: number; b: number; n: number; weight: number } | undefined;
  for (const bucket of buckets.values()) {
    if (!best || bucket.weight > best.weight) best = bucket;
  }
  if (!best) return null;
  const hex = (sum: number) =>
    Math.round(sum / best.n)
      .toString(16)
      .padStart(2, "0");
  return `#${hex(best.r)}${hex(best.g)}${hex(best.b)}`;
}

/** Casi negro o casi blanco, lo que se lea mejor sobre el fondo. */
function textColorFor(hex: string) {
  const channel = (i: number) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  const luminance = 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
  return luminance > 0.2 ? "#1c1917" : "#fafaf9";
}
