-- AlterTable
ALTER TABLE "books" ADD COLUMN     "genre_id" INTEGER;

-- CreateTable
CREATE TABLE "genres" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "genres_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "genres_name_key" ON "genres"("name");

-- CreateIndex
CREATE INDEX "books_genre_id_idx" ON "books"("genre_id");

-- AddForeignKey
ALTER TABLE "books" ADD CONSTRAINT "books_genre_id_fkey" FOREIGN KEY ("genre_id") REFERENCES "genres"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Starting list. It can be edited from Ajustes.
INSERT INTO "genres" ("name") VALUES
  ('Ficción'),
  ('Poesía'),
  ('Historieta'),
  ('Autoayuda'),
  ('Novela'),
  ('Cuento'),
  ('Ensayo'),
  ('Biografía'),
  ('Historia'),
  ('Ciencia ficción'),
  ('Fantasía'),
  ('Misterio y policiaca'),
  ('Terror'),
  ('Romance'),
  ('Filosofía'),
  ('Divulgación científica'),
  ('Teatro'),
  ('Infantil y juvenil');
