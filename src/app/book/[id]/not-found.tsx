import Link from "next/link";

export default function BookNotFound() {
  return (
    <div className="rounded-lg border border-dashed border-stone-300 px-6 py-16 text-center dark:border-stone-700">
      <p className="font-semibold">No encontramos este libro</p>
      <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
        Puede que lo hayas eliminado de tu biblioteca.
      </p>
      <Link href="/library" className="mt-4 inline-block text-sm underline">
        Ir a mi biblioteca
      </Link>
    </div>
  );
}
