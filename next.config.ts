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
    // "/" es la Home del sitio (src/app/page.tsx, RF-01): ya no redirige.
    return [
      // URL del WordPress viejo de iapro.cl (RF-42): quien llega por un enlace antiguo no ve un error.
      ...["about", "services", "contact", "blog"].map((ruta) => ({
        source: `/${ruta}/:resto*`,
        destination: "/",
        permanent: false,
      })),
      { source: "/abogados/:resto*", destination: "/documentos", permanent: false },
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
