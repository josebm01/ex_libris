-- AlterTable
ALTER TABLE "books" ADD COLUMN     "rating" INTEGER;

-- CreateTable
CREATE TABLE "authors" (
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "country" CHAR(2),
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "authors_pkey" PRIMARY KEY ("key")
);

-- Prisma can't express CHECK constraints: added by hand.
ALTER TABLE "books" ADD CONSTRAINT "books_rating_check" CHECK ("rating" BETWEEN 1 AND 5);
