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
import nextConfig from "../../next.config";

const raiz = new URL("../../", import.meta.url);
const leer = (ruta: string): string => (existsSync(new URL(ruta, raiz)) ? readFileSync(new URL(ruta, raiz), "utf8").replace(/\r\n/g, "\n") : "");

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
    // `videos` queda fuera: su fuente es 04-prompts-v0.md §5 (Spec RF-56), lo prueba «RF-56 · C1».
    const delDiseno = Object.fromEntries(Object.entries(contenido).filter(([k]) => k !== "videos"));
    const todos = textos(delDiseno, "escritura");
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
    expect(g.prueba).toEqual({
      texto: "Probar gratis 14 días mientras esperas",
      href: `${saas}/crear-cuenta?origen=embudo&utm_source=sitio_web&utm_medium=referral&utm_content=escritura-gracias`,
    });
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

describe("escritura · página de videos (RF-56, RN-22)", () => {
  interface Tarjeta {
    id: string;
    titulo: string;
    queVes: string;
    duracion: string;
    boton: string;
    miniatura: string;
  }
  interface ModuloVideos {
    armarVideos: (ids: { idComoFunciona?: string; idComoHacer?: string }) => {
      titulo: string;
      texto: string;
      tarjetas: Tarjeta[];
    };
    enlacesVideos: (search: string, base?: string) => { demo: string; prueba: string };
  }
  interface TextosVideos {
    titulo: string;
    texto: string;
    boton: string;
    videos: readonly { titulo: string; queVes: string; duracion: string }[];
  }

  /** El módulo se carga dentro de cada caso: mientras no exista, fallan estos casos y no el archivo entero. */
  const cargarVideos = async (): Promise<ModuloVideos> => {
    expect(leer("src/lib/escritura-videos.ts"), "falta src/lib/escritura-videos.ts").not.toBe("");
    const ruta = "./escritura-videos";
    return (await import(/* @vite-ignore */ ruta)) as ModuloVideos;
  };
  const textosVideos = (): TextosVideos => {
    const v = (contenido as Record<string, unknown>).videos as TextosVideos | undefined;
    expect(v, "falta el objeto videos en src/content/escritura.ts").toBeDefined();
    return v as TextosVideos;
  };

  const paginaVideos = leer("src/app/escritura/videos/page.tsx");
  const botones = leer("src/components/escritura/BotonesVideos.tsx");
  /** Opcional (Spec §4): vacío si la tarjeta vive dentro de la página. */
  const tarjetaVideo = leer("src/components/escritura/TarjetaVideo.tsx");

  const saas = "https://saas.ejemplo.cl";
  const idUno = "abcdefghijk";
  const idDos = "ABCDEFGHIJ_";
  const tituloUno = "Cómo funciona Escritura en un clic";
  const tituloDos = "Cómo hacer una escritura, de principio a fin";

  const fachada = (props: Record<string, string>): string =>
    renderToStaticMarkup(
      createElement(videoModulo.VideoYoutube as never, {
        id: idUno,
        titulo: tituloUno,
        boton: "Ver el video",
        ...props,
      }),
    );
  const miniaturaUno = `https://i.ytimg.com/vi/${idUno}/hqdefault.jpg`;

  it("RF-56 · C1 · los textos de videos están tal cual en 04-prompts-v0.md §5", () => {
    const prompts = leer("docs/embudo-escritura/04-prompts-v0.md").replace(/\r\n/g, "\n");
    const tramo5 = prompts.slice(prompts.search(/^## 5\. /m), prompts.search(/^## 6\. /m));
    const tramo10 = diseno.slice(diseno.search(/^## 10\. /m), diseno.search(/^## 11\. /m));
    expect(tramo5.length).toBeGreaterThan(0);
    expect(tramo10.length).toBeGreaterThan(0);

    const v = textosVideos();
    expect(v.titulo).toBe("Mira Escritura en un clic funcionando");
    expect(v.texto).toBe("Dos videos con la pantalla real del sistema. Sin registro.");
    expect(v.boton).toBe("Ver el video");
    expect(v.videos).toHaveLength(2);
    expect(v.videos.map((x) => x.titulo)).toEqual([tituloUno, tituloDos]);
    expect(v.videos.map((x) => x.duracion)).toEqual(["3 minutos", "7 minutos"]);
    const queVes = [...tramo5.matchAll(/queVes «([^»]+)»/g)].map((m) => m[1]);
    expect(queVes).toHaveLength(2);
    expect(v.videos.map((x) => x.queVes)).toEqual(queVes);
    const faltan = textos(v, "videos")
      .filter(([, t]) => !tramo5.includes(t) && !tramo10.includes(t))
      .map(([r, t]) => `${r}: ${t}`);
    expect(faltan).toEqual([]);
  });

  it("RF-56 · C2 · los IDs salen de publico.ts y la variable pública manda", () => {
    const valores = publico as Record<string, unknown>;
    expect(valores.videoComoHacerEscrituraYoutubeId).toBe("");
    expect(valores.videoComoFuncionaYoutubeId).toBe("");
    expect(paginaVideos).toContain("process.env.NEXT_PUBLIC_VIDEO_COMO_FUNCIONA_YOUTUBE_ID");
    expect(paginaVideos).toContain("process.env.NEXT_PUBLIC_VIDEO_COMO_HACER_ESCRITURA_YOUTUBE_ID");
    expect(paginaVideos).toContain("valorPublico");
  });

  it("RF-56 · C3 · sin IDs no hay iframes ni miniaturas", async () => {
    const { armarVideos } = await cargarVideos();
    const v = textosVideos();
    for (const ids of [
      { idComoFunciona: undefined, idComoHacer: undefined },
      { idComoFunciona: "", idComoHacer: "  " },
      { idComoFunciona: "abc", idComoHacer: "abc def ghij" },
    ]) {
      const r = armarVideos(ids);
      expect(r.tarjetas).toEqual([]);
      expect(r.titulo).toBe(v.titulo);
      expect(r.texto).toBe(v.texto);
    }
  });

  it("RF-56 · C4 · con un ID aparece una tarjeta", async () => {
    const { armarVideos } = await cargarVideos();
    const v = textosVideos();
    const uno = armarVideos({ idComoFunciona: idUno }).tarjetas;
    expect(uno).toHaveLength(1);
    expect(uno[0]).toMatchObject({
      id: idUno,
      titulo: tituloUno,
      queVes: v.videos[0].queVes,
      duracion: "3 minutos",
      boton: "Ver el video",
      miniatura: miniaturaUno,
    });
    const dos = armarVideos({ idComoHacer: idDos }).tarjetas;
    expect(dos).toHaveLength(1);
    expect(dos[0]).toMatchObject({
      id: idDos,
      titulo: tituloDos,
      duracion: "7 minutos",
      miniatura: `https://i.ytimg.com/vi/${idDos}/hqdefault.jpg`,
    });
  });

  it("RF-56 · C5 · con los dos IDs aparecen las dos tarjetas en orden", async () => {
    const { armarVideos } = await cargarVideos();
    const { tarjetas } = armarVideos({ idComoFunciona: idUno, idComoHacer: idDos });
    expect(tarjetas.map((t) => [t.id, t.titulo])).toEqual([
      [idUno, tituloUno],
      [idDos, tituloDos],
    ]);
  });

  it("RF-56 · C6 · con miniatura, antes del clic solo hay la imagen y el botón", () => {
    const html = fachada({ miniatura: miniaturaUno });
    expect(html).toContain("<img");
    expect(html).toContain(`src="${miniaturaUno}"`);
    expect(html).toContain('alt=""');
    expect(html).toContain("Ver el video");
    expect(html).not.toContain("<iframe");
    expect(html).not.toMatch(/youtube/i);
    expect(html).not.toMatch(/google/i);
  });

  it("RF-56 · C7 · sin miniatura la fachada y /escritura/gracias no cambian", () => {
    const sin = fachada({});
    expect(sin).toContain("Ver el video");
    expect(sin).not.toContain("<img");
    expect(sin).not.toContain("ytimg");
    const gemelo = fachada({ miniatura: miniaturaUno });
    expect(gemelo).toContain("<img");
    const paginaGracias = leer("src/app/escritura/gracias/page.tsx");
    expect(paginaGracias).toContain("<VideoYoutube");
    expect(paginaGracias).not.toContain("miniatura");
  });

  it("RF-56 · C8 · el iframe es de youtube-nocookie y solo tras el clic", () => {
    const fuente = leer("src/components/escritura/VideoYoutube.tsx");
    const rama = fuente.indexOf("if (abierto) {");
    expect(rama).toBeGreaterThan(-1);
    expect(fuente.split("<iframe").length - 1).toBe(1);
    const src = fuente.indexOf("src={urlEmbedYoutube(id)}");
    expect(src).toBeGreaterThan(rama);
    // Dentro de la rama `abierto`: antes del cierre de ese `if`.
    expect(src).toBeLessThan(fuente.indexOf("\n  }\n", rama));
    expect(fuente.indexOf("<iframe")).toBeGreaterThan(rama);
  });

  it("RF-56 · C9 · los dos botones llevan utm_content=videos sobre el de la visita", async () => {
    const { enlacesVideos } = await cargarVideos();
    const visita = "?utm_source=google&utm_medium=cpc&utm_campaign=escritura&utm_content=anuncio-1";
    expect(enlacesVideos(visita, saas)).toEqual({
      demo: "/escritura/empezar?utm_source=google&utm_medium=cpc&utm_campaign=escritura&utm_content=videos",
      prueba:
        "https://saas.ejemplo.cl/crear-cuenta?origen=embudo&utm_source=google&utm_medium=cpc&utm_campaign=escritura&utm_content=videos",
    });
  });

  it("RF-56 · C10 · sin UTM los botones usan los del sitio y nunca un dato personal", async () => {
    const { enlacesVideos } = await cargarVideos();
    for (const search of ["", "?fbclid=abc&email=a%40b.cl"]) {
      const enlaces = enlacesVideos(search, saas);
      expect(enlaces).toEqual({
        demo: "/escritura/empezar?utm_source=sitio_web&utm_medium=referral&utm_content=videos",
        prueba:
          "https://saas.ejemplo.cl/crear-cuenta?origen=embudo&utm_source=sitio_web&utm_medium=referral&utm_content=videos",
      });
      for (const href of [enlaces.demo, enlaces.prueba]) {
        expect(href).not.toMatch(/email|fbclid|@|%40|[?&]l=/);
      }
    }
  });

  it("RF-56 · C11 · la página: un h1, tarjetas y al final los dos botones, sin textos propios", () => {
    expect(paginaVideos, "falta src/app/escritura/videos/page.tsx").not.toBe("");
    expect(botones, "falta src/components/escritura/BotonesVideos.tsx").not.toBe("");
    expect(paginaVideos.split("<h1").length - 1).toBe(1);
    const orden = ["videos.titulo", "videos.texto", "armarVideos(", "<BotonesVideos"].map((s) =>
      paginaVideos.indexOf(s),
    );
    expect(orden.every((i) => i >= 0)).toBe(true);
    expect([...orden].sort((a, b) => a - b)).toEqual(orden);

    const tarjetas = paginaVideos + "\n" + tarjetaVideo;
    for (const s of ["<VideoYoutube", "miniatura", "queVes", "duracion"]) expect(tarjetas).toContain(s);

    expect(botones).toContain('"use client"');
    for (const s of ["landing.botonDemo", "landing.botonPrueba", "enlacesVideos(", "window.location.search"]) {
      expect(botones).toContain(s);
    }
    const propios = /(?<!=)>\s*[A-Za-zÁÉÍÓÚÑáéíóúñ¿][^<>{}]*</;
    for (const fuente of [paginaVideos, botones, tarjetaVideo]) expect(fuente).not.toMatch(propios);
  });

  it("RF-56 · C12 · metadatos propios con og:image", () => {
    for (const s of ["export const metadata", "videos.titulo", "videos.texto", "openGraph", "iapro-logo.png"]) {
      expect(paginaVideos).toContain(s);
    }
    expect(existsSync(new URL("public/iapro-logo.png", raiz))).toBe(true);
  });

  it("RF-56 · C13 · RN-22 · la página no carga nada de Google antes del clic", () => {
    expect(paginaVideos, "falta src/app/escritura/videos/page.tsx").not.toBe("");
    expect(botones, "falta src/components/escritura/BotonesVideos.tsx").not.toBe("");
    const prohibido = /<script|<iframe|next\/script|google|gtag|youtube\.com|youtube-nocookie/i;
    for (const fuente of [paginaVideos, botones, tarjetaVideo]) {
      expect(fuente).not.toMatch(prohibido);
      expect(fuente).not.toContain("iapro_consent");
    }
  });

  it("RF-56 · C14 · con la página creada se retira el desvío provisorio y las demás reglas siguen", async () => {
    expect(paginaVideos, "falta src/app/escritura/videos/page.tsx").not.toBe("");
    const reglas = (await nextConfig.redirects?.()) ?? [];
    expect(reglas.map((r) => [r.source, r.destination])).toEqual([
      ["/about/:resto*", "/"],
      ["/services/:resto*", "/"],
      ["/contact/:resto*", "/"],
      ["/blog/:resto*", "/"],
      ["/abogados/:resto*", "/documentos"],
      ["/ig", "/empezar?utm_source=ig_bio&utm_medium=social"],
    ]);
  });

  it("RF-56 · C15 · /escritura/videos usa el encabezado mínimo del embudo", () => {
    expect(esRutaDelSitio("/escritura/videos")).toBe(false);
    expect(esRutaDelSitio("/escritura/videos/")).toBe(false);
    expect(esRutaDelSitio("/escritura")).toBe(true);
  });
});
