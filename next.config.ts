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
    // "/" es la portada (src/app/page.tsx, RF-01): ya no redirige.
    return [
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
