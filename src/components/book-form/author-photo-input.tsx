"use client";

import { AuthorAvatar } from "@/components/book/author-avatar";

// Pequeña y cuadrada: se guarda en la base de datos y se muestra en un círculo.
const PHOTO_SIZE = 256;

/** Recorta el centro de la imagen en un cuadrado y lo reduce a PHOTO_SIZE. */
async function resizeAuthorPhoto(file: File): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const size = Math.min(PHOTO_SIZE, side);
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas 2D no disponible");
  // JPEG no tiene transparencia: pinta un fondo blanco para los PNG.
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, size, size);
  ctx.drawImage(
    bitmap,
    (bitmap.width - side) / 2,
    (bitmap.height - side) / 2,
    side,
    side,
    0,
    0,
    size,
    size,
  );
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.85);
}

type Props = {
  author: string;
  /** La foto actual: URL guardada, data URL recién elegida o null. */
  src: string | null;
  /** Un data URL para la foto nueva, o null para quitarla. */
  onChange: (dataUrl: string | null) => void;
  onError: (message: string) => void;
};

/** La foto de un autor en el formulario: clic en el círculo para subirla o cambiarla. */
export function AuthorPhotoInput({ author, src, onChange, onError }: Props) {
  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const input = e.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    try {
      onChange(await resizeAuthorPhoto(file));
    } catch {
      onError(`No pudimos leer la foto de ${author}. Prueba con un JPG o PNG.`);
    }
    // Permite elegir de nuevo el mismo archivo después de quitarlo.
    input.value = "";
  }

  return (
    <div className="flex flex-col items-center gap-0.5">
      <label
        title={src ? `Cambiar la foto de ${author}` : `Subir una foto de ${author}`}
        className="group relative cursor-pointer rounded-full focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-stone-900 dark:focus-within:outline-stone-100"
      >
        <AuthorAvatar name={author} src={src} className="size-10" />
        {/* Una cámara sobre el círculo al pasar el cursor, o siempre si no hay foto. */}
        <span
          aria-hidden
          className={`absolute -right-1 -bottom-1 grid size-5 place-items-center rounded-full border border-white bg-stone-900 text-white dark:border-stone-950 dark:bg-stone-100 dark:text-stone-900 ${src ? "opacity-0 group-hover:opacity-100 group-focus-within:opacity-100" : ""}`}
        >
          <svg viewBox="0 0 24 24" className="size-3" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z" />
            <circle cx="12" cy="13" r="3" />
          </svg>
        </span>
        <span className="sr-only">
          {src ? `Cambiar la foto de ${author}` : `Subir una foto de ${author}`}
        </span>
        <input type="file" accept="image/*" onChange={handleFile} className="sr-only" />
      </label>
      {src && (
        <button
          type="button"
          onClick={() => onChange(null)}
          aria-label={`Quitar la foto de ${author}`}
          className="text-[11px] text-stone-500 underline hover:text-stone-900 dark:hover:text-stone-100"
        >
          Quitar
        </button>
      )}
    </div>
  );
}
