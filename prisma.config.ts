import { loadEnvConfig } from "@next/env";
import { defineConfig, env } from "prisma/config";

// Carga los mismos archivos .env que Next, con la misma prioridad.
loadEnvConfig(process.cwd(), process.env.NODE_ENV !== "production", {
  info: () => {},
  error: console.error,
});

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    // El CLI (migraciones) necesita conexión directa: en Neon el pooler va en
    // modo transacción. Sin DATABASE_URL_UNPOOLED (Docker local) usa la normal.
    url: process.env.DATABASE_URL_UNPOOLED || env("DATABASE_URL"),
  },
});
