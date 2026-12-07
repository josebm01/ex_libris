import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  redirects: async () => [
    // La colección ahora es la biblioteca.
    { source: "/collection", destination: "/library", permanent: true },
    // Los ids de libro antes eran "custom-<uuid>"; ahora son solo el uuid.
    {
      source: "/book/custom-:id/:rest*",
      destination: "/book/:id/:rest*",
      permanent: true,
    },
  ],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
