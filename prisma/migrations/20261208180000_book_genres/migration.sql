-- Un libro pasa de tener un género (books.genre_id) a tener varios (book_genres).

-- CreateTable
CREATE TABLE "book_genres" (
    "book_id" UUID NOT NULL,
    "genre_id" INTEGER NOT NULL,

    CONSTRAINT "book_genres_pkey" PRIMARY KEY ("book_id","genre_id")
);

-- CreateIndex
CREATE INDEX "book_genres_genre_id_idx" ON "book_genres"("genre_id");

-- AddForeignKey
ALTER TABLE "book_genres" ADD CONSTRAINT "book_genres_book_id_fkey" FOREIGN KEY ("book_id") REFERENCES "books"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "book_genres" ADD CONSTRAINT "book_genres_genre_id_fkey" FOREIGN KEY ("genre_id") REFERENCES "genres"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- El género que ya tenía cada libro pasa a ser su único género.
INSERT INTO "book_genres" ("book_id", "genre_id")
SELECT "id", "genre_id" FROM "books" WHERE "genre_id" IS NOT NULL;

-- DropForeignKey
ALTER TABLE "books" DROP CONSTRAINT "books_genre_id_fkey";

-- DropIndex
DROP INDEX "books_genre_id_idx";

-- AlterTable
ALTER TABLE "books" DROP COLUMN "genre_id";
