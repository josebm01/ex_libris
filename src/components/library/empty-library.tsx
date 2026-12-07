import Link from "next/link";

export function EmptyLibrary() {
  return (
    <div className="rounded-lg border border-dashed border-stone-300 px-6 py-16 text-center dark:border-stone-700">
      <p className="font-semibold">Tu biblioteca está vacía</p>
      <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
        Registra el primer libro que hayas leído.
      </p>
      <Link
        href="/book/new"
        className="mt-4 inline-block rounded-md bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-700 dark:bg-stone-100 dark:text-stone-900"
      >
        + Añadir libro
      </Link>
    </div>
  );
}
