import * as crypto from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { verificarFirma } from "@/lib/firma";
import { firmar, mensajeRecordatorio } from "../../n8n/codigo/recordatorios.mjs";

const RAIZ = new URL("../../", import.meta.url);
const leer = (ruta: string) => readFileSync(new URL(ruta, RAIZ), "utf8").replace(/\r\n/g, "\n");

const MARCA_INICIO = "// <bloque-puro recordatorios>";
const MARCA_FIN = "// </bloque-puro>";
const bloque = (texto: string) => {
  const i = texto.indexOf(MARCA_INICIO);
  const f = texto.indexOf(MARCA_FIN);
  expect(i).toBeGreaterThanOrEqual(0);
  expect(f).toBeGreaterThan(i);
  return texto.slice(i, f + MARCA_FIN.length);
};

const RUTA_WORKFLOW = "n8n/workflows/pruebas/embudo-recordatorios.json";
const workflow = JSON.parse(leer(RUTA_WORKFLOW)) as {
  name: string;
  nodes: Array<{ name: string; type: string; parameters: { jsCode?: string; rule?: unknown } }>;
};
const codigoNodo = workflow.nodes.find((n) => n.type === "n8n-nodes-base.code")?.parameters.jsCode ?? "";

describe("RF-28 · workflow embudo-recordatorios", () => {
  it("se llama embudo-recordatorios y corre cada 10 minutos", () => {
    expect(workflow.name).toBe("embudo-recordatorios");
    const disparo = workflow.nodes.find((n) => n.type === "n8n-nodes-base.scheduleTrigger");
    expect(disparo?.parameters.rule).toEqual({ interval: [{ field: "minutes", minutesInterval: 10 }] });
  });

  it("el nodo Code trae una copia idéntica del bloque puro", () => {
    expect(bloque(codigoNodo)).toBe(bloque(leer("n8n/codigo/recordatorios.mjs")));
  });

  it("el código completo del nodo compila (n8n lo corre como función async con $env y require)", () => {
    const AsyncFunction = (async () => {}).constructor as new (...args: string[]) => unknown;
    expect(() => new AsyncFunction("$env", "require", codigoNodo)).not.toThrow();
  });

  it("pregunta a RF-26 y confirma en RF-27, firmando las dos llamadas", () => {
    expect(codigoNodo).toContain('"/api/recordatorios/pendientes"');
    expect(codigoNodo).toContain('"/api/recordatorios/enviado"');
    expect(codigoNodo.match(/"X-Iapro-Firma"/g)?.length).toBe(2);
  });

  it("la firma de n8n la acepta la app (GET con cuerpo vacío y POST de enviado)", () => {
    const ahora = new Date("2026-12-01T14:00:00Z");
    const secreto = "prueba-prueba-prueba";
    expect(verificarFirma({ cuerpo: "", firma: firmar(crypto, "", secreto, ahora.getTime()), secreto, ahora })).toBe(true);
    const cuerpo = JSON.stringify({ email: "ana@empresa-prueba.cl", tipo: "24h" });
    expect(verificarFirma({ cuerpo, firma: firmar(crypto, cuerpo, secreto, ahora.getTime()), secreto, ahora })).toBe(true);
  });

  it("arma el mensaje de Brevo con el texto tal como lo mandó la app", () => {
    const recordatorio = {
      email: "ana@empresa-prueba.cl",
      nombre: "Ana",
      tipo: "1h",
      asunto: "En 1 hora: tu diagnóstico con iapro",
      cuerpo: "Hola Ana:\n\nTe esperamos a las 09:00 hrs.",
    };
    expect(mensajeRecordatorio(recordatorio, "hola@correo.iapro.cl", "contacto@iapro.cl")).toEqual({
      sender: { name: "iapro", email: "hola@correo.iapro.cl" },
      to: [{ email: "ana@empresa-prueba.cl", name: "Ana" }],
      replyTo: { email: "contacto@iapro.cl" },
      subject: "En 1 hora: tu diagnóstico con iapro",
      textContent: "Hola Ana:\n\nTe esperamos a las 09:00 hrs.",
      tags: ["recordatorio-1h"],
    });
    expect(mensajeRecordatorio({ ...recordatorio, nombre: "" }, "hola@correo.iapro.cl", "contacto@iapro.cl").to).toEqual([
      { email: "ana@empresa-prueba.cl" },
    ]);
    expect(mensajeRecordatorio(recordatorio, "hola@correo.iapro.cl").replyTo).toEqual({ email: "hola@correo.iapro.cl" });
  });

  it("sale desde el subdominio autenticado y las respuestas van a EMAIL_REMITENTE", () => {
    expect(codigoNodo).toContain(
      "mensajeRecordatorio(recordatorio, $env.EMAIL_REMITENTE_MARKETING, $env.EMAIL_REMITENTE)",
    );
  });

  it("no trae secretos, hosts ni ningún IF de negocio", () => {
    const json = leer(RUTA_WORKFLOW);
    expect(json).not.toMatch(/up\.railway\.app|iapro\.cl\/|xkeysib-|"credentials"/);
    expect(json).not.toContain("n8n-nodes-base.if");
    expect(codigoNodo).toContain("$env.N8N_HMAC_SECRET");
    expect(codigoNodo).toContain("$env.BREVO_API_KEY");
  });
});
