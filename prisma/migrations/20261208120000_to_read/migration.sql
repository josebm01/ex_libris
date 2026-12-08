-- Lista "Por leer": un libro que se quiere leer es un libro más con estado
-- 'want'. Al empezarlo o terminarlo cambia de estado y pasa a la biblioteca.

-- AlterEnum
ALTER TYPE "reading_status" ADD VALUE 'want' BEFORE 'reading';

-- Un valor nuevo de un enum no se puede usar en la misma transacción que lo
-- crea, así que el CHECK nombra solo los estados que ya existían.
-- Lo que todavía no se ha empezado no tiene fechas de lectura.
ALTER TABLE "books" ADD CONSTRAINT "books_unstarted_no_dates_check" CHECK (
  "status" IN ('reading', 'read')
  OR ("started_on" IS NULL AND "finished_on" IS NULL)
);
