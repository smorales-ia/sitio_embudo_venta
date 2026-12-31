import * as crypto from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { verificarFirma } from "@/lib/firma";
import { firmar, mensajeBrevo } from "../../../n8n/codigo/email-envios.mjs";

const RAIZ = new URL("../../../", import.meta.url);
const leer = (ruta: string) => readFileSync(new URL(ruta, RAIZ), "utf8").replace(/\r\n/g, "\n");

const MARCA_INICIO = "// <bloque-puro email-envios>";
const MARCA_FIN = "// </bloque-puro>";
const bloque = (texto: string) => {
  const i = texto.indexOf(MARCA_INICIO);
  const f = texto.indexOf(MARCA_FIN);
  expect(i).toBeGreaterThanOrEqual(0);
  expect(f).toBeGreaterThan(i);
  return texto.slice(i, f + MARCA_FIN.length);
};

const workflow = JSON.parse(leer("n8n/workflows/pruebas/embudo-email-envios.json")) as {
  name: string;
  nodes: Array<{ name: string; type: string; parameters: { jsCode?: string } }>;
};
const codigoNodo = workflow.nodes.find((n) => n.type === "n8n-nodes-base.code")?.parameters.jsCode ?? "";

describe("RF-39 · workflow embudo-email-envios", () => {
  it("el nodo Code trae una copia idéntica del bloque puro", () => {
    expect(bloque(codigoNodo)).toBe(bloque(leer("n8n/codigo/email-envios.mjs")));
  });

  it("el código completo del nodo compila (n8n lo corre como función async con $env y require)", () => {
    const AsyncFunction = (async () => {}).constructor as new (...args: string[]) => unknown;
    expect(() => new AsyncFunction("$env", "require", codigoNodo)).not.toThrow();
  });

  it("la firma de n8n la acepta la app", () => {
    const ahora = new Date("2026-12-01T14:00:00Z");
    const cuerpo = JSON.stringify({ email: "ana@empresa-prueba.cl", correo: "s1-e1" });
    const f = firmar(crypto, cuerpo, "prueba-prueba-prueba", ahora.getTime());
    expect(verificarFirma({ cuerpo, firma: f, secreto: "prueba-prueba-prueba", ahora })).toBe(true);
    expect(verificarFirma({ cuerpo: "", firma: firmar(crypto, "", "prueba-prueba-prueba", ahora.getTime()), secreto: "prueba-prueba-prueba", ahora })).toBe(true);
  });

  it("arma el mensaje de Brevo con el correo tal como lo mandó la app", () => {
    const correo = {
      email: "ana@empresa-prueba.cl",
      nombre: "Ana",
      correo: "s1-e3",
      asunto: "Asunto",
      html: "<p>Hola</p>",
      texto: "Hola",
      cabeceras: { "List-Unsubscribe": "<https://sitio-prueba.cl/api/email/baja?t=1.x>" },
    };
    expect(mensajeBrevo(correo, "hola@correo.iapro.cl", "contacto@iapro.cl")).toEqual({
      sender: { name: "iapro", email: "hola@correo.iapro.cl" },
      to: [{ email: "ana@empresa-prueba.cl", name: "Ana" }],
      replyTo: { email: "contacto@iapro.cl" },
      subject: "Asunto",
      htmlContent: "<p>Hola</p>",
      textContent: "Hola",
      headers: correo.cabeceras,
      tags: ["s1-e3"],
    });
    // Sin dirección de respuesta, se responde al remitente.
    expect(mensajeBrevo(correo, "hola@correo.iapro.cl").replyTo).toEqual({ email: "hola@correo.iapro.cl" });
  });

  it("sale desde el subdominio de marketing y las respuestas van a EMAIL_REMITENTE", () => {
    expect(codigoNodo).toContain("mensajeBrevo(correo, $env.EMAIL_REMITENTE_MARKETING, $env.EMAIL_REMITENTE)");
  });

  it("no trae secretos, hosts ni ningún IF de negocio", () => {
    const json = leer("n8n/workflows/pruebas/embudo-email-envios.json");
    expect(json).not.toMatch(/up\.railway\.app|iapro\.cl\/|xkeysib-|"credentials"/);
    expect(json).not.toContain("n8n-nodes-base.if");
    expect(codigoNodo).toContain("$env.N8N_HMAC_SECRET");
    expect(codigoNodo).toContain("$env.BREVO_API_KEY");
  });
});
