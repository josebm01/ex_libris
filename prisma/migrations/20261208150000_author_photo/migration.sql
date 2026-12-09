-- Foto del autor, subida a mano. Como el país, es del autor y vale para
-- todos sus libros.

-- AlterTable
ALTER TABLE "authors" ADD COLUMN     "photo" BYTEA,
ADD COLUMN     "photo_type" TEXT;

-- Prisma can't express CHECK constraints: added by hand.
-- La foto siempre lleva su tipo.
ALTER TABLE "authors" ADD CONSTRAINT "authors_photo_check" CHECK (
  ("photo" IS NULL) = ("photo_type" IS NULL)
);
