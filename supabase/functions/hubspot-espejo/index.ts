/**
 * Función de borde `hubspot-espejo` (Spec RF-93 · TBD-22). Vive solo en el Supabase de pruebas, nunca en producción.
 *
 * Responde como HubSpot en las rutas del CRM que usa el adaptador de la app (upsert y lectura por email del contacto,
 * pipelines, crear, mover y buscar negocios) y guarda cada escritura tal cual llegó (método, ruta desde `/crm/v3/` y
 * cuerpo) en la tabla `hubspot_espejo`, para que la réplica la relea. Si no puede guardarla responde 503: para el
 * adaptador es un CRM caído y la cola de salida lo reintenta (RF-44). Las lecturas y la búsqueda no se guardan.
 *
 * Acepta cualquier `Bearer` y no lo revisa (se despliega sin verificación de JWT, en la última tanda): el adaptador
 * `espejo` nunca manda el token de HubSpot. Da a cada email el mismo id sin guardar estado, y la búsqueda de negocios
 * responde vacía porque en el espejo nadie mueve negocios a mano (RF-52 es del CRM real).
 *
 * Sin `import`: corre igual en Deno y en el `typecheck` y las pruebas de la app. El servidor arranca solo si existe
 * `Deno`, con la URL y la clave que Supabase le inyecta a la función (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`).
 */

export interface DependenciasEspejo {
  /** URL del proyecto de Supabase de pruebas. */
  supabaseUrl: string;
  /** Clave de servicio del proyecto: va solo en las cabeceras hacia su API, nunca en una respuesta. */
  clave: string;
  fetchImpl?: typeof fetch;
}

/** Mismas etiquetas que `PIPELINE_ESCRITURA` y `ETIQUETA_ETAPA` de `src/lib/proveedores/crm.ts` (Spec §6.1). */
const PIPELINE_ESCRITURA = "Escritura en un clic";
const ETAPAS: ReadonlyArray<{ id: string; label: string }> = [
  { id: "espejo-lead", label: "Lead" },
  { id: "espejo-demo-agendada", label: "Demo agendada" },
  { id: "espejo-demo-hecha", label: "Demo hecha" },
  { id: "espejo-prueba", label: "Prueba" },
  { id: "espejo-cliente", label: "Cliente" },
  { id: "espejo-perdido", label: "Perdido" },
];

const RAIZ_CRM = "/crm/v3/";
const RUTA_UPSERT = "/crm/v3/objects/contacts/batch/upsert";
const RUTA_CONTACTOS = "/crm/v3/objects/contacts/";
const RUTA_PIPELINES = "/crm/v3/pipelines/deals";
const RUTA_NEGOCIOS = "/crm/v3/objects/deals";
const RUTA_BUSQUEDA = "/crm/v3/objects/deals/search";
const NEGOCIO_POR_ID = /^\/crm\/v3\/objects\/deals\/(\d+)$/;

const responder = (status: number, cuerpo: unknown) =>
  new Response(JSON.stringify(cuerpo), { status, headers: { "Content-Type": "application/json" } });

const error = (status: number, message: string) => responder(status, { status: "error", message });

/** Id de solo dígitos, siempre el mismo para el mismo texto (FNV-1a de 32 bits): sin guardar estado. */
function idDe(texto: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < texto.length; i++) {
    h ^= texto.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return String((h >>> 0) + 1);
}

const idContacto = (email: string) => idDe(`contacto:${email.trim().toLowerCase()}`);

/** El cuerpo como JSON, o `undefined` si no se puede leer. */
async function leerJson(req: Request): Promise<unknown> {
  try {
    return JSON.parse(await req.text()) as unknown;
  } catch {
    return undefined;
  }
}

const esObjeto = (valor: unknown): valor is Record<string, unknown> =>
  typeof valor === "object" && valor !== null && !Array.isArray(valor);

/** Las mismas cabeceras que `cabecerasSupabase` de la app: la clave en `apikey` y, si es un JWT, también como Bearer. */
function cabecerasSupabase(clave: string): Record<string, string> {
  const cabeceras: Record<string, string> = {
    apikey: clave,
    "Content-Type": "application/json",
    Prefer: "return=minimal",
  };
  if (clave.startsWith("eyJ")) cabeceras.Authorization = `Bearer ${clave}`;
  return cabeceras;
}

/** Guarda la escritura tal cual en `hubspot_espejo`; `false` si Supabase no la guardó (sin exponer por qué). */
async function guardar(metodo: string, ruta: string, cuerpo: unknown, deps: DependenciasEspejo): Promise<boolean> {
  const base = deps.supabaseUrl.trim().replace(/\/+$/, "");
  if (!base || !deps.clave) return false;
  try {
    const res = await (deps.fetchImpl ?? fetch)(`${base}/rest/v1/hubspot_espejo`, {
      method: "POST",
      headers: cabecerasSupabase(deps.clave),
      body: JSON.stringify({ metodo, ruta, cuerpo }),
      signal: AbortSignal.timeout(10_000),
    });
    return res.ok;
  } catch {
    return false;
  }
}

const NO_GUARDO = () => error(503, "El espejo no pudo guardar la llamada");
const ILEGIBLE = () => error(400, "El cuerpo no es un JSON válido");

interface EntradaUpsert {
  id: string;
  properties?: Record<string, unknown>;
}

/** Las entradas del upsert por email; `null` si el cuerpo no tiene esa forma. */
function entradasUpsert(cuerpo: unknown): EntradaUpsert[] | null {
  if (!esObjeto(cuerpo) || !Array.isArray(cuerpo.inputs) || cuerpo.inputs.length === 0) return null;
  const entradas: EntradaUpsert[] = [];
  for (const entrada of cuerpo.inputs as unknown[]) {
    if (!esObjeto(entrada) || typeof entrada.id !== "string" || entrada.id === "") return null;
    entradas.push({ id: entrada.id, properties: esObjeto(entrada.properties) ? entrada.properties : undefined });
  }
  return entradas;
}

/** Atiende una llamada del adaptador como la atendería HubSpot y guarda cada escritura en `hubspot_espejo`. */
export async function manejarEspejo(req: Request, deps: DependenciasEspejo): Promise<Response> {
  const url = new URL(req.url);
  const desde = url.pathname.indexOf(RAIZ_CRM);
  if (desde < 0) return error(404, "Ruta no disponible en el espejo");
  const ruta = url.pathname.slice(desde);
  const metodo = req.method.toUpperCase();

  if (metodo === "POST" && ruta === RUTA_UPSERT) {
    const cuerpo = await leerJson(req);
    const entradas = cuerpo === undefined ? null : entradasUpsert(cuerpo);
    if (!entradas) return ILEGIBLE();
    if (!(await guardar(metodo, ruta, cuerpo, deps))) return NO_GUARDO();
    return responder(200, {
      status: "COMPLETE",
      results: entradas.map((entrada) => {
        const id = idContacto(entrada.id);
        return { id, properties: { ...entrada.properties, email: entrada.id, hs_object_id: id } };
      }),
    });
  }

  if (metodo === "GET" && ruta.startsWith(RUTA_CONTACTOS) && url.searchParams.get("idProperty") === "email") {
    let email: string;
    try {
      email = decodeURIComponent(ruta.slice(RUTA_CONTACTOS.length));
    } catch {
      return error(404, "Contacto no encontrado");
    }
    if (!email.includes("@") || email.includes("/")) return error(404, "Contacto no encontrado");
    const id = idContacto(email);
    return responder(200, { id, properties: { hs_object_id: id, email } });
  }

  if (metodo === "GET" && ruta === RUTA_PIPELINES) {
    return responder(200, { results: [{ id: "espejo-escritura", label: PIPELINE_ESCRITURA, stages: ETAPAS }] });
  }

  if (metodo === "POST" && ruta === RUTA_BUSQUEDA) {
    return responder(200, { results: [] });
  }

  if (metodo === "POST" && ruta === RUTA_NEGOCIOS) {
    const texto = await req.text();
    let cuerpo: unknown;
    try {
      cuerpo = JSON.parse(texto) as unknown;
    } catch {
      return ILEGIBLE();
    }
    if (!esObjeto(cuerpo)) return ILEGIBLE();
    if (!(await guardar(metodo, ruta, cuerpo, deps))) return NO_GUARDO();
    return responder(201, { id: idDe(`negocio:${texto}`), properties: cuerpo.properties ?? {} });
  }

  const negocio = NEGOCIO_POR_ID.exec(ruta);
  if (metodo === "PATCH" && negocio) {
    const cuerpo = await leerJson(req);
    if (!esObjeto(cuerpo)) return ILEGIBLE();
    if (!(await guardar(metodo, ruta, cuerpo, deps))) return NO_GUARDO();
    return responder(200, { id: negocio[1], properties: cuerpo.properties ?? {} });
  }

  return error(404, "Ruta no disponible en el espejo");
}

/** Lo único que la función usa de Deno: arrancar el servidor y leer sus dos variables. */
interface DenoMinimo {
  serve(manejador: (req: Request) => Response | Promise<Response>): unknown;
  env: { get(nombre: string): string | undefined };
}

const deno = (globalThis as unknown as { Deno?: DenoMinimo }).Deno;
if (deno) {
  deno.serve((req) =>
    manejarEspejo(req, {
      supabaseUrl: deno.env.get("SUPABASE_URL") ?? "",
      clave: deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "",
    }),
  );
}
