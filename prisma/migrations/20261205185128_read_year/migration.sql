-- AlterTable
ALTER TABLE "books" ADD COLUMN     "read_year" INTEGER;

-- Existing books: assume they were read the year they were added.
UPDATE "books" SET "read_year" = EXTRACT(YEAR FROM "added_at")::INTEGER;
