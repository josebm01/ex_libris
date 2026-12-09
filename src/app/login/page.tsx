import type { Metadata } from "next";
import { Suspense, type CSSProperties } from "react";
import { GoogleSignInButton } from "@/components/auth/google-sign-in-button";

export const metadata: Metadata = { title: "Iniciar sesión" };

export default function LoginPage() {
  return (
    <div className="flex flex-1 items-center justify-center py-12">
      <div className="bookcase w-full max-w-sm">
        <ShelfOfBooks />
        <div className="bookcase-board" />
        <div className="bookcase-bay flex flex-col gap-8 px-6 pt-8 pb-7">
          <div className="flex flex-col items-center gap-3 text-center">
            <h1 className="brass-plate text-2xl font-bold tracking-tight">Ex Libris</h1>
            <p className="text-sm text-amber-100/80">Inicia sesión para ver tu biblioteca.</p>
          </div>
          <Suspense>
            <GoogleSignInButton />
          </Suspense>
        </div>
      </div>
    </div>
  );
}

/** Colores de tela de encuadernación, con su texto (las franjas usan currentColor). */
const CREAM = "#f5ecd7";
const INK = "#2b1d0e";

/** h: fracción de --spine-max; t: grosor en px antes de --scale. */
const UPRIGHT = [
  { h: 0.86, t: 24, bg: "#7c2d12", fg: CREAM },
  { h: 0.78, t: 18, bg: "#1e3a5f", fg: CREAM },
  { h: 1, t: 30, bg: "#3f6212", fg: CREAM },
  { h: 0.72, t: 16, bg: "#ca8a04", fg: INK },
  { h: 0.92, t: 26, bg: "#581c87", fg: CREAM },
  { h: 0.82, t: 20, bg: "#0f766e", fg: CREAM },
  { h: 0.95, t: 28, bg: "#9f1239", fg: CREAM },
];
const LEANING = { h: 0.88, t: 22, bg: "#44403c", fg: CREAM, lean: 14 };
const STACK = [
  { h: 0.66, t: 20, bg: "#b45309", fg: CREAM, x: 3 },
  { h: 0.72, t: 14, bg: "#1e40af", fg: CREAM, x: -2 },
  { h: 0.78, t: 18, bg: "#57534e", fg: CREAM, x: 1 },
];

function spineStyle(book: { h: number; t: number; bg: string; fg: string }) {
  return {
    "--h": book.h,
    "--t": book.t,
    "--spine-bg": book.bg,
    "--spine-fg": book.fg,
  } as CSSProperties;
}

/** La repisa de arriba, solo decorativa: una pila acostada, una fila de lomos y uno inclinado. */
function ShelfOfBooks() {
  const support = UPRIGHT[UPRIGHT.length - 1];
  return (
    <div
      aria-hidden
      className="bookcase-bay flex h-32 items-end justify-center gap-3 overflow-hidden px-3"
    >
      <div className="flex flex-col items-center">
        {STACK.map((book) => (
          <div
            key={book.bg}
            className="spine spine-flat"
            style={{ ...spineStyle(book), translate: `${book.x}px 0` }}
          />
        ))}
      </div>
      <div className="flex items-end gap-px">
        {UPRIGHT.map((book) => (
          <div key={book.bg} className="spine" style={spineStyle(book)} />
        ))}
        <div
          className="spine spine-lean-left"
          style={
            {
              ...spineStyle(LEANING),
              "--lean": `${LEANING.lean}deg`,
              "--support-h": support.h,
            } as CSSProperties
          }
        />
      </div>
    </div>
  );
}
