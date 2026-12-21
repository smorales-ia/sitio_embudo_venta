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
      // Provisorio hasta que la tanda D construya RF-56 (src/app/escritura/videos/page.tsx): mientras esa página no
      // exista, el botón «Ver cómo funciona» del descarte lleva a /escritura, que explica cómo funciona, en vez de a
      // un 404. La prueba C5/C6 de src/lib/sitio.test.ts exige retirar este desvío cuando la página exista.
      { source: "/escritura/videos", destination: "/escritura", permanent: false },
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
