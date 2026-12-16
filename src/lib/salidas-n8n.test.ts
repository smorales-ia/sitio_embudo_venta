import * as crypto from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { verificarFirma } from "@/lib/firma";
import { firmar, mensajeBrevoSalida, peticionMeta } from "../../n8n/codigo/salidas.mjs";

// RF-44 · workflow embudo-salidas: n8n solo transporta (firma, arma el mensaje de la herramienta y confirma).
const RAIZ = new URL("../../", import.meta.url);
const leer = (ruta: string) => {
  try {
    return readFileSync(new URL(ruta, RAIZ), "utf8").replace(/\r\n/g, "\n");
  } catch {
    return ""; // aún no existe: cada criterio falla por su aserción
  }
};

const MARCA_INICIO = "// <bloque-puro salidas>";
const MARCA_FIN = "// </bloque-puro>";
const bloque = (texto: string) => {
  const i = texto.indexOf(MARCA_INICIO);
  const f = texto.indexOf(MARCA_FIN);
  expect(i).toBeGreaterThanOrEqual(0);
  expect(f).toBeGreaterThan(i);
  return texto.slice(i, f + MARCA_FIN.length);
};

const textoJson = leer("n8n/workflows/pruebas/embudo-salidas.json");
const workflow = (textoJson ? JSON.parse(textoJson) : { name: "", nodes: [] }) as {
  name: string;
  nodes: Array<{ name: string; type: string; parameters: { jsCode?: string; rule?: unknown } }>;
};
const codigoNodo = workflow.nodes.find((n) => n.type === "n8n-nodes-base.code")?.parameters.jsCode ?? "";

const AHORA = new Date("2026-12-15T13:00:00.000Z");
const SECRETO = "prueba-prueba-prueba";
const id = (n: number) => `00000000-0000-4000-8000-00000000000${n}`;

const correo = {
  id: id(1),
  destino: "correo",
  tipo: "aviso_cita",
  destinatario: "cliente.prueba@ejemplo.cl",
  nombre: "Cliente",
  asunto: "Asunto de prueba",
  html: "<p>Hola</p>",
  texto: "Hola",
  cabeceras: { "List-Unsubscribe": "<https://sitio-prueba.cl/baja?t=x>" },
  etiqueta: "aviso-cita-prospecto",
};
const social = (tipo: string, red: string) => ({
  id: id(2),
  destino: "social",
  tipo,
  red,
  objetivo: "17900000000000001",
  texto: "Te dejo el enlace",
});

describe("RF-44 · workflow embudo-salidas", () => {
  it("C20 · copia idéntica del JSON, cada 10 minutos", () => {
    expect(workflow.name).toBe("embudo-salidas");
    const disparo = workflow.nodes.find((n) => n.type === "n8n-nodes-base.scheduleTrigger");
    expect(disparo?.parameters.rule).toEqual({ interval: [{ field: "minutes", minutesInterval: 10 }] });
    expect(bloque(codigoNodo)).toBe(bloque(leer("n8n/codigo/salidas.mjs")));
    const AsyncFunction = (async () => {}).constructor as new (...args: string[]) => unknown;
    expect(() => new AsyncFunction("$env", "require", codigoNodo)).not.toThrow();
  });

  it("C21 · pide y confirma en la app firmando", () => {
    for (const trozo of ["/api/salidas/pendientes", "/api/salidas/hecha", "X-Iapro-Firma", "$env.APP_URL", "$env.N8N_HMAC_SECRET"]) {
      expect(codigoNodo).toContain(trozo);
    }
    for (const cuerpo of ["", JSON.stringify({ id: id(1), idExterno: "x" })]) {
      const firma = firmar(crypto, cuerpo, SECRETO, AHORA.getTime());
      expect(verificarFirma({ cuerpo, firma, secreto: SECRETO, ahora: AHORA })).toBe(true);
    }
  });

  it("C22 · sin secretos, sin HubSpot y sin ningún IF de negocio", () => {
    expect(codigoNodo).toContain("$env.BREVO_API_KEY");
    expect(codigoNodo).toContain("$env.META_PAGE_TOKEN");
    expect(textoJson.length).toBeGreaterThan(0);
    for (const prohibido of [
      '"credentials"',
      "n8n-nodes-base.if",
      "n8n-nodes-base.switch",
      "HUBSPOT_TOKEN",
      "hubapi",
      "up.railway.app",
      "iapro.cl/",
      "xkeysib-",
    ]) {
      expect(textoJson).not.toContain(prohibido);
    }
  });

  it("C23 · arma el mensaje de Brevo tal como lo mandó la app", () => {
    expect(mensajeBrevoSalida(correo, "hola@correo-prueba.cl", "contacto@correo-prueba.cl")).toEqual({
      sender: { name: "iapro", email: "hola@correo-prueba.cl" },
      to: [{ email: "cliente.prueba@ejemplo.cl", name: "Cliente" }],
      replyTo: { email: "contacto@correo-prueba.cl" },
      subject: "Asunto de prueba",
      htmlContent: "<p>Hola</p>",
      textContent: "Hola",
      headers: { "List-Unsubscribe": "<https://sitio-prueba.cl/baja?t=x>" },
      tags: ["aviso-cita-prospecto"],
    });
    const sinNombre = mensajeBrevoSalida({ ...correo, nombre: "" }, "hola@correo-prueba.cl", "contacto@correo-prueba.cl");
    expect(sinNombre.to).toEqual([{ email: "cliente.prueba@ejemplo.cl" }]);
    expect(mensajeBrevoSalida(correo, "hola@correo-prueba.cl").replyTo).toEqual({ email: "hola@correo-prueba.cl" });
    expect(codigoNodo).toContain("mensajeBrevoSalida(salida, $env.EMAIL_REMITENTE_MARKETING, $env.EMAIL_REMITENTE)");
  });

  it("C24 · arma la petición a la API Graph sin decidir nada", () => {
    expect(peticionMeta(social("respuesta_comentario", "instagram"))).toEqual({
      ruta: "/17900000000000001/replies",
      cuerpo: { message: "Te dejo el enlace" },
    });
    expect(peticionMeta(social("respuesta_comentario", "facebook"))).toEqual({
      ruta: "/17900000000000001/comments",
      cuerpo: { message: "Te dejo el enlace" },
    });
    expect(peticionMeta(social("dm", "instagram"))).toEqual({
      ruta: "/me/messages",
      cuerpo: {
        recipient: { id: "17900000000000001" },
        messaging_type: "RESPONSE",
        message: { text: "Te dejo el enlace" },
      },
    });
  });
});
