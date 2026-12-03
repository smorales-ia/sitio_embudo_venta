import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import nextConfig from "../../next.config";
import { portada } from "@/content/landing";
import { enlaceDiagnostico } from "@/lib/portada";

describe("portada · enlace al diagnóstico (RF-01)", () => {
  it("conserva los UTM con que llega la visita", () => {
    expect(enlaceDiagnostico("?utm_source=fb&utm_medium=social&utm_campaign=dic&utm_content=post-1")).toBe(
      "/empezar?utm_source=fb&utm_medium=social&utm_campaign=dic&utm_content=post-1",
    );
  });

  it("sin UTM en la visita usa los del banner del sitio web", () => {
    expect(enlaceDiagnostico("")).toBe("/empezar?utm_source=sitio_web&utm_medium=referral&utm_content=banner");
  });

  it("solo pasan los utm_*: otros parámetros de la URL no llegan a /empezar", () => {
    expect(enlaceDiagnostico("?utm_source=ig&fbclid=abc&email=a%40b.cl")).toBe("/empezar?utm_source=ig");
    expect(enlaceDiagnostico("?fbclid=abc")).toBe(
      "/empezar?utm_source=sitio_web&utm_medium=referral&utm_content=banner",
    );
  });

  it("codifica los valores para que no rompan la URL", () => {
    expect(enlaceDiagnostico("?utm_campaign=a%26b%20c")).toBe("/empezar?utm_campaign=a%26b+c");
  });
});

describe("portada · redirecciones de next.config.ts", () => {
  it("/ ya no redirige y /ig sigue llevando a /empezar con los UTM de la bio", async () => {
    const reglas = (await nextConfig.redirects?.()) ?? [];
    expect(reglas.find((r) => r.source === "/")).toBeUndefined();
    expect(reglas).toContainEqual({
      source: "/ig",
      destination: "/empezar?utm_source=ig_bio&utm_medium=social",
      permanent: false,
    });
  });
});

describe("portada · textos literales del banner", () => {
  it("cada texto sale tal cual del «Banner en la portada» de perfil-instagram.md", () => {
    const doc = readFileSync(new URL("../../docs/contenido/perfil-instagram.md", import.meta.url), "utf8");
    const bloque = doc.split("**Banner en la portada**")[1]?.split("```")[1] ?? "";
    expect(bloque).toContain(`Título: ${portada.titulo}`);
    expect(bloque).toContain(`Texto: ${portada.texto}`);
    expect(bloque).toContain(`Botón: ${portada.boton}`);
    expect(bloque).toContain(`Línea chica: ${portada.lineaChica}`);
  });
});
