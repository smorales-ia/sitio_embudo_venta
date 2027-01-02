import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BoletinPie, BoletinPieVista } from "@/components/BoletinPie";
import { boletinSchema, leadDelBoletin, suscribirBoletin } from "@/lib/boletin";
import { erroresPorCampo, leadSchema } from "@/lib/lead";

// RF-66 · el alta del boletín desde el pie del sitio: validación, envío y lo que se ve. Sin red y datos inventados.
//
// Contrato que fijan estas pruebas (la spec no da las firmas):
// - `suscribirBoletin(formulario, trampa, enviar = enviarLead)` → `{ estado: "inicial" | "listo", errores? }`.
// - `BoletinPieVista` se puede pintar solo con `{ estado, errores }`; el resto de sus props es opcional.
type Formulario = { email: string; aceptaPrivacidad: boolean; consentimientoMarketing: boolean };
type Resultado = { estado: string; errores?: Record<string, string> };
const suscribir = suscribirBoletin as unknown as (
  formulario: Formulario,
  trampa: string,
  enviar?: (lead: unknown, trampa?: string) => Promise<void>,
) => Promise<Resultado>;

const F = "2027-02-01T12:59:00.000Z";
const ALTA = {
  email: "pedro@ejemplo.cl",
  paso: "contacto",
  aceptaPrivacidad: true,
  consentimientoMarketing: true,
  fechaConsentimiento: F,
  calificacion: "no_es_para_ti",
  correoSecuencia: "s4",
};

const INVALIDO: Formulario = { email: "pedro@", aceptaPrivacidad: false, consentimientoMarketing: false };
const VALIDO: Formulario = { email: " Pedro@Ejemplo.cl ", aceptaPrivacidad: true, consentimientoMarketing: true };

const ERROR_EMAIL = "Escribe un email válido, por ejemplo nombre@tuempresa.cl.";
const ERROR_PRIVACIDAD = "Para continuar debes aceptar la política de privacidad.";
const RESUMEN = "Revisa los campos marcados para continuar.";
const LISTO = "Listo, quedaste inscrito. Te llega una idea al mes a tu correo.";

function erroresDe(formulario: Formulario): Record<string, string> {
  const r = boletinSchema.safeParse(formulario);
  expect(r.success).toBe(false);
  return r.success ? {} : erroresPorCampo(r.error);
}

const vista = (estado: string, errores: Record<string, string> = {}) =>
  renderToStaticMarkup(createElement(BoletinPieVista as never, { estado, errores }));

const casillas = (html: string) => (html.match(/<input[^>]*>/g) ?? []).filter((i) => i.includes('type="checkbox"'));
const botones = (html: string) => html.match(/<button[^>]*>[\s\S]*?<\/button>/g) ?? [];

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("RF-66 · boletín del pie", () => {
  it("RF-66 · C7 · el formulario pide email, privacidad y marketing", () => {
    const errores = erroresDe(INVALIDO);
    expect(errores.email).toBe(ERROR_EMAIL);
    expect(errores.aceptaPrivacidad).toBe(ERROR_PRIVACIDAD);
    expect(errores).toHaveProperty("consentimientoMarketing");

    const valido = boletinSchema.safeParse(VALIDO);
    expect(valido.success).toBe(true);
    const lead = leadDelBoletin(valido.data!, F);
    expect(lead).toStrictEqual(ALTA);
    const aceptado = leadSchema.safeParse(lead);
    expect(aceptado.success).toBe(true);
    expect(aceptado.data).toMatchObject({ correoSecuencia: "s4" });
  });

  it("RF-66 · C8 · el envío no deja a la persona esperando", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(F));
    const enviar = vi.fn(async (_lead: unknown, _trampa?: string) => {});

    const malo = await suscribir(INVALIDO, "", enviar);
    expect(enviar).not.toHaveBeenCalled();
    expect(malo.estado).toBe("inicial");
    expect(malo.errores).toEqual(erroresDe(INVALIDO));

    const bueno = await suscribir(VALIDO, "x", enviar);
    expect(enviar).toHaveBeenCalledTimes(1);
    expect(enviar.mock.calls[0]).toStrictEqual([ALTA, "x"]);
    expect(bueno.estado).toBe("listo");

    const sinRed = vi.fn<typeof fetch>(async () => {
      throw new TypeError("Failed to fetch");
    });
    vi.stubGlobal("fetch", sinRed);
    const resultado = await suscribir(VALIDO, "");
    expect(sinRed).toHaveBeenCalledTimes(1);
    expect(sinRed.mock.calls[0][0]).toBe("/api/lead");
    expect(String(sinRed.mock.calls[0][1]?.body)).toContain('"correoSecuencia":"s4"');
    expect(resultado.estado).toBe("listo");
  });

  it("RF-66 · C9 · el formulario del pie con los textos de /empezar", () => {
    const html = renderToStaticMarkup(createElement(BoletinPie as never));
    for (const texto of [
      "Una idea de automatización para tu pyme, cada mes en tu correo.",
      "Email de trabajo",
      'placeholder="nombre@tuempresa.cl"',
      'type="email"',
      "Acepto la ",
      "Quiero recibir ideas y casos de automatización por email.",
    ]) {
      expect(html).toContain(texto);
    }
    expect(html).toMatch(/<a[^>]*href="\/legal\/privacidad"[^>]*>[^<]*política de privacidad/);
    expect(casillas(html)).toHaveLength(2);
    for (const casilla of casillas(html)) expect(casilla).not.toMatch(/\schecked(=|\s|\/|>)/);
    expect(html).toMatch(/<input[^>]*name="website"/);
    expect(botones(html).filter((b) => b.includes(">Suscribirme<"))).toHaveLength(1);
    expect(html).not.toContain('type="tel"');
    expect(html).not.toContain("Nombre");
    expect(html).not.toContain("Empresa");
  });

  it("RF-66 · C10 · enviando, listo y errores", () => {
    const enviando = vista("enviando");
    const boton = botones(enviando).find((b) => b.includes("Suscribiendo…"));
    expect(boton).toMatch(/<button[^>]*\sdisabled=""/);
    expect(enviando).not.toContain("Suscribirme");

    const listo = vista("listo");
    expect(listo).toContain(LISTO);
    expect(botones(listo).filter((b) => b.includes("Suscribirme"))).toEqual([]);

    const conErrores = vista("inicial", erroresDe(INVALIDO));
    for (const texto of [RESUMEN, ERROR_EMAIL, ERROR_PRIVACIDAD]) expect(conErrores).toContain(texto);
    expect(casillas(conErrores).filter((c) => c.includes('aria-invalid="true"'))).toHaveLength(2);

    // Solo la de marketing sin marcar: es ella la que queda inválida, y se ve el resumen (supuesto S6).
    const soloMarketing = vista("inicial", { consentimientoMarketing: RESUMEN });
    expect(soloMarketing).toContain(RESUMEN);
    expect(casillas(soloMarketing).filter((c) => c.includes('aria-invalid="true"'))).toHaveLength(1);
    expect(casillas(vista("inicial")).filter((c) => c.includes('aria-invalid="true"'))).toEqual([]);
  });
});
