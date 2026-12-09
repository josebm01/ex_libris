import Image from "next/image";

/** "Gabriel García Márquez" → "GG". */
function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toLocaleUpperCase("es"))
    .join("");
}

/**
 * La foto de un autor en un círculo, o sus iniciales si no tiene. Decorativa:
 * el nombre siempre va escrito al lado.
 */
export function AuthorAvatar({
  name,
  src,
  className = "size-10",
  shape = "rounded-full",
}: {
  name: string;
  /** URL de la foto guardada o data URL de una recién elegida. */
  src: string | null | undefined;
  className?: string;
  /** Redondeo: un círculo por defecto, o una clase como "rounded-xl" para un cuadro. */
  shape?: string;
}) {
  if (src) {
    return (
      // Las fotos ya se recortan y reducen al subirlas: se sirven tal cual.
      <span className={`${className} ${shape} relative block shrink-0 overflow-hidden bg-stone-200 dark:bg-stone-800`}>
        <Image src={src} alt="" fill unoptimized className="object-cover" />
      </span>
    );
  }
  return (
    <span
      aria-hidden
      className={`${className} ${shape} grid shrink-0 place-items-center bg-stone-200 text-[0.7em] font-semibold text-stone-600 dark:bg-stone-800 dark:text-stone-300`}
    >
      {initials(name)}
    </span>
  );
}
