import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async redirects() {
    // La portada todavía no existe: "/" lleva al embudo (conserva los UTM del query string).
    return [
      { source: "/", destination: "/empezar", permanent: false },
      // Enlace corto de la bio de Instagram (iapro.cl/ig): llega al embudo ya marcado con sus UTM.
      {
        source: "/ig",
        destination: "/empezar?utm_source=ig_bio&utm_medium=social",
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
