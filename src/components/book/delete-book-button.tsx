"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteBook } from "@/lib/collection-actions";

export function DeleteBookButton({
  id,
  title,
  backTo,
}: {
  id: string;
  title: string;
  /** A dónde ir tras eliminarlo: la biblioteca o "Por leer". */
  backTo: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [failed, setFailed] = useState(false);

  function handleDelete() {
    if (!window.confirm(`¿Eliminar "${title}"? No se podrá recuperar.`)) return;
    setFailed(false);
    startTransition(async () => {
      try {
        await deleteBook(id);
      } catch {
        setFailed(true);
        return;
      }
      router.push(backTo);
    });
  }

  return (
    <button
      type="button"
      onClick={handleDelete}
      disabled={pending}
      className="rounded-md border border-stone-300 px-4 py-2.5 text-sm font-medium text-red-600 hover:border-red-500 hover:bg-red-50 disabled:cursor-wait disabled:opacity-60 dark:border-stone-700 dark:text-red-400 dark:hover:bg-red-950"
    >
      {pending ? "Eliminando…" : failed ? "No se pudo eliminar. Reintentar" : "Eliminar"}
    </button>
  );
}
