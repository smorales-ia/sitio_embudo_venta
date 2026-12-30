import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

// RN-15 · la app decide, n8n transporta y cada herramienta se cambia por su adaptador.
// Prueba guardiana: solo lee archivos del repo (sin red, sin secretos).
const RAIZ = fileURLToPath(new URL("../../", import.meta.url));
const ruta = (r: string) => `${RAIZ}${r}`;
const leer = (r: string) => readFileSync(ruta(r), "utf8").replace(/\r\n/g, "\n");
const existe = (r: string) => {
  try {
    readFileSync(ruta(r));
    return true;
  } catch {
    return false;
  }
};

const DIR_WORKFLOWS = "n8n/workflows/pruebas";
const workflows = readdirSync(ruta(DIR_WORKFLOWS)).filter((f) => f.endsWith(".json")).sort();
const codigoN8n = readdirSync(ruta("n8n/codigo")).filter((f) => f.endsWith(".mjs")).map((f) => `n8n/codigo/${f}`);

type Nodo = {
  name: string;
  type: string;
  parameters?: { conditions?: { conditions?: Array<{ operator?: { type?: string; operation?: string } }> } };
};
type Workflow = { nodes: Nodo[] };

/** Nombres de los nodos que violan RN-15: Switch, Filter, y más de un IF o un IF que no es «hay filas o no». */
function violacionesDecision(wf: Workflow): string[] {
  const malos: string[] = [];
  const ifs: Nodo[] = [];
  for (const n of wf.nodes) {
    if (n.type === "n8n-nodes-base.switch" || n.type === "n8n-nodes-base.filter") malos.push(n.name);
    if (n.type === "n8n-nodes-base.if") ifs.push(n);
  }
  const hayFilas = (n: Nodo) => {
    const c = n.parameters?.conditions?.conditions ?? [];
    return c.length === 1 && c[0].operator?.type === "array" && ["empty", "notEmpty"].includes(c[0].operator.operation ?? "");
  };
  if (ifs.length > 1) malos.push(...ifs.map((n) => n.name));
  else if (ifs.length === 1 && !hayFilas(ifs[0])) malos.push(ifs[0].name);
  return malos;
}

const CAMPOS_NEGOCIO =
  /(^|[^a-z])(calificacion|etapa_venta|oferta|rol|tamano_empresa|proceso_principal|plazo|operaciones_mes|mutuarias|paso_embudo|correo_secuencia|correo_paso|correo_estado|email_secuencia|email_paso|email_estado|interes|lifecyclestage|consentimiento_marketing)([^a-z]|$)/i;
const HUBSPOT_EN_N8N = /api\.hubapi\.com|HUBSPOT_TOKEN/;

const ADAPTADORES = ["hubspot-crm", "brevo-correo", "meta-social", "calendly-agenda"];
const VARIABLES = ["CRM_PROVEEDOR", "CORREO_PROVEEDOR", "SOCIAL_PROVEEDOR", "AGENDA_PROVEEDOR"];

/** Rutas importadas por un texto, estáticas (`from "…"`) y dinámicas (`import("…")`). */
function imports(texto: string): string[] {
  const res: string[] = [];
  for (const m of texto.matchAll(/from\s+["']([^"']+)["']/g)) res.push(m[1]);
  for (const m of texto.matchAll(/import\(\s*["']([^"']+)["']\s*\)/g)) res.push(m[1]);
  return res;
}
const importaAdaptador = (texto: string) =>
  imports(texto).some((r) => ADAPTADORES.some((a) => r.endsWith(`proveedores/${a}`)));
const nombraVariable = (texto: string) => VARIABLES.some((v) => texto.includes(v));
const importaHubspot = (texto: string) => imports(texto).some((r) => r.endsWith("/hubspot"));

/** Hosts mal ubicados en un archivo de código de `src/` (ruta relativa a la raíz del repo). */
function hostsIndebidos(archivo: string, texto: string): string[] {
  const malos: string[] = [];
  const permitidoHubspot = archivo === "src/lib/hubspot.ts" || archivo.startsWith("src/lib/proveedores/");
  if (texto.includes("api.hubapi.com") && !permitidoHubspot) malos.push("api.hubapi.com");
  for (const h of ["api.brevo.com", "graph.facebook.com"]) if (texto.includes(h)) malos.push(h);
  return malos;
}

/** Código de `src/`: `*.ts` y `*.tsx` que no son pruebas. */
const codigoSrc = (readdirSync(ruta("src"), { recursive: true }) as string[])
  .map((f) => f.replace(/\\/g, "/"))
  .filter((f) => /\.tsx?$/.test(f) && !/\.test\.tsx?$/.test(f))
  .map((f) => `src/${f}`);

const wfInventado = (nodos: Nodo[]): Workflow => ({ nodes: nodos });
const ifHayFilas: Nodo = {
  name: "Hay filas",
  type: "n8n-nodes-base.if",
  parameters: { conditions: { conditions: [{ operator: { type: "array", operation: "notEmpty" } }] } },
};

describe("RN-15 · n8n transporta, la app decide", () => {
  it("C1 · recorre todos los workflows de n8n/workflows/pruebas, incluido embudo-salidas", () => {
    for (const f of [
      "embudo-crm-etapas.json",
      "embudo-email-envios.json",
      "embudo-publicaciones.json", // RF-58 · C21
      "embudo-recordatorios.json",
      "embudo-salidas.json",
      "supabase-despierto.json",
    ]) {
      expect(workflows).toContain(f);
    }
    for (const f of workflows) {
      const wf = JSON.parse(leer(`${DIR_WORKFLOWS}/${f}`)) as Workflow;
      expect(Array.isArray(wf.nodes)).toBe(true);
    }
  });

  it("C2 · ningún workflow tiene IF, Switch ni Filter salvo el de hay filas o no", () => {
    for (const f of workflows) {
      const wf = JSON.parse(leer(`${DIR_WORKFLOWS}/${f}`)) as Workflow;
      expect({ archivo: f, violaciones: violacionesDecision(wf) }).toEqual({ archivo: f, violaciones: [] });
    }
  });

  it("C3 · la guardia marca un Switch, un IF de negocio y un Filter", () => {
    expect(violacionesDecision(wfInventado([{ name: "Por calificación", type: "n8n-nodes-base.switch" }]))).toEqual([
      "Por calificación",
    ]);
    const ifNegocio: Nodo = {
      name: "Por etapa",
      type: "n8n-nodes-base.if",
      parameters: { conditions: { conditions: [{ operator: { type: "string", operation: "equals" } }] } },
    };
    expect(violacionesDecision(wfInventado([ifNegocio]))).toEqual(["Por etapa"]);
    expect(violacionesDecision(wfInventado([{ name: "Solo algunos", type: "n8n-nodes-base.filter" }]))).toEqual(["Solo algunos"]);
  });

  it("C4 · el IF de hay filas o no se admite una sola vez", () => {
    expect(violacionesDecision(wfInventado([ifHayFilas]))).toEqual([]);
    expect(violacionesDecision(wfInventado([ifHayFilas, { ...ifHayFilas, name: "Hay filas 2" }])).length).toBeGreaterThan(0);
  });

  it("C5 · ningún workflow ni código de n8n nombra un campo con que la app decide", () => {
    const archivos = [...workflows.map((f) => `${DIR_WORKFLOWS}/${f}`), ...codigoN8n];
    expect(archivos.length).toBeGreaterThan(0);
    for (const a of archivos) {
      const m = leer(a).match(CAMPOS_NEGOCIO);
      expect({ archivo: a, campo: m?.[2] ?? null }).toEqual({ archivo: a, campo: null });
    }
  });

  it("C6 · la búsqueda de campos de negocio detecta una condición en código", () => {
    expect(CAMPOS_NEGOCIO.test('if (s.etapa_venta === "cliente") return [];')).toBe(true);
    expect(CAMPOS_NEGOCIO.test('const tag = "recordatorio-24h";')).toBe(false);
  });

  it("C7 · fuera de proveedores nadie importa un adaptador concreto ni lee su variable", () => {
    const fuera = codigoSrc.filter((f) => !f.startsWith("src/lib/proveedores/"));
    expect(fuera.length).toBeGreaterThan(0);
    for (const f of fuera) {
      const t = leer(f);
      expect({ archivo: f, adaptador: importaAdaptador(t), variable: nombraVariable(t) }).toEqual({
        archivo: f,
        adaptador: false,
        variable: false,
      });
    }
    expect(importaAdaptador('import { crearHubspotCrm } from "@/lib/proveedores/hubspot-crm";')).toBe(true);
  });

  it("C8 · la cola de salida no habla directo con ninguna herramienta", () => {
    for (const f of [
      "src/lib/salidas.ts",
      "src/app/api/salidas/pendientes/route.ts",
      "src/app/api/salidas/hecha/route.ts",
    ]) {
      expect({ archivo: f, existe: existe(f) }).toEqual({ archivo: f, existe: true });
      const t = leer(f);
      expect({ archivo: f, hubspot: importaHubspot(t), adaptador: importaAdaptador(t) }).toEqual({
        archivo: f,
        hubspot: false,
        adaptador: false,
      });
      for (const host of ["api.hubapi.com", "api.brevo.com", "graph.facebook.com"]) expect(t).not.toContain(host);
    }
  });

  it("C9 · el host de HubSpot vive solo en su adaptador y los de correo y redes no están en la app", () => {
    for (const f of codigoSrc) {
      expect({ archivo: f, hosts: hostsIndebidos(f, leer(f)) }).toEqual({ archivo: f, hosts: [] });
    }
    expect(
      hostsIndebidos(
        "src/lib/proveedores/meta-social.ts",
        'await fetch("https://graph.facebook.com/v21.0/me/messages", init);',
      ),
    ).toEqual(["graph.facebook.com"]);
  });

  it("C10 · n8n no habla con el CRM: lo hace la app con su token", () => {
    const archivos = [...workflows.map((f) => `${DIR_WORKFLOWS}/${f}`), ...codigoN8n];
    for (const a of archivos) {
      expect({ archivo: a, crm: HUBSPOT_EN_N8N.test(leer(a)) }).toEqual({ archivo: a, crm: false });
    }
    const inventado =
      'const r = await fetch("https://api.hubapi.com/crm/v3/objects/deals", { headers: { Authorization: "Bearer " + $env.HUBSPOT_TOKEN } });';
    expect(HUBSPOT_EN_N8N.test(inventado)).toBe(true);
  });

  it("C11 · el transporte de correo y redes en n8n no es violación", () => {
    const inventado = 'await fetch("https://api.brevo.com/v3/smtp/email", { headers: { "api-key": $env.BREVO_API_KEY } });';
    const real = leer(`${DIR_WORKFLOWS}/embudo-email-envios.json`);
    expect(real).toContain("api.brevo.com");
    for (const t of [inventado, real]) {
      expect(CAMPOS_NEGOCIO.test(t)).toBe(false);
      expect(HUBSPOT_EN_N8N.test(t)).toBe(false);
    }
    expect(violacionesDecision(JSON.parse(real) as Workflow)).toEqual([]);
  });
});
