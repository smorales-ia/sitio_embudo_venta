import * as crypto from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";
import { verificarFirma } from "@/lib/firma";
import { firmar, pasadaEtapas } from "../../n8n/codigo/crm-etapas.mjs";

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
const APP = "https://app.ejemplo.cl";
const FALLO_HTTP = "Request failed with status code 502";

/** El simulado vale para cualquier firma con que el bloque declare `httpRequest`. */
type HttpRequest = Parameters<typeof pasadaEtapas>[0]["httpRequest"];

const pasada = (httpRequest: ReturnType<typeof vi.fn>) =>
  pasadaEtapas({
    httpRequest: httpRequest as unknown as HttpRequest,
    crypto,
    app: APP,
    secreto: SECRETO,
    ahoraMs: AHORA_MS,
  });

/** Ejecuta el código del nodo Code como lo hace n8n: con `require`, `$env` y `this.helpers` simulados. */
const correrNodo = (httpRequest: ReturnType<typeof vi.fn>) => {
  const AsyncFunction = Object.getPrototypeOf(async () => {}).constructor as new (
    ...argumentos: string[]
  ) => (this: unknown, ...valores: unknown[]) => Promise<unknown>;
  const nodo = new AsyncFunction("require", "$env", codigoNodo);
  return nodo.call(
    { helpers: { httpRequest } },
    (modulo: string) => (modulo === "crypto" ? crypto : undefined),
    { APP_URL: `${APP}/`, N8N_HMAC_SECRET: SECRETO },
  );
};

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

  it("#117 C6 · la pasada devuelve el resumen de la app", async () => {
    const httpRequest = vi.fn().mockResolvedValue({ ok: true, negocios: 0, aplicados: 0 });
    await expect(pasada(httpRequest)).resolves.toEqual({ ok: true, negocios: 0, aplicados: 0 });
    expect(httpRequest).toHaveBeenCalledTimes(1);
    expect(httpRequest.mock.calls[0][0]).toMatchObject({
      method: "POST",
      url: `${APP}/api/crm/etapas`,
      body: "{}",
      headers: {
        "Content-Type": "application/json",
        "X-Iapro-Firma": firmar(crypto, "{}", SECRETO, AHORA_MS),
      },
    });

    const comoTexto = vi.fn().mockResolvedValue('{"ok":true,"negocios":2,"aplicados":1}');
    await expect(pasada(comoTexto)).resolves.toEqual({ ok: true, negocios: 2, aplicados: 1 });
  });

  it("#117 C7 · la pasada fallida lanza con el estado y el mensaje", async () => {
    const casos: Array<[Error, string]> = [
      [Object.assign(new Error(FALLO_HTTP), { response: { status: 502 } }), "502"],
      [new Error(FALLO_HTTP), "sin dato"],
    ];
    for (const [error, estado] of casos) {
      const lanzado: unknown = await pasada(vi.fn().mockRejectedValue(error)).then(
        () => null,
        (e: unknown) => e,
      );
      expect(lanzado).toBeInstanceOf(Error);
      const { message } = lanzado as Error;
      expect(message).toBe(`La pasada de etapas del CRM falló (estado ${estado}): ${FALLO_HTTP}`);
      expect(message).not.toContain(SECRETO);
    }
  });

  it("#117 C8 · el nodo no se traga el error", async () => {
    const copia = bloque(codigoNodo);
    expect(copia).toBe(bloque(leer("n8n/codigo/crm-etapas.mjs")));
    expect(copia).toContain("pasadaEtapas");
    const fuera = codigoNodo.replace(copia, "");
    for (const trozo of ["pasadaEtapas(", "$env.APP_URL", "$env.N8N_HMAC_SECRET"]) expect(fuera).toContain(trozo);
    expect(fuera).not.toContain("catch");
    expect(fuera).not.toContain("ok: false");

    expect(workflow.nodes.filter((n) => n.type === "n8n-nodes-base.scheduleTrigger")).toHaveLength(1);
    expect(workflow.nodes.filter((n) => n.type === "n8n-nodes-base.code")).toHaveLength(1);
    expect(workflow.active).toBe(false);
    expect(textoJson).not.toContain("credentials");

    // La corrida termina en error si la llamada falla y devuelve el resumen si no.
    await expect(correrNodo(vi.fn().mockRejectedValue(new Error(FALLO_HTTP)))).rejects.toThrow(
      `La pasada de etapas del CRM falló (estado sin dato): ${FALLO_HTTP}`,
    );
    const bien = vi.fn().mockResolvedValue({ ok: true, negocios: 0, aplicados: 0 });
    await expect(correrNodo(bien)).resolves.toEqual([{ json: { ok: true, negocios: 0, aplicados: 0 } }]);
    expect(bien).toHaveBeenCalledTimes(1);
    expect(bien.mock.calls[0][0]).toMatchObject({ method: "POST", url: `${APP}/api/crm/etapas`, body: "{}" });
  });
});
