"use client";

import { useEffect, useId, useRef, useState } from "react";

/**
 * Botón de hamburguesa para pantallas pequeñas; despliega bajo la cabecera, a
 * todo el ancho, los enlaces de navegación (renderizados en el servidor y
 * recibidos como children). Se cierra al elegir un enlace, al pulsar Escape o
 * al hacer clic fuera, y al abrirse cierra el menú de usuario (y viceversa).
 */
export function MobileNav({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;

    function onPointerDown(event: PointerEvent) {
      if (!containerRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    // Sin `relative`: el panel se posiciona respecto a la cabecera (sticky).
    <div ref={containerRef} className="sm:hidden">
      <button
        ref={buttonRef}
        type="button"
        aria-label={open ? "Cerrar menú" : "Abrir menú"}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => {
          if (!open) {
            // Que no quede abierto el menú de usuario (un <details>) debajo.
            containerRef.current
              ?.closest("header")
              ?.querySelectorAll("details[open]")
              .forEach((details) => details.removeAttribute("open"));
          }
          setOpen(!open);
        }}
        className="flex size-8 items-center justify-center rounded-md text-stone-700 hover:bg-stone-200 dark:text-stone-300 dark:hover:bg-stone-800"
      >
        <svg
          aria-hidden
          viewBox="0 0 24 24"
          className="size-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        >
          {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 6h16M4 12h16M4 18h16" />}
        </svg>
      </button>
      <nav
        id={panelId}
        hidden={!open}
        aria-label="Navegación principal"
        onClick={(event) => {
          if ((event.target as HTMLElement).closest("a")) setOpen(false);
        }}
        className="absolute inset-x-0 top-full z-20 border-b border-stone-200 bg-stone-50 shadow-md dark:border-stone-800 dark:bg-stone-950"
      >
        <div className="mx-auto flex max-w-6xl flex-col gap-0.5 px-4 py-2">{children}</div>
      </nav>
    </div>
  );
}
