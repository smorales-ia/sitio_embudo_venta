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

  it("#173 · C10 · mueve el negocio a la etapa de etiqueta Lead", async () => {
    const fetchImpl = crearFetch();
    await adaptador(fetchImpl).moverNegocio("9001", "lead");

    const llamadas = llamadasDe(fetchImpl);
    const patches = llamadas.filter((l) => l.method === "PATCH");
    expect(patches).toHaveLength(1);
    expect(patches[0].url).toBe("https://api.hubapi.com/crm/v3/objects/deals/9001");
    expect(JSON.parse(patches[0].body ?? "{}")).toEqual({ properties: { dealstage: "s-lead" } });
    expect(patches[0].headers.Authorization).toBe(`Bearer ${TOKEN}`);
    // gemelo de presencia: el pipeline sí se consultó; nada crea una etapa ni una propiedad
    expect(llamadas.filter((l) => l.method === "GET" && l.url === URL_PIPELINES)).toHaveLength(1);
    expect(llamadas.filter((l) => l.method === "POST" && /\/crm\/v3\/(pipelines|properties)/.test(l.url))).toHaveLength(0);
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

// ---------------------------------------------------------------------------------------------
// RF-61 · el estado de S1: se lee una vez desde HubSpot y después se copia hacia allá desde Supabase
// ---------------------------------------------------------------------------------------------

const PROPIEDADES_CORREO = [
  "iapro_email_secuencia",
  "iapro_email_paso",
  "iapro_email_estado",
  "iapro_email_ultimo_envio",
  "iapro_email_ultima_apertura",
  "iapro_email_ultimo_clic",
  "iapro_email_clics",
  "iapro_email_agendo_desde",
  "iapro_interes",
];
/** Opciones de las propiedades de selección en el portal (Spec §2.1.1). */
const OPCIONES_CORREO: Record<string, string[]> = {
  iapro_email_secuencia: ["s1", "s2", "s3", "s4", "ninguna"],
  iapro_email_estado: ["activo", "terminado", "agendo", "baja", "rebote", "queja", "pausado"],
  iapro_interes: ["frio", "tibio", "caliente"],
};

/** Las propiedades que viajaron en el upsert del contacto al hacer `upsertContacto(fila)`. */
async function propiedadesEnviadas(fila: Record<string, string | number | boolean | null>) {
  const fetchImpl = crearFetch();
  // Supabase entrega `correo_paso` y `correo_clics` como números.
  await adaptador(fetchImpl).upsertContacto(fila as unknown as LeadRow);
  const envios = llamadasDe(fetchImpl).filter((l) => l.url === HUBSPOT_UPSERT_URL);
  expect(envios).toHaveLength(1);
  return JSON.parse(envios[0].body ?? "{}").inputs[0].properties as Record<string, string>;
}
const clavesDeCorreo = (props: Record<string, string>) =>
  Object.keys(props).filter((k) => k.startsWith("iapro_email_") || k === "iapro_interes");

describe("RF-61 · estado de correo en el adaptador de HubSpot", () => {
  it("C5 · lee el estado de S1 página por página y descarta valores que no son opción", async () => {
    const ENVIO = 1766750400000;
    const APERTURA = 1766836800000;
    const URL_BUSQUEDA = `${BASE}/crm/v3/objects/contacts/search`;
    const paginas = [
      {
        results: [
          {
            properties: {
              email: "Ana@Empresa-Prueba.cl",
              iapro_email_secuencia: "s1",
              iapro_email_paso: "3",
              iapro_email_estado: "activo",
              iapro_email_ultimo_envio: String(ENVIO),
              iapro_email_ultima_apertura: String(APERTURA),
              iapro_email_clics: "1",
              iapro_interes: "tibio",
            },
          },
        ],
        paging: { next: { after: "1" } },
      },
      {
        results: [
          {
            properties: {
              email: "beto@empresa-prueba.cl",
              iapro_email_secuencia: "s1",
              iapro_email_estado: "pendiente-raro",
            },
          },
        ],
      },
    ];
    let pagina = 0;
    const fetchImpl = vi.fn<typeof fetch>(async (url) =>
      String(url) === URL_BUSQUEDA ? json(200, paginas[pagina++] ?? { results: [] }) : json(404, {}),
    );

    const crm = adaptador(fetchImpl);
    expect(crm.estadoCorreoS1, "el adaptador ofrece estadoCorreoS1").toBeTypeOf("function");
    const r = await crm.estadoCorreoS1!();

    const llamadas = llamadasDe(fetchImpl);
    expect(llamadas).toHaveLength(2);
    for (const l of llamadas) {
      expect(l.method).toBe("POST");
      expect(l.url).toBe(URL_BUSQUEDA);
      expect(l.headers.Authorization).toBe(`Bearer ${TOKEN}`);
      const cuerpo = JSON.parse(l.body ?? "{}");
      expect(cuerpo.filterGroups[0].filters).toContainEqual(
        expect.objectContaining({ propertyName: "iapro_email_estado", operator: "HAS_PROPERTY" }),
      );
      expect(cuerpo.properties).toEqual(expect.arrayContaining(["email", ...PROPIEDADES_CORREO]));
    }
    expect(JSON.parse(llamadas[0].body ?? "{}")).not.toHaveProperty("after");
    expect(JSON.parse(llamadas[1].body ?? "{}").after).toBe("1");

    expect(r).toHaveLength(1);
    expect(r[0]).toMatchObject({
      email: "ana@empresa-prueba.cl",
      paso: 3,
      estado: "activo",
      ultimoEnvio: new Date(ENVIO).toISOString(),
      ultimaApertura: new Date(APERTURA).toISOString(),
      clics: 1,
      interes: "tibio",
    });
  });

  it("C17 · encola la copia al CRM: escribe las propiedades de correo", async () => {
    const props = await propiedadesEnviadas({
      email: "prueba@estudio.cl",
      nombre: "Cliente Prueba",
      empresa: "Estudio Prueba",
      calificacion: "califica",
      consentimiento_marketing: true,
      correo_secuencia: "s1",
      correo_paso: 3,
      correo_estado: "activo",
      correo_ultimo_envio: "2026-12-27T13:00:00.000Z",
      correo_ultima_apertura: "2026-12-28T13:00:00.000Z",
      correo_ultimo_clic: "2026-12-28T13:05:00.000Z",
      correo_clics: 2,
      correo_agendo_desde: null,
      interes: "tibio",
    });
    expect(props).toMatchObject({
      iapro_email_secuencia: "s1",
      iapro_email_paso: "3",
      iapro_email_estado: "activo",
      iapro_email_ultimo_envio: "2026-12-27T13:00:00.000Z",
      iapro_email_ultima_apertura: "2026-12-28T13:00:00.000Z",
      iapro_email_ultimo_clic: "2026-12-28T13:05:00.000Z",
      iapro_email_clics: "2",
      iapro_interes: "tibio",
      // Lo que ya mandaba se conserva.
      email: "prueba@estudio.cl",
      firstname: "Cliente Prueba",
      company: "Estudio Prueba",
      iapro_calificacion: "califica",
      iapro_consentimiento_marketing: "true",
    });
    expect(props).not.toHaveProperty("iapro_email_agendo_desde");
  });

  it("C18 · solo valores que son opción en HubSpot", async () => {
    const se = await propiedadesEnviadas({
      email: "prueba@estudio.cl",
      correo_secuencia: "se",
      correo_paso: 2,
      correo_estado: "convertido",
      correo_ultimo_envio: "2026-12-27T13:00:00.000Z",
      correo_clics: 1,
      interes: "caliente",
    });
    expect(se.email).toBe("prueba@estudio.cl");
    expect(clavesDeCorreo(se)).toEqual([]);

    const baja = await propiedadesEnviadas({
      email: "prueba@estudio.cl",
      correo_secuencia: "ninguna",
      correo_estado: "baja",
    });
    expect(baja).toMatchObject({ iapro_email_secuencia: "ninguna", iapro_email_estado: "baja" });

    const sinCorreo = await propiedadesEnviadas({ email: "prueba@estudio.cl", nombre: "Cliente Prueba" });
    expect(sinCorreo.firstname).toBe("Cliente Prueba");
    expect(Object.keys(sinCorreo).filter((k) => k.startsWith("iapro_email_"))).toEqual([]);

    const raro = await propiedadesEnviadas({
      email: "prueba@estudio.cl",
      correo_secuencia: "s1",
      correo_estado: "pendiente-raro",
      interes: "helado",
    });
    expect(raro.iapro_email_secuencia).toBe("s1");
    for (const props of [se, baja, sinCorreo, raro]) {
      for (const [clave, opciones] of Object.entries(OPCIONES_CORREO)) {
        if (props[clave] !== undefined) expect(opciones, clave).toContain(props[clave]);
      }
    }
  });
});

probarContratoCrm("hubspot", (escenario) =>
  adaptador(escenario === "arriba" ? crearFetch() : crearFetchCaido()),
);

describe("RF-94 · propiedades de contactos", () => {
  const URL_PROPIEDADES = `${BASE}/crm/v3/properties/contacts`;
  type ConLectura = { propiedadesFaltantes?: (nombres: readonly string[]) => Promise<string[]> };
  const lector = (fetchImpl: typeof fetch) => adaptador(fetchImpl) as ReturnType<typeof adaptador> & ConLectura;

  it("C16 · propiedadesFaltantes lee las propiedades de contactos sin exponer el token", async () => {
    const fetchImpl = vi.fn<typeof fetch>(async () => json(200, { results: [{ name: "iapro_rol" }, { name: "email" }] }));
    const crm = lector(fetchImpl);
    expect(typeof crm.propiedadesFaltantes).toBe("function");

    await expect(crm.propiedadesFaltantes!(["iapro_rol", "iapro_plazo"])).resolves.toEqual(["iapro_plazo"]);
    const llamadas = llamadasDe(fetchImpl);
    expect(llamadas).toHaveLength(1);
    expect(llamadas[0].method).toBe("GET");
    expect(llamadas[0].url).toBe(URL_PROPIEDADES);
    expect(new Headers(llamadas[0].headers).get("authorization")).toBe(`Bearer ${TOKEN}`);

    const prohibido = vi.fn<typeof fetch>(async () => json(403, { message: `sin permiso para ${TOKEN}` }));
    const sinRed = vi.fn<typeof fetch>(async () => {
      throw new TypeError(`fetch failed ${TOKEN}`);
    });
    for (const fallo of [prohibido, sinRed]) {
      const error = await lector(fallo)
        .propiedadesFaltantes!(["iapro_rol"])
        .then(
          () => null,
          (e: unknown) => e,
        );
      expect(error).toBeInstanceOf(Error);
      expect((error as Error).message).not.toContain(TOKEN);
      expect(fallo).toHaveBeenCalled();
    }
  });
});
