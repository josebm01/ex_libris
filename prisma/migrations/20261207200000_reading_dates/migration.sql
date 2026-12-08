-- Fechas de lectura con precisión y estado "leyendo".
--
-- `read_year` pasa a `finished_on` (1 de enero de ese año) con precisión
-- 'year': solo se sabía el año. Los libros sin año siguen sin fecha.

-- CreateEnum
CREATE TYPE "reading_status" AS ENUM ('reading', 'read');

-- CreateEnum
CREATE TYPE "date_precision" AS ENUM ('year', 'month', 'day');

-- AlterTable
ALTER TABLE "books"
ADD COLUMN     "status" "reading_status" NOT NULL DEFAULT 'read',
ADD COLUMN     "started_on" DATE,
ADD COLUMN     "started_precision" "date_precision",
ADD COLUMN     "finished_on" DATE,
ADD COLUMN     "finished_precision" "date_precision";

UPDATE "books"
SET "finished_on" = make_date("read_year", 1, 1),
    "finished_precision" = 'year'
WHERE "read_year" IS NOT NULL;

ALTER TABLE "books" DROP COLUMN "read_year";

-- Prisma can't express CHECK constraints: added by hand.
-- Una fecha siempre lleva su precisión, y el relleno es siempre el día 1 (y
-- enero con precisión 'year'), para que ordenar y comparar sea fiable.
ALTER TABLE "books" ADD CONSTRAINT "books_started_on_check" CHECK (
  ("started_on" IS NULL) = ("started_precision" IS NULL)
  AND ("started_precision" <> 'month' OR EXTRACT(DAY FROM "started_on") = 1)
  AND ("started_precision" <> 'year' OR EXTRACT(DOY FROM "started_on") = 1)
);
ALTER TABLE "books" ADD CONSTRAINT "books_finished_on_check" CHECK (
  ("finished_on" IS NULL) = ("finished_precision" IS NULL)
  AND ("finished_precision" <> 'month' OR EXTRACT(DAY FROM "finished_on") = 1)
  AND ("finished_precision" <> 'year' OR EXTRACT(DOY FROM "finished_on") = 1)
);
-- Un libro que se está leyendo todavía no tiene fecha de fin.
ALTER TABLE "books" ADD CONSTRAINT "books_reading_unfinished_check" CHECK (
  "status" <> 'reading' OR "finished_on" IS NULL
);
