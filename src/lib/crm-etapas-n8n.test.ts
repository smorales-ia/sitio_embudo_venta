import * as crypto from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { verificarFirma } from "@/lib/firma";
import { firmar } from "../../n8n/codigo/crm-etapas.mjs";

// RF-52 · workflow embudo-crm-etapas: n8n solo dispara cada hora con la firma; la app arma la lista desde el CRM.
const RAIZ = new URL("../../", import.meta.url);
const leer = (ruta: string) => {
  try {
    return readFileSync(new URL(ruta, RAIZ), "utf8").replace(/\r\n/g, "\n");
  } catch {
    return ""; // aún no existe: cada criterio falla por su aserción
  }
};

const MARCA_INICIO = "// <bloque-puro crm-etapas>";
const MARCA_FIN = "// </bloque-puro>";
const bloque = (texto: string) => {
  const i = texto.indexOf(MARCA_INICIO);
  const f = texto.indexOf(MARCA_FIN);
  expect(i).toBeGreaterThanOrEqual(0);
  expect(f).toBeGreaterThan(i);
  return texto.slice(i, f + MARCA_FIN.length);
};

const textoJson = leer("n8n/workflows/pruebas/embudo-crm-etapas.json");
const workflow = (textoJson ? JSON.parse(textoJson) : { name: "", active: true, nodes: [] }) as {
  name: string;
  active: boolean;
  nodes: Array<{ name: string; type: string; parameters: { jsCode?: string; rule?: unknown } }>;
};
const codigoNodo = workflow.nodes.find((n) => n.type === "n8n-nodes-base.code")?.parameters.jsCode ?? "";

const SECRETO = "prueba-prueba-prueba";
const AHORA_MS = 1766322000000;

describe("RF-52 · workflow embudo-crm-etapas", () => {
  it("C15 · copia idéntica del JSON, cada hora", () => {
    expect(workflow.name).toBe("embudo-crm-etapas");
    const disparo = workflow.nodes.filter((n) => n.type === "n8n-nodes-base.scheduleTrigger");
    expect(disparo).toHaveLength(1);
    expect(disparo[0].parameters.rule).toEqual({ interval: [{ field: "hours", hoursInterval: 1 }] });
    expect(workflow.nodes.filter((n) => n.type === "n8n-nodes-base.code")).toHaveLength(1);
    expect(workflow.active).toBe(false);
    expect(textoJson.length).toBeGreaterThan(0);
    expect(textoJson).not.toContain("credentials");
    expect(bloque(codigoNodo)).toBe(bloque(leer("n8n/codigo/crm-etapas.mjs")));
  });

  it("C16 · firma igual que la app y llama solo a la ruta", () => {
    const firma = firmar(crypto, "{}", SECRETO, AHORA_MS);
    expect(verificarFirma({ cuerpo: "{}", firma, secreto: SECRETO, ahora: new Date(AHORA_MS) })).toBe(true);
    expect(verificarFirma({ cuerpo: "{ }", firma, secreto: SECRETO, ahora: new Date(AHORA_MS) })).toBe(false);
    for (const trozo of ["/api/crm/etapas", "X-Iapro-Firma", "$env.APP_URL", "$env.N8N_HMAC_SECRET"]) {
      expect(codigoNodo).toContain(trozo);
    }
  });
});
