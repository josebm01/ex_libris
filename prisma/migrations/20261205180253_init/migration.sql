-- CreateEnum
CREATE TYPE "BookSource" AS ENUM ('openlibrary', 'custom');

-- CreateTable
CREATE TABLE "books" (
    "id" TEXT NOT NULL,
    "source" "BookSource" NOT NULL,
    "title" TEXT NOT NULL,
    "authors" TEXT[],
    "cover_id" INTEGER,
    "first_publish_year" INTEGER,
    "description" TEXT,
    "pages" INTEGER,
    "cover_image" BYTEA,
    "cover_image_type" TEXT,
    "added_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "books_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "books_added_at_idx" ON "books"("added_at" DESC);
