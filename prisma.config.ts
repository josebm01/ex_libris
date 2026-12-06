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
    url: env("DATABASE_URL"),
  },
});
