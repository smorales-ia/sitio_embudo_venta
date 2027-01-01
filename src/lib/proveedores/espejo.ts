/**
 * Adaptador `espejo` del CRM (Spec RF-93). Solo servidor y solo para el ambiente `dev`: se elige con
 * `CRM_PROVEEDOR=espejo` y manda a la función de borde `hubspot-espejo` (su dirección en `CRM_ESPEJO_URL`) las mismas
 * llamadas que el adaptador de HubSpot, con el mismo método, la misma ruta desde `/crm/v3/` y el mismo cuerpo. Así lo
 * que la app le mandaría al CRM queda en la tabla `hubspot_espejo` del Supabase de pruebas, y nada llega al portal
 * real (Spec RN-28).
 *
 * Reutiliza el adaptador de HubSpot sin cambiarlo (Spec RF-43): solo cambia a dónde va cada llamada. Nunca manda
 * `HUBSPOT_TOKEN` (Spec RNF-11): el `Bearer` es un texto fijo que no es secreto y la función no lo revisa. No ofrece
 * `estadoCorreoS1` (RF-61): el espejo no tiene ese dato.
 */
import type { ProveedorCrm } from "@/lib/proveedores/crm";
import { crearProveedorCrmHubspot } from "@/lib/proveedores/hubspot-crm";

/** Lo que el adaptador de HubSpot pone en su `Bearer` cuando habla con el espejo: no es un secreto. */
const BEARER_ESPEJO = "espejo-sin-token";

/** Desde aquí empieza la ruta de cada llamada del CRM, igual en HubSpot y en el espejo. */
const RAIZ_CRM = "/crm/v3/";

export interface OpcionesEspejoCrm {
  /** Dirección de la función `hubspot-espejo`, ya validada (empieza por `https://`). */
  url: string;
  fetchImpl?: typeof fetch;
  sleep?: (ms: number) => Promise<void>;
}

/** La dirección de la función sin barras al final: así ninguna llamada queda con `//crm`. */
const sinBarraFinal = (url: string) => url.replace(/\/+$/, "");

export function crearProveedorCrmEspejo(opciones: OpcionesEspejoCrm): ProveedorCrm {
  const base = sinBarraFinal(opciones.url.trim());
  const fetchReal = opciones.fetchImpl ?? fetch;

  // Lleva cada llamada del adaptador de HubSpot a la función: misma ruta desde /crm/v3/, mismo método y mismo cuerpo.
  const alEspejo: typeof fetch = (entrada, init) => {
    const url = entrada instanceof Request ? entrada.url : String(entrada);
    const desde = url.indexOf(RAIZ_CRM);
    if (desde < 0) return Promise.reject(new Error("La llamada al CRM no trae una ruta del CRM"));
    return fetchReal(`${base}${url.slice(desde)}`, init);
  };

  const hubspot = crearProveedorCrmHubspot({ token: BEARER_ESPEJO, fetchImpl: alEspejo, sleep: opciones.sleep });

  // Solo los cuatro métodos de la interfaz: sin estadoCorreoS1 (la salida importar_estado_s1 espera pendiente).
  return {
    upsertContacto: (lead) => hubspot.upsertContacto(lead),
    crearNegocio: (lead, etapa) => hubspot.crearNegocio(lead, etapa),
    moverNegocio: (idExterno, etapa) => hubspot.moverNegocio(idExterno, etapa),
    negociosModificadosDesde: (desde) => hubspot.negociosModificadosDesde(desde),
  };
}
