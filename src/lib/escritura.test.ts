import { existsSync, readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import * as contenido from "@/content/escritura";
import { gracias, landing } from "@/content/escritura";
import * as videoModulo from "@/components/escritura/VideoYoutube";
import { armarGracias } from "@/lib/escritura-gracias";
import { menuSitio } from "@/content/sitio";
import { publico } from "@/config/publico";
import { enlacePreciosEscritura, enlacePruebaEscritura, urlSaasEscritura } from "@/lib/enlaces-saas";
import { enlaceAgendar, esRutaDelSitio } from "@/lib/sitio";

const raiz = new URL("../../", import.meta.url);
const leer = (ruta: string): string => (existsSync(new URL(ruta, raiz)) ? readFileSync(new URL(ruta, raiz), "utf8") : "");

const diseno = readFileSync(new URL("docs/embudo-escritura/01-diseno-construccion.md", raiz), "utf8").replace(
  /\r\n/g,
  "\n",
);
const tramo12 = (() => {
  const desde = diseno.search(/^## 12\. Textos literales/m);
  const hasta = diseno.search(/^## 13\./m);
  return diseno.slice(desde, hasta);
})();

const pagina = leer("src/app/escritura/page.tsx");
const boton = leer("src/components/escritura/BotonPruebaEscritura.tsx");

/** Recorre los textos de un objeto de contenido; `href` son destinos, no textos. */
function textos(valor: unknown, ruta: string, salida: [string, string][] = []): [string, string][] {
  if (typeof valor === "string") salida.push([ruta, valor]);
  else if (Array.isArray(valor)) valor.forEach((v, i) => textos(v, `${ruta}[${i}]`, salida));
  else if (valor && typeof valor === "object") {
    for (const [clave, v] of Object.entries(valor)) if (clave !== "href") textos(v, `${ruta}.${clave}`, salida);
  }
  return salida;
}

describe("escritura · landing (RF-45)", () => {
  it("C1 · el tramo §12 del diseño trae «Ver el video» (botón de la fachada de gracias)", () => {
    expect(tramo12.length).toBeGreaterThan(0);
    expect(tramo12).toContain("Ver el video");
  });

  it("RF-45 · C1 · cada texto de src/content/escritura.ts está tal cual en 01-diseno-construccion.md §12", () => {
    const todos = textos({ ...contenido }, "escritura");
    expect(todos.length).toBeGreaterThanOrEqual(50);
    const faltan = todos.filter(([, t]) => !tramo12.includes(t)).map(([r, t]) => `${r}: ${t}`);
    expect(faltan).toEqual([]);
  });

  it("RF-45 · C2 · la landing trae las partes y cantidades del diseño §12.1", () => {
    expect(landing.entregables).toHaveLength(3);
    for (const e of landing.entregables) {
      expect(e.titulo).toBeTruthy();
      expect(e.texto).toBeTruthy();
      expect(e.tiempo).toBeTruthy();
    }
    expect(landing.pasos).toHaveLength(3);
    expect(landing.paraQuien).toHaveLength(3);
    expect(landing.paraQuienNo).toHaveLength(2);
    expect(landing.resguardos).toHaveLength(4);
    expect(landing.faq).toHaveLength(5);
    expect(landing.titulo).toBe("Tu escritura, con tu matriz, en menos de 5 minutos");
    expect(landing.botonDemo).toBe("Agendar una demo de 30 minutos");
    expect(landing.botonPrueba).toBe("Probar gratis 14 días");
    expect(landing.preciosTitulo).toBe("Planes desde $49.900 + IVA al mes");
  });

  it("RF-45 · C3 · el botón de la demo conserva los UTM", () => {
    expect(
      enlaceAgendar("?utm_source=fb&utm_medium=social&utm_campaign=dic&utm_content=post-1", "escritura"),
    ).toBe("/escritura/empezar?utm_source=fb&utm_medium=social&utm_campaign=dic&utm_content=post-1");
  });

  it("RF-45 · C4 · sin UTM la demo usa los del sitio y la Home no cambia", () => {
    const sitio = "/escritura/empezar?utm_source=sitio_web&utm_medium=referral&utm_content=escritura";
    expect(enlaceAgendar("", "escritura")).toBe(sitio);
    expect(enlaceAgendar("?fbclid=abc&email=a%40b.cl", "escritura")).toBe(sitio);
    expect(enlaceAgendar("", "home")).toBe("/empezar?utm_source=sitio_web&utm_medium=referral&utm_content=home");
  });

  it("RF-45 · C5 · la prueba gratis va al SaaS sin token y con los UTM", () => {
    expect(enlacePruebaEscritura("", "https://juridico.iapro.cl")).toBe(
      "https://juridico.iapro.cl/crear-cuenta?origen=embudo&utm_source=sitio_web&utm_medium=referral&utm_content=escritura",
    );
    expect(
      enlacePruebaEscritura("?utm_source=ig&utm_content=reel-1&email=a%40b.cl&l=x", "https://saas.ejemplo.cl/"),
    ).toBe("https://saas.ejemplo.cl/crear-cuenta?origen=embudo&utm_source=ig&utm_content=reel-1");
  });

  it("RF-45 · C6 · ver planes y precios va a /precios del SaaS", () => {
    expect(enlacePreciosEscritura("https://juridico.iapro.cl")).toBe("https://juridico.iapro.cl/precios");
    expect(enlacePreciosEscritura("https://saas.ejemplo.cl/")).toBe("https://saas.ejemplo.cl/precios");
  });

  it("RF-45 · C7 · la URL del SaaS sale de publico.ts y la variable pública manda", () => {
    expect(urlSaasEscritura(undefined)).toBe("https://juridico.iapro.cl");
    expect(urlSaasEscritura("  ")).toBe("https://juridico.iapro.cl");
    expect(urlSaasEscritura("https://otro.ejemplo.cl")).toBe("https://otro.ejemplo.cl");
    expect((publico as Record<string, unknown>).saasEscrituraUrl).toBe("https://juridico.iapro.cl");
    expect(leer("src/lib/enlaces-saas.ts")).toContain("process.env.NEXT_PUBLIC_SAAS_ESCRITURA_URL");
  });

  it("RF-45 · C8 · el menú del sitio suma Escritura en un clic", () => {
    const items = menuSitio.items as readonly { label: string; href: string }[];
    expect(items.map((i) => i.label)).toEqual([
      "Inicio",
      "Servicios",
      "Productos",
      "Documentos IA",
      "Escritura en un clic",
      "Contacto",
    ]);
    expect(items.find((i) => i.label === "Escritura en un clic")?.href).toBe("/escritura");
  });

  it("RF-45 · C9 · /escritura lleva el encabezado y el pie del sitio", () => {
    expect(esRutaDelSitio("/escritura")).toBe(true);
    expect(esRutaDelSitio("/escritura/")).toBe(true);
    expect(esRutaDelSitio("/empezar")).toBe(false);
  });

  it("RF-45 · C10 · metadatos propios y secciones en el orden del diseño", () => {
    expect(pagina.length).toBeGreaterThan(0);
    for (const s of ["export const metadata", "absolute", "metaTitulo", "metaDescripcion"]) {
      expect(pagina).toContain(s);
    }
    const fuente = pagina + "\n" + boton;
    const faltan = Object.keys(landing).filter((k) => !new RegExp(`\\b${k}\\b`).test(fuente));
    expect(faltan).toEqual([]);
    const orden = [
      "entregablesTitulo",
      "comoFuncionaTitulo",
      "paraQuienTitulo",
      "paraQuienNoTitulo",
      "resguardosTitulo",
      "preciosTitulo",
      "faqTitulo",
      "cierreTitulo",
    ].map((k) => pagina.indexOf(k));
    expect(orden.every((i) => i >= 0)).toBe(true);
    expect([...orden].sort((a, b) => a - b)).toEqual(orden);
  });

  it("RF-45 · C11 · los dos botones en el hero y en el cierre", () => {
    const pos = (s: string) => pagina.indexOf(s);
    const entregables = pos("entregablesTitulo");
    expect(entregables).toBeGreaterThan(-1);
    for (const s of ["<h1", "<BotonAgendar", "<BotonPruebaEscritura"]) {
      expect(pos(s)).toBeGreaterThanOrEqual(0);
      expect(pos(s)).toBeLessThan(entregables);
    }
    const cuenta = (s: string) => pagina.split(s).length - 1;
    expect(cuenta("<BotonAgendar")).toBeGreaterThanOrEqual(2);
    expect(cuenta("<BotonPruebaEscritura")).toBeGreaterThanOrEqual(2);
    const cierre = pos("cierreTitulo");
    expect(cierre).toBeGreaterThan(-1);
    expect(pagina.indexOf("<BotonAgendar", cierre)).toBeGreaterThan(-1);
    expect(pagina.indexOf("<BotonPruebaEscritura", cierre)).toBeGreaterThan(-1);
    expect(pagina).not.toContain('pagina="home"');
    expect(pagina).not.toContain('pagina="documentos"');
    expect(cuenta('pagina="escritura"')).toBe(cuenta("<BotonAgendar"));
    expect(pagina.indexOf("enlacePreciosEscritura(")).toBeGreaterThan(pos("preciosTitulo"));
  });

  it("RF-45 · C12 · sin IA que redacta, sin proveedores y sin textos propios", () => {
    expect(pagina.length).toBeGreaterThan(0);
    expect(boton.length).toBeGreaterThan(0);
    const propios = /(?<!=)>\s*[A-Za-zÁÉÍÓÚÑáéíóúñ¿][^<>{}]*</;
    const proveedores = /OpenAI|ChatGPT|GPT|Claude|Anthropic|Gemini|Copilot|Llama|Mistral|DeepSeek/;
    const todos = textos({ ...contenido }, "escritura").map(([, t]) => t);
    for (const t of [...todos, pagina, boton]) {
      expect(t).not.toMatch(/IA que redacta/i);
      expect(t).not.toMatch(proveedores);
    }
    expect(pagina).not.toMatch(propios);
    expect(boton).not.toMatch(propios);
  });
});

describe("escritura · gracias (RF-49)", () => {
  const paso1 = "Revisa tu correo: ahí está la invitación con el enlace de la videollamada.";
  const paso2 =
    "Ten a mano una operación tuya: la ODE, la hoja resumen y la resolución. Si quieres, también tu matriz en Word.";
  const paso3 = "Mientras tanto, mira cómo funciona en 3 minutos.";
  const saas = "https://saas.ejemplo.cl";

  it("C3 · los textos de gracias están tal cual en el diseño", () => {
    expect(gracias.titulo).toBe("Listo, tu demo está agendada");
    expect([...gracias.pasos]).toEqual([paso1, paso2, paso3]);
    expect(gracias.videoTitulo).toBe("Cómo funciona");
    expect(gracias.videoBoton).toBe("Ver el video");
    expect(gracias.boton).toBe("Probar gratis 14 días mientras esperas");
    const todos = textos(gracias, "gracias");
    expect(todos.length).toBe(8);
    const faltan = todos.filter(([, t]) => !diseno.includes(t)).map(([r, t]) => `${r}: ${t}`);
    expect(faltan).toEqual([]);
  });

  it("C4 · gracias sin ID de video no muestra la sección", () => {
    for (const videoId of [undefined, "abc", "abc def ghij"]) {
      const g = armarGracias({ videoId, saasUrl: saas });
      expect(g.video).toBeNull();
      expect([...g.pasos]).toEqual([paso1, paso2]);
    }
  });

  it("C5 · con ID válido aparece la sección Cómo funciona", () => {
    const g = armarGracias({ videoId: "abcdefghijk", saasUrl: saas });
    expect([...g.pasos]).toEqual([paso1, paso2, paso3]);
    expect(g.video?.titulo).toBe("Cómo funciona");
    expect(g.video?.boton).toBe("Ver el video");
    expect(g.video?.embed.startsWith("https://www.youtube-nocookie.com/embed/abcdefghijk")).toBe(true);
  });

  it("C6 · el botón de prueba va a la URL del SaaS", () => {
    const g = armarGracias({ videoId: undefined, saasUrl: saas });
    expect(g.prueba).toEqual({ texto: "Probar gratis 14 días mientras esperas", href: saas });
    expect(g.prueba?.href).not.toMatch(/@|email/i);
  });

  it("C7 · sin URL del SaaS no hay botón de prueba", () => {
    for (const saasUrl of [undefined, ""]) {
      expect(armarGracias({ videoId: "abcdefghijk", saasUrl }).prueba).toBeNull();
    }
  });

  it("C8 · antes del clic la fachada no carga YouTube", () => {
    const VideoYoutube = (videoModulo as Record<string, unknown>).default ?? (videoModulo as Record<string, unknown>).VideoYoutube;
    const html = renderToStaticMarkup(
      createElement(VideoYoutube as never, { id: "abcdefghijk", titulo: "Cómo funciona", boton: "Ver el video" }),
    );
    expect(html).toContain("Ver el video");
    expect(html).not.toContain("<iframe");
    expect(html).not.toMatch(/youtube/i);
    expect(html).not.toContain("ytimg");
  });
});
