import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// TBD-15 · workflow supabase-despierto de n8n: una llamada diaria a GET /api/salud del embudo y un correo solo si
// no responde ok. Se revisa el JSON exportado: n8n solo transporta y el archivo no trae secretos.
const RAIZ = new URL("../../", import.meta.url);
const texto = readFileSync(new URL("n8n/workflows/pruebas/supabase-despierto.json", RAIZ), "utf8").replace(/\r\n/g, "\n");

type Nodo = {
  name: string;
  type: string;
  parameters: {
    method?: string;
    url?: string;
    jsonBody?: string;
    options?: Record<string, unknown>;
    headerParameters?: { parameters: Array<{ name: string; value: string }> };
    rule?: { interval: Array<Record<string, unknown>> };
  };
  onError?: string;
  retryOnFail?: boolean;
  maxTries?: number;
  waitBetweenTries?: number;
};
type Conexion = { node: string; type: string; index: number };
const workflow = JSON.parse(texto) as {
  name: string;
  nodes: Nodo[];
  connections: Record<string, { main: Conexion[][] }>;
  settings: { timezone?: string };
  active: boolean;
};

const DISPARO = "Cada día a las 8:00";
const PING = "embudo-iapro (app)";
const AVISO = "Avisar por correo";
const nodo = (nombre: string) => workflow.nodes.find((n) => n.name === nombre);

describe("TBD-15 · workflow supabase-despierto", () => {
  it("C5 · tres nodos, cada día a las 8:00 de Chile, inactivo", () => {
    expect(workflow.name).toBe("supabase-despierto");
    expect(workflow.active).toBe(false);
    expect(workflow.settings.timezone).toBe("America/Santiago");
    expect(workflow.nodes.map((n) => [n.name, n.type])).toEqual([
      [DISPARO, "n8n-nodes-base.scheduleTrigger"],
      [PING, "n8n-nodes-base.httpRequest"],
      [AVISO, "n8n-nodes-base.httpRequest"],
    ]);
    expect(nodo(DISPARO)?.parameters.rule?.interval).toEqual([
      { field: "days", daysInterval: 1, triggerAtHour: 8, triggerAtMinute: 0 },
    ]);
    expect(Object.keys(workflow.connections).sort()).toEqual([DISPARO, PING].sort());
    expect(workflow.connections[DISPARO].main).toEqual([[{ node: PING, type: "main", index: 0 }]]);
  });

  it("C6 · el ping a /api/salud avisa solo por su salida de error", () => {
    const ping = nodo(PING);
    expect(ping?.parameters.url).toContain("$env.APP_URL");
    expect(ping?.parameters.url).toContain("/api/salud");
    expect([undefined, "GET"]).toContain(ping?.parameters.method);
    expect(ping?.parameters.options).toStrictEqual({ timeout: 20000 });
    expect(ping?.onError).toBe("continueErrorOutput");
    expect(ping?.retryOnFail).toBe(true);
    expect(ping?.maxTries).toBe(3);
    expect(ping?.waitBetweenTries).toBe(5000);
    expect(workflow.connections[PING].main).toEqual([[], [{ node: AVISO, type: "main", index: 0 }]]);
  });

  it("C7 · solo el embudo, sin decisiones ni secretos", () => {
    expect(texto).toContain("/api/salud");
    for (const prohibido of [
      "n8n-nodes-base.if",
      "n8n-nodes-base.switch",
      "n8n-nodes-base.filter",
      "n8n-nodes-base.code",
      "iapro-dev",
      "iapro-qa",
      "SUPABASE_IAPRO",
      "supabase.co",
      '"credentials"',
      "up.railway.app",
      "iapro.cl/",
      "ymoppdobhtffxoojkskt",
      "sb_secret_",
      "sb_publishable_",
      "eyJ",
      "xkeysib-",
    ]) {
      expect(texto, prohibido).not.toContain(prohibido);
    }
  });

  it("C8 · el correo dice qué pasó, la hora de Chile y qué hacer", () => {
    const aviso = nodo(AVISO);
    expect(aviso?.parameters.method).toBe("POST");
    expect(aviso?.parameters.url).toBe("https://api.brevo.com/v3/smtp/email");
    expect(aviso?.parameters.headerParameters?.parameters).toContainEqual({
      name: "api-key",
      value: "={{ $env.BREVO_API_KEY }}",
    });
    const cuerpo = String(aviso?.parameters.jsonBody);
    for (const presente of [
      "$env.EMAIL_REMITENTE",
      "$prevNode.name",
      "httpCode",
      'setZone("America/Santiago")',
      "@iapro.cl",
      "Resume project",
    ]) {
      expect(cuerpo, presente).toContain(presente);
    }
    for (const ausente of ["Restore project", "para ese proyecto tenga su clave", "!", "description", "$json.body", "$json.data"]) {
      expect(cuerpo, ausente).not.toContain(ausente);
    }
  });
});
