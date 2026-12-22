import { describe, expect, it, vi } from "vitest";
import { HUBSPOT_UPSERT_URL, buildUpsertBody, toHubSpotProperties } from "@/lib/hubspot";
import { leadSchema } from "@/lib/lead";
import { toLeadRow, type LeadRow } from "@/lib/supabase";
import { CrmSinPipeline, ETAPAS_VENTA } from "@/lib/proveedores/crm";
import { probarContratoCrm } from "@/lib/proveedores/contrato.test-kit";
import { crearProveedorCrmHubspot } from "@/lib/proveedores/hubspot-crm";

const TOKEN = "pat-123";
const BASE = "https://api.hubapi.com";
const URL_PIPELINES = `${BASE}/crm/v3/pipelines/deals`;
const URL_NEGOCIOS = `${BASE}/crm/v3/objects/deals`;

const ETAPAS_PIPELINE = [
  { id: "s-lead", label: "Lead" },
  { id: "s-demo-agendada", label: "Demo agendada" },
  { id: "s-demo-hecha", label: "Demo hecha" },
  { id: "s-prueba", label: "Prueba" },
  { id: "s-cliente", label: "Cliente" },
  { id: "s-perdido", label: "Perdido" },
];

const PIPELINES = {
  results: [
    { id: "p-ventas", label: "Pipeline de ventas", stages: [] },
    { id: "p-escritura", label: "Escritura en un clic", stages: ETAPAS_PIPELINE },
  ],
};

const PIPELINES_SIN_PERDIDO = {
  results: [
    { id: "p-ventas", label: "Pipeline de ventas", stages: [] },
    { id: "p-escritura", label: "Escritura en un clic", stages: ETAPAS_PIPELINE.filter((e) => e.label !== "Perdido") },
  ],
};

const SOLO_VENTAS = { results: [{ id: "p-ventas", label: "Pipeline de ventas", stages: [] }] };

const FILA_ESCRITURA: LeadRow = {
  email: "prueba@estudio.cl",
  nombre: "Cliente Prueba",
  empresa: "Estudio Prueba",
  paso_embudo: "preguntas",
  calificacion: "califica",
  rol: "titular",
  plazo: "este_mes",
  oferta: "escritura",
  etapa_venta: "calificado",
  operaciones_mes: "6-15",
  mutuarias: "si",
  privacidad_aceptada_en: "2026-12-15T12:00:00.000Z",
  hubspot_sincronizado: false,
};

const json = (status: number, cuerpo: unknown) =>
  new Response(JSON.stringify(cuerpo), { status, headers: { "content-type": "application/json" } });

interface Llamada {
  method: string;
  url: string;
  body?: string;
  headers: Record<string, string>;
}

/** Todas las llamadas de todos los escenarios del archivo (para C15). */
const registro: Llamada[] = [];

type Respuestas = Partial<{
  pipelines: unknown;
  upsert: number;
  crearNegocio: number;
  busqueda: unknown;
}>;

function crearFetch(opciones: Respuestas = {}) {
  const pipelines = opciones.pipelines ?? PIPELINES;
  const fn = vi.fn<typeof fetch>(async (entrada, init) => {
    const url = String(entrada);
    const method = init?.method ?? "GET";
    registro.push({
      method,
      url,
      body: typeof init?.body === "string" ? init.body : undefined,
      headers: (init?.headers ?? {}) as Record<string, string>,
    });

    if (method === "POST" && url === HUBSPOT_UPSERT_URL) return json(opciones.upsert ?? 200, {});
    if (method === "GET" && /\/contacts\/[^/?]*%40[^/?]*\?/.test(url)) {
      return json(200, { properties: { hs_object_id: "501" } });
    }
    if (method === "GET" && url === URL_PIPELINES) return json(200, pipelines);
    if (method === "POST" && url === URL_NEGOCIOS) return json(opciones.crearNegocio ?? 201, { id: "9001" });
    if (method === "PATCH" && url === `${URL_NEGOCIOS}/9001`) return json(200, { id: "9001" });
    if (method === "POST" && url === `${URL_NEGOCIOS}/search`) {
      return json(
        200,
        opciones.busqueda ?? {
          results: [
            { id: "9001", properties: { dealstage: "s-demo-hecha" } },
            { id: "9002", properties: { dealstage: "s-otra" } },
          ],
        },
      );
    }
    if (method === "GET" && url.startsWith(`${URL_NEGOCIOS}/9001?`)) {
      return json(200, { id: "9001", associations: { contacts: { results: [{ id: "501" }] } } });
    }
    if (method === "GET" && /\/contacts\/501\?/.test(url)) {
      return json(200, { properties: { email: "prueba@estudio.cl" } });
    }
    return json(404, {});
  });
  return fn;
}

function crearFetchCaido() {
  return vi.fn<typeof fetch>(async (entrada, init) => {
    registro.push({
      method: init?.method ?? "GET",
      url: String(entrada),
      body: typeof init?.body === "string" ? init.body : undefined,
      headers: (init?.headers ?? {}) as Record<string, string>,
    });
    return json(503, {});
  });
}

const sinEspera = () => vi.fn(async () => {});

function adaptador(fetchImpl: typeof fetch, token = TOKEN) {
  return crearProveedorCrmHubspot({ token, fetchImpl, sleep: sinEspera() });
}

const llamadasDe = (fn: ReturnType<typeof vi.fn<typeof fetch>>) =>
  fn.mock.calls.map(([entrada, init]) => ({
    method: init?.method ?? "GET",
    url: String(entrada),
    body: typeof init?.body === "string" ? init.body : undefined,
    headers: (init?.headers ?? {}) as Record<string, string>,
  }));

const sinClaves = (fila: LeadRow, ...claves: string[]): LeadRow =>
  Object.fromEntries(Object.entries(fila).filter(([k]) => !claves.includes(k))) as LeadRow;

describe("adaptador de HubSpot", () => {
  it("C5 · upsertContacto envuelve hubspot.ts y devuelve el id del contacto", async () => {
    const lead = leadSchema.parse({
      email: "prueba@estudio.cl",
      paso: "contacto",
      nombre: "Cliente Prueba",
      empresa: "Estudio Prueba",
      aceptaPrivacidad: true,
      consentimientoMarketing: false,
      utm: { source: "instagram" },
    });
    const fetchImpl = crearFetch();
    const r = await adaptador(fetchImpl).upsertContacto(toLeadRow(lead));

    expect(r).toEqual({ idExterno: "501" });
    const llamadas = llamadasDe(fetchImpl);
    expect(llamadas).toHaveLength(2);
    expect(llamadas[0].method).toBe("POST");
    expect(llamadas[0].url).toBe(HUBSPOT_UPSERT_URL);
    expect(JSON.parse(llamadas[0].body ?? "{}")).toEqual(buildUpsertBody(toHubSpotProperties(lead)));
    expect(llamadas[1].method).toBe("GET");
    expect(llamadas[1].url.startsWith(`${BASE}/crm/v3/objects/contacts/prueba%40estudio.cl?`)).toBe(true);
    expect(llamadas[1].url).toContain("idProperty=email");
    for (const l of llamadas) expect(l.headers.Authorization).toBe(`Bearer ${TOKEN}`);
  });

  it("C6 · upsertContacto de escritura no manda columnas sin propiedad ni valores fuera de las opciones", async () => {
    const fetchImpl = crearFetch();
    await adaptador(fetchImpl).upsertContacto(FILA_ESCRITURA);

    const envio = llamadasDe(fetchImpl).find((l) => l.url === HUBSPOT_UPSERT_URL);
    expect(envio).toBeDefined();
    expect(JSON.parse(envio?.body ?? "{}").inputs[0].properties).toEqual({
      email: "prueba@estudio.cl",
      firstname: "Cliente Prueba",
      company: "Estudio Prueba",
      iapro_paso_embudo: "preguntas",
      iapro_calificacion: "califica",
      iapro_plazo: "este_mes",
    });
  });

  it("C7 · con HubSpot caído upsertContacto rechaza sin mostrar el token", async () => {
    const fetchImpl = crearFetch({ upsert: 503 });
    const error = await adaptador(fetchImpl)
      .upsertContacto(FILA_ESCRITURA)
      .then(
        () => null,
        (e: unknown) => e,
      );

    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).not.toContain(TOKEN);
    const lecturas = llamadasDe(fetchImpl).filter(
      (l) => l.method === "GET" && l.url.includes("/crm/v3/objects/contacts/"),
    );
    expect(lecturas).toHaveLength(0);
  });

  it("C8 · sin token ningún método llama a HubSpot", async () => {
    const fetchImpl = crearFetch();
    const crm = adaptador(fetchImpl, "");

    await expect(crm.upsertContacto(FILA_ESCRITURA)).rejects.toBeInstanceOf(Error);
    await expect(crm.crearNegocio(FILA_ESCRITURA, "demo_agendada")).rejects.toBeInstanceOf(Error);
    await expect(crm.moverNegocio("9001", "demo_agendada")).rejects.toBeInstanceOf(Error);
    await expect(crm.negociosModificadosDesde(new Date("2026-12-15T10:00:00.000Z"))).rejects.toBeInstanceOf(Error);
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("C9 · crea el negocio en la etapa pedida", async () => {
    const fetchImpl = crearFetch();
    const r = await adaptador(fetchImpl).crearNegocio(FILA_ESCRITURA, "demo_agendada");

    expect(r).toEqual({ idExterno: "9001" });
    const llamadas = llamadasDe(fetchImpl);
    expect(llamadas.filter((l) => l.method === "GET" && l.url === URL_PIPELINES)).toHaveLength(1);
    const posts = llamadas.filter((l) => l.method === "POST" && l.url === URL_NEGOCIOS);
    expect(posts).toHaveLength(1);
    expect(JSON.parse(posts[0].body ?? "{}").properties).toEqual({
      dealname: "Estudio Prueba · Escritura en un clic",
      pipeline: "p-escritura",
      dealstage: "s-demo-agendada",
    });
    for (const l of llamadas) expect(l.headers.Authorization).toBe(`Bearer ${TOKEN}`);
  });

  it("C10 · mueve el negocio", async () => {
    const fetchImpl = crearFetch();
    const r = await adaptador(fetchImpl).moverNegocio("9001", "prueba");

    expect(r).toBeUndefined();
    const patches = llamadasDe(fetchImpl).filter((l) => l.method === "PATCH");
    expect(patches).toHaveLength(1);
    expect(patches[0].url).toBe(`${URL_NEGOCIOS}/9001`);
    expect(JSON.parse(patches[0].body ?? "{}")).toEqual({ properties: { dealstage: "s-prueba" } });
    expect(patches[0].headers.Authorization).toBe(`Bearer ${TOKEN}`);
  });

  it("C11 · busca el pipeline por etiqueta una sola vez", async () => {
    const fetchImpl = crearFetch();
    const crm = adaptador(fetchImpl);
    await crm.crearNegocio(FILA_ESCRITURA, "demo_agendada");
    await crm.crearNegocio(FILA_ESCRITURA, "demo_agendada");
    await crm.moverNegocio("9001", "cliente");

    const gets = () => llamadasDe(fetchImpl).filter((l) => l.method === "GET" && l.url === URL_PIPELINES);
    expect(gets()).toHaveLength(1);

    await adaptador(fetchImpl).crearNegocio(FILA_ESCRITURA, "demo_agendada");
    expect(gets()).toHaveLength(2);
  });

  it("C12 · sin el pipeline Escritura en un clic no crea el negocio", async () => {
    const fetchImpl = crearFetch({ pipelines: SOLO_VENTAS });
    const crm = adaptador(fetchImpl);

    for (let i = 0; i < 2; i++) {
      const error = await crm.crearNegocio(FILA_ESCRITURA, "demo_agendada").then(
        () => null,
        (e: unknown) => e,
      );
      expect(error).toBeInstanceOf(Error);
      expect((error as Error).message).toContain("Escritura en un clic");
    }
    const llamadas = llamadasDe(fetchImpl);
    expect(llamadas.filter((l) => l.method === "POST" && l.url === URL_NEGOCIOS)).toHaveLength(0);
    expect(llamadas.filter((l) => l.method === "GET" && l.url === URL_PIPELINES)).toHaveLength(2);
  });

  it("C13 · una etapa sin etiqueta en el pipeline no escribe el negocio", async () => {
    const sinPerdido = crearFetch({ pipelines: PIPELINES_SIN_PERDIDO });
    await expect(adaptador(sinPerdido).moverNegocio("9001", "perdido")).rejects.toBeInstanceOf(Error);

    const completo = crearFetch();
    const crm = adaptador(completo);
    await expect(crm.crearNegocio(FILA_ESCRITURA, "calificado")).rejects.toBeInstanceOf(Error);
    await expect(crm.moverNegocio("9001", "calificado")).rejects.toBeInstanceOf(Error);

    for (const fn of [sinPerdido, completo]) {
      const escrituras = llamadasDe(fn).filter(
        (l) => l.url.startsWith(URL_NEGOCIOS) && (l.method === "PATCH" || l.method === "POST"),
      );
      expect(escrituras).toHaveLength(0);
    }
  });

  it("C14 · negociosModificadosDesde traduce la etapa y trae el email", async () => {
    const fetchImpl = crearFetch();
    const r = await adaptador(fetchImpl).negociosModificadosDesde(new Date("2026-12-15T10:00:00.000Z"));

    expect(r).toEqual([{ idExterno: "9001", etapa: "demo_hecha", email: "prueba@estudio.cl" }]);
    const busqueda = llamadasDe(fetchImpl).find((l) => l.method === "POST" && l.url === `${URL_NEGOCIOS}/search`);
    expect(busqueda).toBeDefined();
    const cuerpo = JSON.parse(busqueda?.body ?? "{}");
    const filtros = cuerpo.filterGroups[0].filters;
    expect(filtros).toContainEqual({ propertyName: "pipeline", operator: "EQ", value: "p-escritura" });
    expect(filtros).toContainEqual({ propertyName: "hs_lastmodifieddate", operator: "GTE", value: "1797328800000" });
  });

  it("C15 · no crea propiedades", () => {
    const claves17 = new Set([
      "email",
      "firstname",
      "phone",
      "company",
      "lifecyclestage",
      "iapro_rol",
      "iapro_tamano_empresa",
      "iapro_proceso_principal",
      "iapro_plazo",
      "iapro_calificacion",
      "iapro_paso_embudo",
      "iapro_consentimiento_marketing",
      "iapro_fecha_consentimiento",
      "iapro_utm_source",
      "iapro_utm_medium",
      "iapro_utm_campaign",
      "iapro_utm_content",
    ]);
    expect(registro.length).toBeGreaterThan(0);
    for (const l of registro) {
      expect(l.url).not.toContain("/crm/v3/properties");
      if (l.url === HUBSPOT_UPSERT_URL) {
        const props = JSON.parse(l.body ?? "{}").inputs[0].properties as Record<string, string>;
        for (const clave of Object.keys(props)) expect(claves17.has(clave)).toBe(true);
      }
    }
  });

  it("C19 · sin empresa el negocio lleva el nombre de la persona", async () => {
    const variantes: LeadRow[] = [
      sinClaves(FILA_ESCRITURA, "empresa"),
      { ...FILA_ESCRITURA, empresa: null },
      { ...FILA_ESCRITURA, empresa: "  " },
    ];
    for (const fila of variantes) {
      const fetchImpl = crearFetch();
      await adaptador(fetchImpl).crearNegocio(fila, "demo_agendada");
      const post = llamadasDe(fetchImpl).find((l) => l.method === "POST" && l.url === URL_NEGOCIOS);
      expect(post).toBeDefined();
      expect(JSON.parse(post?.body ?? "{}").properties.dealname).toBe("Cliente Prueba · Escritura en un clic");
    }

    const fetchSinNombre = crearFetch();
    await expect(
      adaptador(fetchSinNombre).crearNegocio(sinClaves(FILA_ESCRITURA, "empresa", "nombre"), "demo_agendada"),
    ).rejects.toBeInstanceOf(Error);
    expect(
      llamadasDe(fetchSinNombre).filter((l) => l.method === "POST" && l.url === URL_NEGOCIOS),
    ).toHaveLength(0);
  });
});

describe("RF-51 · negocio asociado a su contacto", () => {
  it("RF-51 · C9 · asocia el negocio al contacto por email", async () => {
    const fetchImpl = crearFetch();
    const r = await adaptador(fetchImpl).crearNegocio(FILA_ESCRITURA, "demo_agendada");

    expect(r).toEqual({ idExterno: "9001" });
    const llamadas = llamadasDe(fetchImpl);
    const posts = llamadas.filter((l) => l.method === "POST" && l.url === URL_NEGOCIOS);
    expect(posts).toHaveLength(1);
    const cuerpo = JSON.parse(posts[0].body ?? "{}");
    expect(cuerpo.properties).toEqual({
      dealname: "Estudio Prueba · Escritura en un clic",
      pipeline: "p-escritura",
      dealstage: "s-demo-agendada",
    });
    expect(cuerpo.associations).toHaveLength(1);
    expect(cuerpo.associations[0].to.id).toBe("501");
    expect(cuerpo.associations[0].types[0]).toEqual({ associationCategory: "HUBSPOT_DEFINED", associationTypeId: 3 });
    // el contacto se leyó por el email del lead, no por otro dato
    expect(
      llamadas.some((l) => l.method === "GET" && l.url.startsWith(`${BASE}/crm/v3/objects/contacts/prueba%40estudio.cl?`)),
    ).toBe(true);
    for (const l of llamadas) {
      expect(l.url).not.toContain("/crm/v3/properties");
      expect(l.headers.Authorization).toBe(`Bearer ${TOKEN}`);
    }
  });

  it("RF-51 · C10 · sin el pipeline lanza CrmSinPipeline", async () => {
    expect(CrmSinPipeline, "la clase de error existe").toBeDefined();
    const fetchImpl = crearFetch({ pipelines: SOLO_VENTAS });
    const error = await adaptador(fetchImpl)
      .crearNegocio(FILA_ESCRITURA, "demo_agendada")
      .then(
        () => null,
        (e: unknown) => e,
      );

    expect(error).toBeInstanceOf(Error);
    expect(error).toBeInstanceOf(CrmSinPipeline);
    expect((error as Error).message).toContain("Escritura en un clic");
    expect((error as Error).message).not.toContain(TOKEN);
    const llamadas = llamadasDe(fetchImpl);
    expect(llamadas.some((l) => l.method === "GET" && l.url === URL_PIPELINES)).toBe(true); // gemelo de presencia
    expect(llamadas.filter((l) => l.method === "POST" && l.url === URL_NEGOCIOS)).toHaveLength(0);
  });

  it("RF-51 · C10 · sin la etapa pedida lanza CrmSinPipeline y no escribe el negocio", async () => {
    const fetchImpl = crearFetch({ pipelines: PIPELINES_SIN_PERDIDO });
    const crm = adaptador(fetchImpl);
    const error = await crm.moverNegocio("9001", "perdido").then(
      () => null,
      (e: unknown) => e,
    );

    expect(error).toBeInstanceOf(CrmSinPipeline);
    expect(
      llamadasDe(fetchImpl).filter((l) => l.url.startsWith(URL_NEGOCIOS) && (l.method === "PATCH" || l.method === "POST")),
    ).toHaveLength(0);
  });
});

describe("etapas de venta", () => {
  it("las etapas del adaptador son las de ETAPAS_VENTA", () => {
    expect(ETAPAS_VENTA).toContain("calificado");
    expect(ETAPAS_VENTA).toContain("demo_agendada");
  });
});

probarContratoCrm("hubspot", (escenario) =>
  adaptador(escenario === "arriba" ? crearFetch() : crearFetchCaido()),
);
