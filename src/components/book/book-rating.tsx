"use client";

import { useOptimistic, useTransition } from "react";
import { setRating } from "@/lib/collection-actions";
import { StarRating } from "@/components/ui/star-rating";

/** Califica un libro guardado desde su página. Guarda al hacer clic. */
export function BookRating({
  bookId,
  rating,
}: {
  bookId: string;
  rating: number | null;
}) {
  const [value, setValue] = useOptimistic(rating);
  const [pending, startTransition] = useTransition();

  function handleChange(stars: number | null) {
    startTransition(async () => {
      setValue(stars);
      await setRating(bookId, stars);
    });
  }

  return (
    <div aria-busy={pending}>
      <StarRating value={value} onChange={handleChange} size="lg" />
    </div>
  );
}
