import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import nextConfig from "../../next.config";
import { boletinPie, documentos, home, menuSitio, pieSitio, whatsapp } from "@/content/sitio";
import { enlaceAgendar, esRutaDelSitio, inicioDeLaOferta } from "@/lib/sitio";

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

describe("sitio · destino del wordmark del embudo (Spec §6.1, #172)", () => {
  it("C1 · en /escritura/empezar el wordmark lleva a /escritura", () => {
    expect(inicioDeLaOferta("/escritura/empezar")).toBe("/escritura");
  });

  it("C2 · en /escritura/gracias el wordmark lleva a /escritura", () => {
    expect(inicioDeLaOferta("/escritura/gracias")).toBe("/escritura");
  });

  it("C3 · en /empezar y /gracias el wordmark sigue llevando a /empezar", () => {
    for (const ruta of ["/empezar", "/gracias"]) {
      expect(inicioDeLaOferta(ruta), ruta).toBe("/empezar");
    }
  });

  it("C4 · cualquier ruta bajo /escritura lleva a /escritura", () => {
    for (const ruta of ["/escritura/videos", "/escritura/empezar/", "/escritura"]) {
      expect(inicioDeLaOferta(ruta), ruta).toBe("/escritura");
    }
  });

  it("C5 · el resto del sitio lleva a /empezar", () => {
    const rutas = ["/agendar", "/legal/privacidad", "/", "/escrituras", "/escritura-otra", null, undefined];
    for (const ruta of rutas) {
      expect(inicioDeLaOferta(ruta), String(ruta)).toBe("/empezar");
    }
  });

  it("C6 · el encabezado del embudo usa inicioDeLaOferta", () => {
    const encabezado = readFileSync(new URL("../components/SiteHeader.tsx", import.meta.url), "utf8").replace(/\r\n/g, "\n");
    expect(encabezado).toMatch(/import\s*\{[^}]*\binicioDeLaOferta\b[^}]*\}\s*from "@\/lib\/sitio"/);
    expect(encabezado).toContain("href={inicioDeLaOferta(pathname)}");
    expect(encabezado).not.toContain('href="/empezar"');
    expect(encabezado).toContain('href="/"');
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

describe("sitio · desvío provisorio de /escritura/videos (RF-56, tanda D)", async () => {
  const reglas = (await nextConfig.redirects?.()) ?? [];
  const desvios = reglas.filter((r) => r.source === "/escritura/videos");
  const paginaVideos = existsSync(new URL("../app/escritura/videos/page.tsx", import.meta.url));

  it("C5/C6 · el desvío existe mientras no haya página y se retira cuando la hay", () => {
    if (!paginaVideos) {
      expect(desvios).toEqual([{ source: "/escritura/videos", destination: "/escritura", permanent: false }]);
    } else {
      expect(desvios).toEqual([]);
    }
  });
});

describe("sitio · textos literales del copy v3", () => {
  const doc = readFileSync(new URL("../../docs/contenido/sitio-iapro-v3.md", import.meta.url), "utf8").replace(
    /\r\n/g,
    "\n",
  );
  const diseno = readFileSync(
    new URL("../../docs/embudo-escritura/01-diseno-construccion.md", import.meta.url),
    "utf8",
  ).replace(/\r\n/g, "\n");

  it("C11 · el menú suma Escritura en un clic hacia /escritura", () => {
    const items = menuSitio.items as readonly { label: string; href: string }[];
    expect(items).toContainEqual({ label: "Escritura en un clic", href: "/escritura" });
    for (const base of [
      { label: "Inicio", href: "/" },
      { label: "Servicios", href: "/#servicios" },
      { label: "Productos", href: "/#productos" },
      { label: "Documentos IA", href: "/documentos" },
      { label: "Contacto", href: "#contacto" },
    ]) {
      expect(items).toContainEqual(base);
    }
    expect(items).toHaveLength(6);
  });

  it("C12 · la etiqueta Escritura en un clic está tal cual en el diseño", () => {
    expect(diseno).toContain("Escritura en un clic");
    const items = menuSitio.items as readonly { label: string; href: string }[];
    const etiqueta = items.find((i) => i.href === "/escritura")?.label;
    expect(etiqueta).toBe("Escritura en un clic");
    expect(diseno.includes(etiqueta ?? "\0")).toBe(true);
  });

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
    // Solo el ítem que enlaza a /escritura sale de este cotejo: su etiqueta se compara con el diseño (C12).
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

  // TBD-16 pasó a RF-66: el boletín ya va en el pie (`boletinPie`); lo demás sigue fuera.
  it("sin /seguridad y sin Términos", () => {
    const todo = JSON.stringify({ home, documentos, menuSitio, pieSitio });
    expect(todo).not.toMatch(/\/seguridad|Términos/);
  });

  it("RF-66 · C11 · los textos del boletín del pie", () => {
    expect(boletinPie, "falta `boletinPie` en src/content/sitio.ts").toBeDefined();
    expect(doc).toContain(boletinPie.titulo);
    expect(doc).toContain(boletinPie.boton);
    expect(boletinPie.titulo).toBe("Una idea de automatización para tu pyme, cada mes en tu correo.");
    expect(boletinPie.boton).toBe("Suscribirme");
    // Estos dos salen de la Respuesta RF-66 · P2 del issue, no del copy.
    expect(boletinPie.enviando).toBe("Suscribiendo…");
    expect(boletinPie.listo).toBe("Listo, quedaste inscrito. Te llega una idea al mes a tu correo.");

    // Los textos de /empezar se importan de `landing.ts`, no se copian.
    for (const ruta of ["../content/sitio.ts", "../components/BoletinPie.tsx"]) {
      const fuente = readFileSync(new URL(ruta, import.meta.url), "utf8").replace(/\r\n/g, "\n");
      expect(fuente, ruta).not.toMatch(/Quiero recibir ideas|Acepto la |Email de trabajo|Revisa los campos/);
    }
  });
});

describe("RF-66 · el boletín en el pie", () => {
  it("RF-66 · C12 · el boletín va solo en el pie del sitio", () => {
    const pie = readFileSync(new URL("../components/SiteFooter.tsx", import.meta.url), "utf8").replace(/\r\n/g, "\n");
    expect(pie.match(/<BoletinPie\b/g) ?? []).toHaveLength(1);
    const montaje = pie.indexOf("<BoletinPie");
    expect(montaje).toBeGreaterThan(pie.indexOf("esRutaDelSitio(pathname)"));
    expect(montaje).toBeLessThan(pie.lastIndexOf("return ("));
    expect(pie).toMatch(/import\s*\{[^}]*\bBoletinPie\b[^}]*\}\s*from "@\/components\/BoletinPie"/);
  });
});
