/**
 * Adaptador de HubSpot para la interfaz del CRM (Spec RF-43). Solo servidor.
 * Envuelve src/lib/hubspot.ts sin cambiarlo (upsert por email con los reintentos de RF-16) y suma los negocios del
 * pipeline «Escritura en un clic», buscado por etiqueta una vez por instancia. No crea propiedades, opciones,
 * pipelines ni etapas: eso se hace antes en HubSpot (skill plataforma-datos). Las llamadas de negocios no se
 * reintentan aquí: las reintenta la cola de salida (Spec RF-44).
 */
import {
  leerContactoPorEmail,
  leerContactoPorId,
  toHubSpotProperties,
  upsertContact,
  type HubSpotProperties,
  type UpsertOptions,
} from "@/lib/hubspot";
import { CALIFICACIONES, PASOS, PLAZOS, PROCESOS, ROLES, TAMANOS, type Lead } from "@/lib/lead";
import type { LeadRow } from "@/lib/supabase";
import {
  CrmSinPipeline,
  ETIQUETA_ETAPA,
  PIPELINE_ESCRITURA,
  type EtapaVenta,
  type NegocioModificado,
  type ProveedorCrm,
} from "@/lib/proveedores/crm";

const HUBSPOT_API = "https://api.hubapi.com";
const URL_PIPELINES = `${HUBSPOT_API}/crm/v3/pipelines/deals`;
const URL_NEGOCIOS = `${HUBSPOT_API}/crm/v3/objects/deals`;

/** Nombre del negocio (Respuesta RF-43 · P2): «<empresa o nombre> · Escritura en un clic». */
const SUFIJO_NEGOCIO = ` · ${PIPELINE_ESCRITURA}`;

/** Tope de páginas de la búsqueda de negocios (100 cada una), igual que buscarContactos. */
const MAX_PAGINAS = 50;

/** Asociación negocio → contacto definida por HubSpot (Spec RF-51, S5 de la spec): va en la misma llamada que lo crea. */
const ASOCIACION_CONTACTO = 3;

export interface OpcionesHubspotCrm {
  token: string;
  fetchImpl?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
}

interface PipelineEscritura {
  id: string;
  /** id de la etapa en HubSpot por su etiqueta. */
  idPorEtiqueta: Map<string, string>;
  /** Etapa de venta por el id de la etapa en HubSpot (solo las seis del pipeline). */
  etapaPorId: Map<string, EtapaVenta>;
}

const textoDe = (fila: LeadRow, columna: string): string | undefined => {
  const valor = fila[columna];
  return typeof valor === "string" && valor !== "" ? valor : undefined;
};

function opcionDe<T extends string>(opciones: readonly T[], valor: string | undefined): T | undefined {
  return valor !== undefined && (opciones as readonly string[]).includes(valor) ? (valor as T) : undefined;
}

/**
 * Propiedades de HubSpot de una fila de `leads`, con las mismas reglas de toHubSpotProperties: solo las 17 que existen
 * en el portal, y un valor de selección que no es opción de HubSpot se omite (Respuesta RF-43 · P1: el rol de la
 * oferta escritura queda solo en Supabase). Las columnas sin propiedad (oferta, etapa_venta…) no se leen.
 */
function propiedadesDeFila(fila: LeadRow, email: string): HubSpotProperties {
  const consentimiento = fila.consentimiento_marketing;
  const lead: Omit<Lead, "paso"> & { paso?: Lead["paso"] } = {
    email,
    paso: opcionDe(PASOS, textoDe(fila, "paso_embudo")),
    nombre: textoDe(fila, "nombre"),
    telefono: textoDe(fila, "telefono"),
    empresa: textoDe(fila, "empresa"),
    calificacion: opcionDe(CALIFICACIONES, textoDe(fila, "calificacion")),
    consentimientoMarketing: typeof consentimiento === "boolean" ? consentimiento : undefined,
    fechaConsentimiento: textoDe(fila, "fecha_consentimiento"),
    respuestas: {
      rol: opcionDe(ROLES, textoDe(fila, "rol")),
      tamano: opcionDe(TAMANOS, textoDe(fila, "tamano_empresa")),
      proceso: opcionDe(PROCESOS, textoDe(fila, "proceso_principal")),
      plazo: opcionDe(PLAZOS, textoDe(fila, "plazo")),
    },
    utm: {
      source: textoDe(fila, "utm_source"),
      medium: textoDe(fila, "utm_medium"),
      campaign: textoDe(fila, "utm_campaign"),
      content: textoDe(fila, "utm_content"),
    },
  };
  // Sin paso válido toHubSpotProperties no escribe iapro_paso_embudo ni lifecyclestage (solo lee `paso` si viene).
  return toHubSpotProperties(lead as Lead);
}

/** «<empresa> · Escritura en un clic»; sin empresa, con el nombre de la persona (Respuesta RF-43 · P2). */
function nombreNegocio(fila: LeadRow): string {
  const empresa = textoDe(fila, "empresa")?.trim();
  const nombre = textoDe(fila, "nombre")?.trim();
  const base = empresa || nombre;
  if (!base) throw new Error("El lead no trae empresa ni nombre: no se crea el negocio");
  return `${base}${SUFIJO_NEGOCIO}`;
}

/** Etiqueta de la etapa en el pipeline; `calificado` no tiene (Respuesta RF-43 · P4: no se escribe el negocio). */
function etiquetaDe(etapa: EtapaVenta): string {
  const etiqueta = ETIQUETA_ETAPA[etapa];
  if (!etiqueta) throw new Error(`La etapa ${etapa} no es etapa del pipeline «${PIPELINE_ESCRITURA}»`);
  return etiqueta;
}

export function crearProveedorCrmHubspot(opciones: OpcionesHubspotCrm): ProveedorCrm {
  const { token } = opciones;
  const opcionesHubspot: UpsertOptions = { token, fetchImpl: opciones.fetchImpl, sleep: opciones.sleep };
  let pipeline: Promise<PipelineEscritura> | null = null;

  // Como RF-17: sin token no se llama a HubSpot.
  const exigirToken = () => {
    if (!token) throw new Error("Falta el token de HubSpot: no se llama al CRM");
  };

  async function pedir(url: string, method: "GET" | "POST" | "PATCH", que: string, body?: unknown) {
    const fetchImpl = opciones.fetchImpl ?? fetch;
    let res: Response;
    try {
      res = await fetchImpl(url, {
        method,
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
        signal: AbortSignal.timeout(10_000),
      });
    } catch {
      throw new Error(`Error de red con HubSpot al ${que}`);
    }
    if (!res.ok) throw new Error(`HubSpot respondió ${res.status} al ${que}`);
    try {
      return (await res.json()) as unknown;
    } catch {
      throw new Error(`HubSpot devolvió una respuesta ilegible al ${que}`);
    }
  }

  async function cargarPipeline(): Promise<PipelineEscritura> {
    const datos = (await pedir(URL_PIPELINES, "GET", "leer los pipelines")) as {
      results?: Array<{ id?: unknown; label?: unknown; stages?: Array<{ id?: unknown; label?: unknown }> }>;
    };
    const encontrado = (datos.results ?? []).find((p) => p.label === PIPELINE_ESCRITURA);
    if (!encontrado || typeof encontrado.id !== "string") {
      // Configuración ausente, no fallo de entrega: la cola deja la salida pendiente sin gastar intentos (RN-16).
      throw new CrmSinPipeline(`No existe el pipeline «${PIPELINE_ESCRITURA}» en HubSpot`);
    }
    const idPorEtiqueta = new Map<string, string>();
    for (const etapa of encontrado.stages ?? []) {
      if (typeof etapa.id === "string" && typeof etapa.label === "string") idPorEtiqueta.set(etapa.label, etapa.id);
    }
    const etapaPorId = new Map<string, EtapaVenta>();
    for (const [etapa, etiqueta] of Object.entries(ETIQUETA_ETAPA) as Array<[EtapaVenta, string | null]>) {
      const id = etiqueta ? idPorEtiqueta.get(etiqueta) : undefined;
      if (id) etapaPorId.set(id, etapa);
    }
    return { id: encontrado.id, idPorEtiqueta, etapaPorId };
  }

  /** El pipeline se busca una vez por instancia; si falla, no queda en memoria y la próxima llamada lo vuelve a buscar. */
  function obtenerPipeline(): Promise<PipelineEscritura> {
    if (!pipeline) {
      const carga = cargarPipeline();
      pipeline = carga;
      carga.catch(() => {
        if (pipeline === carga) pipeline = null;
      });
    }
    return pipeline;
  }

  async function idEtapa(etapa: EtapaVenta): Promise<{ pipeline: string; etapa: string }> {
    const etiqueta = etiquetaDe(etapa);
    const p = await obtenerPipeline();
    const id = p.idPorEtiqueta.get(etiqueta);
    if (!id) throw new CrmSinPipeline(`El pipeline «${PIPELINE_ESCRITURA}» no tiene la etapa «${etiqueta}»`);
    return { pipeline: p.id, etapa: id };
  }

  /** Id del contacto del lead en HubSpot, por su email: el negocio se asocia a él (Spec RF-51). */
  async function idContactoPorEmail(email: string): Promise<string> {
    const lectura = await leerContactoPorEmail(email, ["hs_object_id"], opcionesHubspot);
    if (!lectura.ok) throw new Error(`HubSpot no devolvió el contacto (estado ${lectura.status ?? "sin respuesta"})`);
    const id = lectura.encontrado ? lectura.contacto.hs_object_id : undefined;
    // Todavía sin contacto (su salida `upsert_contacto` sigue pendiente): la cola lo reintenta en la pasada siguiente.
    if (!id) throw new Error("HubSpot no devolvió el id del contacto");
    return id;
  }

  const exigirId = (idExterno: string) => {
    if (!/^\d+$/.test(idExterno)) throw new Error("El id del negocio no es un id de HubSpot");
  };

  return {
    async upsertContacto(fila) {
      exigirToken();
      const email = textoDe(fila, "email");
      if (!email) throw new Error("El lead no trae email: no se escribe el contacto");

      const r = await upsertContact(propiedadesDeFila(fila, email), opcionesHubspot);
      if (!r.ok) {
        throw new Error(`HubSpot no guardó el contacto (estado ${r.status ?? "sin respuesta"}, ${r.attempts} intentos)`);
      }

      return { idExterno: await idContactoPorEmail(email) };
    },

    async crearNegocio(fila, etapa) {
      exigirToken();
      const dealname = nombreNegocio(fila);
      const email = textoDe(fila, "email");
      if (!email) throw new Error("El lead no trae email: no se crea el negocio");
      const ids = await idEtapa(etapa);
      const idContacto = await idContactoPorEmail(email);
      const datos = (await pedir(URL_NEGOCIOS, "POST", "crear el negocio", {
        properties: { dealname, pipeline: ids.pipeline, dealstage: ids.etapa },
        // El negocio nace asociado a su contacto: una sola llamada, sin pedirle nada más a la API (Spec RF-51).
        associations: [
          {
            to: { id: idContacto },
            types: [{ associationCategory: "HUBSPOT_DEFINED", associationTypeId: ASOCIACION_CONTACTO }],
          },
        ],
      })) as { id?: unknown };
      const id = typeof datos.id === "string" || typeof datos.id === "number" ? String(datos.id) : "";
      if (!id) throw new Error("HubSpot no devolvió el id del negocio");
      return { idExterno: id };
    },

    async moverNegocio(idExterno, etapa) {
      exigirToken();
      exigirId(idExterno);
      const ids = await idEtapa(etapa);
      await pedir(`${URL_NEGOCIOS}/${idExterno}`, "PATCH", "mover el negocio", {
        properties: { dealstage: ids.etapa },
      });
    },

    async negociosModificadosDesde(desde) {
      exigirToken();
      if (Number.isNaN(desde.getTime())) throw new Error("La fecha desde no es válida");
      const p = await obtenerPipeline();

      const modificados: Array<{ id: string; etapa: EtapaVenta }> = [];
      let after: string | undefined;
      for (let pagina = 0; pagina < MAX_PAGINAS; pagina++) {
        const datos = (await pedir(`${URL_NEGOCIOS}/search`, "POST", "buscar negocios", {
          filterGroups: [
            {
              filters: [
                { propertyName: "pipeline", operator: "EQ", value: p.id },
                { propertyName: "hs_lastmodifieddate", operator: "GTE", value: String(desde.getTime()) },
              ],
            },
          ],
          properties: ["dealstage"],
          limit: 100,
          ...(after !== undefined ? { after } : {}),
        })) as {
          results?: Array<{ id?: unknown; properties?: { dealstage?: unknown } }>;
          paging?: { next?: { after?: string } };
        };
        for (const negocio of datos.results ?? []) {
          const etapa =
            typeof negocio.properties?.dealstage === "string" ? p.etapaPorId.get(negocio.properties.dealstage) : undefined;
          // Solo las seis etapas del pipeline y los id de HubSpot; lo demás queda fuera.
          if (etapa && typeof negocio.id === "string" && /^\d+$/.test(negocio.id)) {
            modificados.push({ id: negocio.id, etapa });
          }
        }
        after = datos.paging?.next?.after;
        if (!after) break;
      }

      const resultado: NegocioModificado[] = [];
      for (const negocio of modificados) {
        const detalle = (await pedir(`${URL_NEGOCIOS}/${negocio.id}?associations=contacts`, "GET", "leer el negocio")) as {
          associations?: { contacts?: { results?: Array<{ id?: unknown }> } };
        };
        const idContacto = detalle.associations?.contacts?.results?.[0]?.id;
        // Un negocio sin contacto asociado no se puede llevar a un lead de Supabase: queda fuera.
        if (typeof idContacto !== "string" && typeof idContacto !== "number") continue;

        const lectura = await leerContactoPorId(String(idContacto), ["email"], opcionesHubspot);
        if (!lectura.ok) throw new Error(`HubSpot no devolvió el contacto del negocio (estado ${lectura.status ?? "sin respuesta"})`);
        const email = lectura.encontrado ? lectura.contacto.email : undefined;
        if (email) resultado.push({ idExterno: negocio.id, etapa: negocio.etapa, email });
      }
      return resultado;
    },
  };
}
