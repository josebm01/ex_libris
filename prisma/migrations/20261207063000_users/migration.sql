-- Usuarios (Better Auth) y un dueño para cada libro, género y autor.
--
-- Los datos que ya existen se asignan a un usuario provisional,
-- 'pending-owner', que no puede iniciar sesión (no tiene cuenta de Google
-- enlazada). La primera vez que entra OWNER_EMAIL, src/lib/auth.ts le pasa
-- esos datos y borra al usuario provisional.

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "email_verified" BOOLEAN NOT NULL DEFAULT false,
    "image" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

INSERT INTO "users" ("id", "name", "email")
VALUES ('pending-owner', 'Dueño pendiente', 'pending-owner@ex-libris.invalid');

-- Las filas existentes quedan del usuario provisional; las nuevas siempre
-- indican su usuario, así que el valor por defecto se quita al final.
ALTER TABLE "books" ADD COLUMN "user_id" TEXT NOT NULL DEFAULT 'pending-owner';
ALTER TABLE "genres" ADD COLUMN "user_id" TEXT NOT NULL DEFAULT 'pending-owner';
ALTER TABLE "authors" ADD COLUMN "user_id" TEXT NOT NULL DEFAULT 'pending-owner';
ALTER TABLE "books" ALTER COLUMN "user_id" DROP DEFAULT;
ALTER TABLE "genres" ALTER COLUMN "user_id" DROP DEFAULT;
ALTER TABLE "authors" ALTER COLUMN "user_id" DROP DEFAULT;

-- Cada usuario tiene su lista de libros, sus géneros y sus autores.
DROP INDEX "books_added_at_idx";
CREATE INDEX "books_user_id_added_at_idx" ON "books"("user_id", "added_at" DESC);

DROP INDEX "genres_name_key";
CREATE UNIQUE INDEX "genres_user_id_name_key" ON "genres"("user_id", "name");

ALTER TABLE "authors" DROP CONSTRAINT "authors_pkey",
ADD CONSTRAINT "authors_pkey" PRIMARY KEY ("user_id", "key");

ALTER TABLE "books" ADD CONSTRAINT "books_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "genres" ADD CONSTRAINT "genres_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "authors" ADD CONSTRAINT "authors_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CreateTable
CREATE TABLE "sessions" (
    "id" TEXT NOT NULL,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "token" TEXT NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,
    "ip_address" TEXT,
    "user_agent" TEXT,
    "user_id" TEXT NOT NULL,

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "sessions_token_key" ON "sessions"("token");
CREATE INDEX "sessions_user_id_idx" ON "sessions"("user_id");
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CreateTable
CREATE TABLE "accounts" (
    "id" TEXT NOT NULL,
    "account_id" TEXT NOT NULL,
    "provider_id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "access_token" TEXT,
    "refresh_token" TEXT,
    "id_token" TEXT,
    "access_token_expires_at" TIMESTAMPTZ(3),
    "refresh_token_expires_at" TIMESTAMPTZ(3),
    "scope" TEXT,
    "password" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "accounts_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "accounts_user_id_idx" ON "accounts"("user_id");
ALTER TABLE "accounts" ADD CONSTRAINT "accounts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- CreateTable
CREATE TABLE "verifications" (
    "id" TEXT NOT NULL,
    "identifier" TEXT NOT NULL,
    "value" TEXT NOT NULL,
    "expires_at" TIMESTAMPTZ(3) NOT NULL,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "verifications_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "verifications_identifier_idx" ON "verifications"("identifier");
