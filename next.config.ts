import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  redirects: async () => [
    // The collection is now the library.
    { source: "/collection", destination: "/library", permanent: true },
    // Book ids used to be "custom-<uuid>"; now they're the bare uuid.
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
