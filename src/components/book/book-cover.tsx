import Image from "next/image";

type Props = {
  /** URL de la portada subida (/book/{id}/cover) o un data URL mientras se edita. */
  coverImage: string | null;
  title: string;
  className?: string;
};

export function BookCover({ coverImage, title, className = "" }: Props) {
  return (
    <div
      className={`relative aspect-[2/3] w-full overflow-hidden rounded-md bg-stone-200 shadow-sm dark:bg-stone-800 ${className}`}
    >
      {coverImage ? (
        // Las portadas ya se redimensionan al subirlas: se sirven tal cual.
        <Image
          src={coverImage}
          alt={`Portada de ${title}`}
          fill
          unoptimized
          className="object-cover"
        />
      ) : (
        <div className="flex h-full flex-col items-center justify-center gap-2 p-3 text-center text-stone-500">
          <svg
            aria-hidden
            viewBox="0 0 24 24"
            className="h-8 w-8"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          >
            <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5v14Z" />
            <path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5" />
          </svg>
          <span className="line-clamp-3 text-xs font-medium">{title}</span>
        </div>
      )}
    </div>
  );
}
