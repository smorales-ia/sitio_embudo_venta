import { randomBytes } from "node:crypto";
import { afterEach, describe, expect, it, vi } from "vitest";
import { descarte, gracias } from "@/content/escritura";
import { firmarToken, leerToken, USOS_TOKEN } from "@/lib/email/token";
import { enlaceEntradaSaas, enlacePruebaEscritura } from "@/lib/enlaces-saas";
import { armarGracias } from "@/lib/escritura-gracias";
import { descarteEscritura } from "@/lib/ofertas/escritura";

// RF-54 · enlace de entrada al SaaS de la oferta `escritura`. Lógica pura: sin red; el secreto y los datos son
// inventados.
const SECRETO = randomBytes(24).toString("hex");
const UUID = "11111111-1111-4111-8111-111111111111";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("RF-54 · enlace de entrada al SaaS", () => {
  it("C1 · lleva token y UTM, nunca el email", () => {
    const token = firmarToken(UUID, "saas", SECRETO);
    const utm = { source: "email", medium: "se", campaign: "secuencia-se", content: "se-e3" };

    const href = enlaceEntradaSaas({ utm, token }, "https://saas.ejemplo.cl/");

    expect(href).toBe(
      `https://saas.ejemplo.cl/crear-cuenta?origen=embudo&l=${token}&utm_source=email&utm_medium=se&utm_campaign=secuencia-se&utm_content=se-e3`,
    );
    const params = new URL(href).searchParams;
    for (const p of ["email", "nombre", "telefono"]) expect(params.has(p)).toBe(false);
  });

  it("C2 · nunca el email: un token sin forma de token no entra", () => {
    const utm = { source: "email", content: "se-e3" };
    const base = "https://saas.ejemplo.cl";
    const sinL = "https://saas.ejemplo.cl/crear-cuenta?origen=embudo&utm_source=email&utm_content=se-e3";
    const invalidos = [
      "ana.prueba@ejemplo.cl",
      "ana.prueba@ejemplo.cl.abcdefghijklmnop",
      "Ana Prueba",
      "123",
      `${UUID}.corta`,
    ];

    for (const token of invalidos) {
      const href = enlaceEntradaSaas({ utm, token }, base);
      expect(href, token).toBe(sinL);
      for (const dato of ["@", "%40", "ana.prueba", "Ana"]) expect(href).not.toContain(dato);
    }

    // Gemelos de presencia: las dos formas de id que acepta `leerToken` sí entran.
    for (const id of [UUID, "123"]) {
      const valido = firmarToken(id, "saas", SECRETO);
      expect(new URL(enlaceEntradaSaas({ utm, token: valido }, base)).searchParams.get("l")).toBe(valido);
    }
  });

  it("C3 · sin lead no lleva l", () => {
    const utm = { source: "sitio_web", medium: "referral", content: "escritura" };
    const base = "https://juridico.iapro.cl";

    for (const token of [undefined, null, ""]) {
      expect(enlaceEntradaSaas({ utm, token }, base)).toBe(
        "https://juridico.iapro.cl/crear-cuenta?origen=embudo&utm_source=sitio_web&utm_medium=referral&utm_content=escritura",
      );
      expect(enlaceEntradaSaas({ utm: null, token }, base)).toBe("https://juridico.iapro.cl/crear-cuenta?origen=embudo");
    }
    expect(enlacePruebaEscritura("?utm_source=ig&utm_content=reel-1&l=x", "https://saas.ejemplo.cl/")).toBe(
      "https://saas.ejemplo.cl/crear-cuenta?origen=embudo&utm_source=ig&utm_content=reel-1",
    );
  });

  it("C4 · el token se verifica con el propósito saas y no con el de agendar", () => {
    expect(USOS_TOKEN).toEqual(["agendar", "baja", "saas", "asistencia"]);
    const t = firmarToken(UUID, "saas", SECRETO);
    expect(leerToken(t, "saas", SECRETO)).toBe(UUID);
    expect(leerToken(t, "agendar", SECRETO)).toBeNull();
    expect(leerToken(t, "baja", SECRETO)).toBeNull();
    expect(leerToken(firmarToken(UUID, "agendar", SECRETO), "saas", SECRETO)).toBeNull();
    expect(leerToken(t, "saas", "otro-secreto-de-prueba")).toBeNull();
  });

  it("C8 · el descarte va al enlace de entrada con utm_content=escritura-descarte", async () => {
    const query = "/crear-cuenta?origen=embudo&utm_source=sitio_web&utm_medium=referral&utm_content=escritura-descarte";

    for (const saasUrl of ["https://saas.ejemplo.cl", "https://saas.ejemplo.cl/"]) {
      const d = descarteEscritura("no_es_momento", saasUrl);
      expect(d).toEqual({ ...descarte.noEsMomento, href: `https://saas.ejemplo.cl${query}` });
      expect(new URL(d.href).searchParams.has("l")).toBe(false);
      expect(descarteEscritura("no_es_para_ti", saasUrl).href).toBe("/escritura/videos");
    }

    vi.stubEnv("NEXT_PUBLIC_SAAS_ESCRITURA_URL", "");
    vi.resetModules();
    const { flujoDe } = await import("@/lib/embudo");
    expect(flujoDe("escritura").descarte.noEsMomento.href).toBe(`https://juridico.iapro.cl${query}`);
  });

  it("C9 · gracias va al enlace de entrada con utm_content=escritura-gracias", () => {
    for (const videoId of [undefined, "abcdefghijk"]) {
      for (const saasUrl of ["https://saas.ejemplo.cl", "https://saas.ejemplo.cl/"]) {
        const { prueba } = armarGracias({ videoId, saasUrl });
        expect(prueba).toEqual({
          texto: gracias.boton,
          href: "https://saas.ejemplo.cl/crear-cuenta?origen=embudo&utm_source=sitio_web&utm_medium=referral&utm_content=escritura-gracias",
        });
        expect(prueba?.texto).toBe("Probar gratis 14 días mientras esperas");
        expect(new URL(prueba!.href).searchParams.has("l")).toBe(false);
      }
      for (const saasUrl of [undefined, ""]) {
        expect(armarGracias({ videoId, saasUrl }).prueba).toBeNull();
      }
    }
  });
});

describe("RN-21 · el SaaS no recibe del embudo datos personales", () => {
  it("RN-21 · C1 · nunca el email", () => {
    const token = firmarToken(UUID, "saas", SECRETO);
    const base = "https://saas.ejemplo.cl";
    const visita =
      "?utm_source=ig&utm_content=reel-1&email=ana%40empresa-prueba.cl&nombre=Ana%20Prueba&telefono=%2B56911111111";
    const conLead = enlaceEntradaSaas(
      { utm: { source: "email", medium: "se", campaign: "secuencia-se", content: "se-e3" }, token },
      base,
    );
    const sinLead = enlaceEntradaSaas(
      { utm: { source: "sitio_web", medium: "referral", content: "escritura-gracias" }, token: null },
      base,
    );
    const anonimo = enlacePruebaEscritura(visita, base);
    const permitidas = ["origen", "l", "utm_source", "utm_medium", "utm_campaign", "utm_content"];

    for (const href of [conLead, sinLead, anonimo]) {
      expect(href).not.toContain("@");
      expect(href).not.toContain("%40");
      const params = [...new URL(href).searchParams];
      expect(params.length).toBeGreaterThan(1);
      for (const [clave, valor] of params) {
        expect(permitidas).toContain(clave);
        if (clave !== "l") expect(valor).not.toMatch(/ana|Ana|Prueba|911111111/);
      }
    }
    expect(new URL(conLead).searchParams.get("l")).toMatch(
      /^11111111-1111-4111-8111-111111111111\.[A-Za-z0-9_-]+$/,
    );
    for (const href of [sinLead, anonimo]) expect(new URL(href).searchParams.has("l")).toBe(false);
  });
});
