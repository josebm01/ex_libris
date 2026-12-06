-- The app no longer uses Open Library: every book is added by hand.
ALTER TABLE "books" DROP COLUMN "source",
DROP COLUMN "cover_id";

DROP TYPE "BookSource";

-- Ids were "custom-<uuid>" to tell them apart from Open Library work ids.
-- Keep the uuid so existing books (and links to them) stay the same.
ALTER TABLE "books" ALTER COLUMN "id" SET DATA TYPE UUID
USING (regexp_replace("id", '^custom-', ''))::UUID;
