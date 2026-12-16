import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import nextConfig from "../../next.config";
import { documentos, home, menuSitio, pieSitio, whatsapp } from "@/content/sitio";
import { enlaceAgendar, esRutaDelSitio } from "@/lib/sitio";

describe("sitio · botones de agendar (RF-01, RF-40)", () => {
  it("conservan los UTM con que llega la visita", () => {
    expect(enlaceAgendar("?utm_source=fb&utm_medium=social&utm_campaign=dic&utm_content=post-1", "home")).toBe(
      "/empezar?utm_source=fb&utm_medium=social&utm_campaign=dic&utm_content=post-1",
    );
    expect(enlaceAgendar("?utm_source=ig", "documentos")).toBe("/empezar?utm_source=ig");
  });

  it("sin UTM en la visita usan los del sitio, con la página en utm_content", () => {
    expect(enlaceAgendar("", "home")).toBe("/empezar?utm_source=sitio_web&utm_medium=referral&utm_content=home");
    expect(enlaceAgendar("", "documentos")).toBe(
      "/empezar?utm_source=sitio_web&utm_medium=referral&utm_content=documentos",
    );
  });

  it("solo pasan los utm_*: otros parámetros de la URL no llegan a /empezar", () => {
    expect(enlaceAgendar("?utm_source=ig&fbclid=abc&email=a%40b.cl", "home")).toBe("/empezar?utm_source=ig");
    expect(enlaceAgendar("?fbclid=abc", "home")).toBe(
      "/empezar?utm_source=sitio_web&utm_medium=referral&utm_content=home",
    );
  });

  it("codifican los valores para que no rompan la URL", () => {
    expect(enlaceAgendar("?utm_campaign=a%26b%20c", "home")).toBe("/empezar?utm_campaign=a%26b+c");
  });

  it("ningún texto de la Home ni de /documentos enlaza directo a Calendly", () => {
    expect(JSON.stringify({ home, documentos, menuSitio, pieSitio })).not.toMatch(/calendly\.com/i);
  });
});

describe("sitio · rutas con menú y footer del sitio", () => {
  it("solo la Home y /documentos; el embudo queda como estaba", () => {
    expect(esRutaDelSitio("/")).toBe(true);
    expect(esRutaDelSitio("/documentos")).toBe(true);
    expect(esRutaDelSitio("/documentos/")).toBe(true);
    for (const ruta of ["/empezar", "/gracias", "/agendar", "/legal/privacidad", null]) {
      expect(esRutaDelSitio(ruta)).toBe(false);
    }
  });
});

describe("sitio · redirecciones de next.config.ts (RF-41)", async () => {
  const reglas = (await nextConfig.redirects?.()) ?? [];
  const destino = (ruta: string) => {
    for (const r of reglas) {
      const base = r.source.replace("/:resto*", "");
      if (r.source === ruta || (r.source.endsWith("/:resto*") && (ruta === base || ruta.startsWith(`${base}/`)))) {
        return r.destination;
      }
    }
    return undefined;
  };

  it("/ ya no redirige: es la Home", () => {
    expect(destino("/")).toBeUndefined();
  });

  it("las URL viejas del WordPress llevan a la Home o a /documentos", () => {
    for (const ruta of ["/about", "/services", "/contact", "/blog", "/blog/un-post-viejo"]) {
      expect(destino(ruta)).toBe("/");
    }
    expect(destino("/abogados")).toBe("/documentos");
  });

  it("/ig sigue llevando a /empezar con los UTM de la bio", () => {
    expect(reglas).toContainEqual({
      source: "/ig",
      destination: "/empezar?utm_source=ig_bio&utm_medium=social",
      permanent: false,
    });
  });

  it("ninguna redirección toca /empezar, /documentos ni las rutas de API", () => {
    for (const ruta of ["/empezar", "/documentos", "/api/lead", "/gracias"]) {
      expect(destino(ruta)).toBeUndefined();
    }
  });
});

describe("sitio · textos literales del copy v3", () => {
  const doc = readFileSync(new URL("../../docs/contenido/sitio-iapro-v3.md", import.meta.url), "utf8").replace(
    /\r\n/g,
    "\n",
  );

  /** Recorre los textos de un objeto de contenido; `href` son destinos, no textos. */
  function textos(valor: unknown, ruta: string, salida: [string, string][] = []): [string, string][] {
    if (typeof valor === "string") salida.push([ruta, valor]);
    else if (Array.isArray(valor)) valor.forEach((v, i) => textos(v, `${ruta}[${i}]`, salida));
    else if (valor && typeof valor === "object") {
      for (const [clave, v] of Object.entries(valor)) if (clave !== "href") textos(v, `${ruta}.${clave}`, salida);
    }
    return salida;
  }

  it("cada texto de src/content/sitio.ts está tal cual en docs/contenido/sitio-iapro-v3.md", () => {
    // El ítem «Escritura en un clic» (href /escritura) vive en escritura.ts y su prueba lo cubre.
    const menuCopy = { ...menuSitio, items: menuSitio.items.filter((i: { href: string }) => i.href !== "/escritura") };
    const todos = textos({ whatsapp, menuSitio: menuCopy, pieSitio, home, documentos }, "sitio");
    expect(todos.length).toBeGreaterThan(100);
    const faltan = todos.filter(([, texto]) => !doc.includes(texto)).map(([ruta, texto]) => `${ruta}: ${texto}`);
    expect(faltan).toEqual([]);
  });

  it("hay 8 industrias y el caso demo va con su etiqueta DEMO", () => {
    expect(documentos.industrias.lista).toHaveLength(8);
    expect(home.casos.demo.etiqueta).toBe("DEMO");
  });

  it("sin boletín, sin /seguridad y sin Términos", () => {
    const todo = JSON.stringify({ home, documentos, menuSitio, pieSitio });
    expect(todo).not.toMatch(/Suscribirme|\/seguridad|Términos/);
  });
});
