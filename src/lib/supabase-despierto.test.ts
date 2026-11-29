import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// TBD-15 · workflow supabase-despierto de n8n: una llamada diaria a cada proyecto gratis de Supabase y un correo
// solo si alguno no responde. Se revisa el JSON exportado: n8n solo transporta y el archivo no trae secretos.
const RAIZ = new URL("../../", import.meta.url);
const texto = readFileSync(new URL("n8n/workflows/pruebas/supabase-despierto.json", RAIZ), "utf8").replace(/\r\n/g, "\n");

type Nodo = {
  name: string;
  type: string;
  parameters: Record<string, unknown> & {
    url?: string;
    rule?: { interval: Array<{ field: string; daysInterval?: number; triggerAtHour?: number }> };
  };
  onError?: string;
  retryOnFail?: boolean;
  maxTries?: number;
};
type Conexion = { node: string; type: string; index: number };
const workflow = JSON.parse(texto) as {
  name: string;
  nodes: Nodo[];
  connections: Record<string, { main: Conexion[][] }>;
  settings: { timezone?: string };
  active: boolean;
};

const AVISO = "Avisar por correo";
const pings = workflow.nodes.filter((n) => n.type === "n8n-nodes-base.httpRequest" && n.name !== AVISO);

describe("TBD-15 · workflow supabase-despierto", () => {
  it("corre una vez al día a las 8:00 de Chile y llega inactivo (se activa en n8n)", () => {
    const disparo = workflow.nodes.find((n) => n.type === "n8n-nodes-base.scheduleTrigger");
    expect(disparo?.parameters.rule?.interval).toEqual([
      { field: "days", daysInterval: 1, triggerAtHour: 8, triggerAtMinute: 0 },
    ]);
    expect(workflow.settings.timezone).toBe("America/Santiago");
    expect(workflow.active).toBe(false);
    expect(workflow.connections[disparo!.name].main[0].map((c) => c.node).sort()).toEqual(
      pings.map((p) => p.name).sort(),
    );
  });

  it("llama a GET /api/salud de la app del mismo ambiente, sin host escrito", () => {
    const app = pings.find((p) => p.name === "embudo-iapro (app)");
    expect(app?.parameters.url).toContain("$env.APP_URL");
    expect(app?.parameters.url).toContain("/api/salud");
  });

  it("consulta una tabla real de iapro-dev y de iapro-qa con la clave tomada de una variable", () => {
    for (const [nombre, ref, variable] of [
      ["iapro-dev", "vhqszrayahmkgaeofhvr", "SUPABASE_IAPRO_DEV_KEY"],
      ["iapro-qa", "dhlwmeqvybuzncdsmpxd", "SUPABASE_IAPRO_QA_KEY"],
    ]) {
      const nodo = pings.find((p) => p.name === nombre);
      expect(nodo?.parameters.url).toBe(`https://${ref}.supabase.co/rest/v1/activos?select=id&limit=1`);
      expect(JSON.stringify(nodo?.parameters)).toContain(`$env.${variable}`);
    }
  });

  it("cada llamada reintenta y, si falla, sigue por su salida de error hacia el aviso", () => {
    expect(pings).toHaveLength(3);
    for (const p of pings) {
      expect(p.onError).toBe("continueErrorOutput");
      expect(p.retryOnFail).toBe(true);
      expect(p.maxTries).toBe(3);
      const [ok, error] = workflow.connections[p.name].main;
      expect(ok).toEqual([]);
      expect(error.map((c) => c.node)).toEqual([AVISO]);
    }
  });

  it("el aviso dice solo el nombre del proyecto y el estado, nunca el cuerpo de la respuesta", () => {
    const aviso = workflow.nodes.find((n) => n.name === AVISO);
    const cuerpo = String(aviso?.parameters.jsonBody);
    expect(cuerpo).toContain("$prevNode.name");
    expect(cuerpo).toContain("httpCode");
    expect(cuerpo).not.toMatch(/description|\$json\.body|\$json\.data/);
    expect(cuerpo).not.toContain("!");
  });

  it("no trae secretos, credenciales, hosts de producción ni ningún IF", () => {
    expect(texto).not.toMatch(/up\.railway\.app|iapro\.cl\/|ymoppdobhtffxoojkskt|sb_secret_|sb_publishable_|eyJ|xkeysib-|"credentials"/);
    expect(texto).not.toContain("n8n-nodes-base.if");
    expect(texto).not.toContain("n8n-nodes-base.code");
    const hostsSupabase = [...texto.matchAll(/https:\/\/([a-z]{20})\.supabase\.co/g)].map((m) => m[1]);
    expect(new Set(hostsSupabase)).toEqual(new Set(["vhqszrayahmkgaeofhvr", "dhlwmeqvybuzncdsmpxd"]));
  });
});
