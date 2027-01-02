// Las diez barreras de la réplica antes de cada escritura (Spec RF-74, RN-28, RN-30, RNF-09) y la guardia que las
// aplica. Todas fallan cerradas: ante un dato que falta o que no se entiende, no se escribe. Solo leen: la única red
// que usan es la de la base correcta (B-03), con dos GET sin cuerpo. Sin dependencias ni archivos de la app (RNF-10).

/** Los diez nombres de RF-74, en orden. */
export const BARRERAS = Object.freeze(
  [
    ["B-01", "ambiente"],
    ["B-02", "origen efectivo"],
    ["B-03", "base correcta"],
    ["B-04", "perfil del ambiente"],
    ["B-05", "marca del lead"],
    ["B-06", "red fuera del ambiente"],
    ["B-07", "sin correos"],
    ["B-08", "estado del lead"],
    ["B-09", "secretos del ambiente"],
    ["B-10", "nada se borra"],
  ].map(([id, nombre]) => Object.freeze({ id, nombre })),
);

/** En `production` el perfil es siempre este. Está en el código y ninguna configuración lo cambia (RN-28). */
export const PERFIL_PRODUCTION = "solo_lectura";

// Los resultados y sus códigos son los de `resultado.mjs` (Spec RF-67). Se repiten aquí porque este archivo solo
// puede usar módulos de Node.
const NO_CORRIO = "NO CORRIÓ";
const DETENIDO = "DETENIDO";
const CODIGO = Object.freeze({ [NO_CORRIO]: 1, [DETENIDO]: 3 });

const AMBIENTES = Object.freeze(["dev", "production"]);
const PERFILES_DEV = Object.freeze(["escribe", "solo_lectura"]);
const DESDES = Object.freeze(["pantalla", "fuera_de_pantalla", "supabase"]);
const LECTURAS = Object.freeze(["GET", "HEAD", "OPTIONS"]);
const MARCA_NOMBRE = "R\u00e9plica";

/** Lo único que cada lado puede escribir en la app (Spec RN-31, RF-44; diseño §6.2). */
const RUTAS_APP = Object.freeze({
  pantalla: Object.freeze(["/api/lead"]),
  fuera_de_pantalla: Object.freeze([
    "/api/calendly",
    "/api/recordatorios/enviado",
    "/api/salidas/pendientes",
    "/api/salidas/hecha",
  ]),
});

/** En el Supabase de pruebas solo se escribe en la memoria de la réplica (diseño §11.3). */
const RUTAS_MEMORIA = Object.freeze(["/rest/v1/replica_", "/storage/v1/object/replica/"]);

const SECRETOS_DEV = Object.freeze(["SUPABASE_URL", "SUPABASE_SECRET_KEY", "N8N_HMAC_SECRET", "CALENDLY_WEBHOOK_SECRET"]);
const SECRETOS_PRODUCTION = Object.freeze(["HUBSPOT_TOKEN", "BREVO_API_KEY", "CONVERSION_HMAC_SECRET"]);
const PREFIJO_PRODUCTION = "META_";

const ESPERA_RED_MS = 15_000;

function pasa() {
  return { ok: true };
}

function falla(id, causa) {
  const barrera = BARRERAS.find((b) => b.id === id);
  return { ok: false, barrera: barrera.id, nombre: barrera.nombre, causa };
}

function esObjeto(valor) {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

function textoLleno(valor) {
  return typeof valor === "string" && valor.trim() !== "";
}

/** La URL leída, o `null` si no es una URL. */
function leerUrl(valor) {
  if (typeof valor !== "string") return null;
  try {
    return new URL(valor);
  } catch {
    return null;
  }
}

/** El origen `https://…` de una URL, o `null` si no es una URL http(s). */
function origenDe(valor) {
  const url = leerUrl(valor);
  if (!url || (url.protocol !== "https:" && url.protocol !== "http:")) return null;
  return url.origin;
}

/** La única entrada de `perfiles` de este ambiente con una dirección válida, o `null`. */
function perfilDe(contexto) {
  if (!esObjeto(contexto) || !AMBIENTES.includes(contexto.ambiente) || !Array.isArray(contexto.perfiles)) return null;
  const entradas = contexto.perfiles.filter((p) => esObjeto(p) && p.nombre === contexto.ambiente);
  if (entradas.length !== 1) return null;
  const [perfil] = entradas;
  const url = leerUrl(perfil.direccion);
  if (!url || url.protocol !== "https:" || url.origin !== perfil.direccion) return null;
  return perfil;
}

/** El método en mayúsculas, o `null` si no viene. */
function metodoDe(escritura) {
  return esObjeto(escritura) && textoLleno(escritura.metodo) ? escritura.metodo.trim().toUpperCase() : null;
}

function esDominio(host, dominio) {
  return host === dominio || host.endsWith(`.${dominio}`);
}

/** El origen del Supabase de pruebas (`SUPABASE_URL`, https), o `null`. */
function origenSupabase(env) {
  if (!esObjeto(env) || !textoLleno(env.SUPABASE_URL)) return null;
  const url = leerUrl(env.SUPABASE_URL.trim());
  return url && url.protocol === "https:" ? url.origin : null;
}

/** Nombre de etapa apto para una causa: solo letras, números, guiones y guiones bajos. */
function nombreEtapa(etapa) {
  return typeof etapa?.nombre === "string" && /^[\p{L}\p{N}_-]{1,40}$/u.test(etapa.nombre) ? etapa.nombre : "sin nombre";
}

/**
 * Cuenta como escritura del lead toda escritura que no sea de la memoria de la réplica (`desde: "supabase"`): sin
 * `desde`, con uno desconocido o sin escritura, cuenta (falla cerrada; issue #162 §Respuestas RF-74 · nota).
 */
export function esEscrituraDelLead(escritura) {
  return !(esObjeto(escritura) && escritura.desde === "supabase");
}

/** B-01: el ambiente es `dev` o `production`, con una sola entrada y su dirección es un origen https exacto. */
export function barreraAmbiente(contexto) {
  if (!esObjeto(contexto) || !AMBIENTES.includes(contexto.ambiente)) {
    return falla("B-01", "el ambiente tiene que ser dev o production");
  }
  if (!perfilDe(contexto)) {
    return falla(
      "B-01",
      "el ambiente necesita una sola entrada en los perfiles, con una dirección https sin ruta ni barra final",
    );
  }
  return pasa();
}

/** B-02: la página (en pantalla) o el destino (fuera de pantalla) está en la dirección del perfil. */
export function barreraOrigen(contexto) {
  const escritura = contexto?.escritura;
  if (!esObjeto(escritura) || !DESDES.includes(escritura.desde)) {
    return falla("B-02", "la escritura no dice si sale de la pantalla, de fuera de la pantalla o de la memoria");
  }
  if (escritura.desde === "supabase") return pasa();
  const perfil = perfilDe(contexto);
  if (!perfil) return falla("B-02", "no hay una dirección válida del ambiente con que comparar");
  const origen = origenDe(escritura.desde === "pantalla" ? escritura.urlPagina : escritura.url);
  if (origen !== perfil.direccion) {
    return falla(
      "B-02",
      escritura.desde === "pantalla"
        ? "la página abierta no está en la dirección del ambiente"
        : "la escritura fuera de la pantalla no va a la dirección del ambiente",
    );
  }
  return pasa();
}

/** B-03: la app responde su salud con Supabase en `ok` y el Supabase de pruebas tiene la fila centinela. */
export async function barreraBase(contexto) {
  const perfil = perfilDe(contexto);
  if (!perfil) return falla("B-03", "no hay una dirección válida del ambiente para revisar la base");
  const supabase = origenSupabase(contexto.env);
  if (!supabase) return falla("B-03", "falta SUPABASE_URL con una dirección https");
  if (!textoLleno(contexto.env.SUPABASE_SECRET_KEY)) return falla("B-03", "falta SUPABASE_SECRET_KEY");
  if (!textoLleno(perfil.centinela?.email)) return falla("B-03", "el perfil del ambiente no trae el email centinela");
  if (typeof contexto.fetchImpl !== "function") return falla("B-03", "no hay cómo revisar la base por la red");

  try {
    const salud = await contexto.fetchImpl(`${perfil.direccion}/api/salud`, {
      method: "GET",
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(ESPERA_RED_MS),
    });
    const cuerpo = salud?.status === 200 ? await salud.json() : null;
    if (cuerpo?.supabase !== "ok") {
      return falla("B-03", "la salud de la app no dice que su Supabase esté bien");
    }
  } catch {
    return falla("B-03", "no se pudo leer la salud de la app");
  }

  try {
    const email = encodeURIComponent(perfil.centinela.email.trim());
    const leads = await contexto.fetchImpl(`${supabase}/rest/v1/leads?select=id&email=eq.${email}&limit=1`, {
      method: "GET",
      headers: { apikey: contexto.env.SUPABASE_SECRET_KEY, accept: "application/json" },
      signal: AbortSignal.timeout(ESPERA_RED_MS),
    });
    const filas = leads?.status === 200 ? await leads.json() : null;
    if (!Array.isArray(filas) || filas.length < 1) {
      return falla("B-03", "el Supabase de pruebas no tiene la fila centinela: puede ser otra base");
    }
  } catch {
    return falla("B-03", "no se pudo buscar la fila centinela en el Supabase de pruebas");
  }
  return pasa();
}

/** B-04: en `production` solo `solo_lectura` y ninguna escritura; en `dev`, `escribe` o `solo_lectura`. */
export function barreraPerfil(contexto) {
  const perfil = perfilDe(contexto);
  if (!perfil) return falla("B-04", "no hay un perfil válido para este ambiente");
  const hayEscritura = contexto.escritura !== undefined;
  if (contexto.ambiente === "production") {
    if (perfil.perfil !== PERFIL_PRODUCTION) return falla("B-04", "production solo admite el perfil solo_lectura");
    if (hayEscritura) return falla("B-04", "production es de solo lectura: no se escribe nada");
    return pasa();
  }
  if (!PERFILES_DEV.includes(perfil.perfil)) return falla("B-04", "el perfil del ambiente no es escribe ni solo_lectura");
  if (perfil.perfil === "solo_lectura" && hayEscritura) {
    return falla("B-04", "el perfil del ambiente es solo_lectura: no se escribe nada");
  }
  return pasa();
}

/** B-05: el email es del dominio de réplica del perfil y el nombre empieza con «Réplica» (Spec RN-30). */
export function barreraMarca(contexto) {
  const perfil = perfilDe(contexto);
  if (!perfil || !textoLleno(perfil.marca)) return falla("B-05", "el perfil del ambiente no trae su dominio de réplica");
  const lead = contexto.lead;
  if (!esObjeto(lead)) return falla("B-05", "no hay lead que revisar");
  const email = typeof lead.email === "string" ? lead.email.trim() : "";
  const partes = email.split("@");
  if (partes.length !== 2 || partes[0] === "" || partes[1].toLowerCase() !== perfil.marca.trim().toLowerCase()) {
    return falla("B-05", "el email del lead no es del dominio de réplica");
  }
  if (typeof lead.nombre !== "string" || !lead.nombre.normalize("NFC").startsWith(MARCA_NOMBRE)) {
    return falla("B-05", "el nombre del lead no empieza con «Réplica»");
  }
  return pasa();
}

/** B-06: nada a Meta, ningún POST a Calendly y ninguna escritura fuera de la app o de la memoria de la réplica. */
export function barreraRed(contexto) {
  const escritura = contexto?.escritura;
  const metodo = metodoDe(escritura);
  const url = leerUrl(escritura?.url);
  if (!metodo || !url) return falla("B-06", "la escritura no dice su método o su dirección");
  const host = url.hostname.toLowerCase();
  if (esDominio(host, "facebook.com") || esDominio(host, "facebook.net")) {
    return falla("B-06", "la réplica nunca habla con Meta");
  }
  if (metodo === "POST" && esDominio(host, "calendly.com")) {
    return falla("B-06", "la réplica nunca envía nada a Calendly");
  }
  if (LECTURAS.includes(metodo)) return pasa();
  const perfil = perfilDe(contexto);
  if (perfil && url.origin === perfil.direccion) return pasa();
  const supabase = origenSupabase(contexto.env);
  if (supabase && url.origin === supabase && RUTAS_MEMORIA.some((ruta) => url.pathname.startsWith(ruta))) {
    return pasa();
  }
  return falla("B-06", "la escritura va fuera de la app del ambiente y de la memoria de la réplica");
}

/** B-07: nada a Brevo y, hacia la app, solo las escrituras declaradas de cada lado (Spec RN-31). */
export function barreraSinCorreos(contexto) {
  const escritura = contexto?.escritura;
  const metodo = metodoDe(escritura);
  const url = leerUrl(escritura?.url);
  if (!metodo || !url) return falla("B-07", "la escritura no dice su método o su dirección");
  if (esDominio(url.hostname.toLowerCase(), "brevo.com")) return falla("B-07", "la réplica nunca manda correos");
  const perfil = perfilDe(contexto);
  if (!perfil) return falla("B-07", "no hay una dirección válida del ambiente con que comparar");
  if (url.origin !== perfil.direccion) return pasa();
  const rutas = Object.hasOwn(RUTAS_APP, escritura.desde) ? RUTAS_APP[escritura.desde] : [];
  if (metodo !== "POST" || !rutas.includes(url.pathname)) {
    return falla("B-07", "esa escritura hacia la app no está entre las que la réplica puede hacer");
  }
  return pasa();
}

function calza(estadoLead, aceptado) {
  if (aceptado === null) return estadoLead === null;
  if (!esObjeto(aceptado) || !esObjeto(estadoLead)) return false;
  if (estadoLead.paso_embudo !== aceptado.paso_embudo) return false;
  return aceptado.calificacion === undefined || estadoLead.calificacion === aceptado.calificacion;
}

/** B-08: el primer paso de una etapa solo escribe si el lead está en un estado que la etapa acepta. */
export function barreraEstadoLead(contexto) {
  const escritura = contexto?.escritura;
  if (!esObjeto(escritura)) return falla("B-08", "no hay escritura que revisar");
  if (escritura.desde === "supabase") return pasa();
  const etapa = escritura.etapa;
  if (!esObjeto(etapa) || !Array.isArray(etapa.acepta) || etapa.acepta.length === 0) {
    return falla("B-08", "la escritura no dice su etapa ni qué estados del lead acepta");
  }
  if (typeof etapa.primera !== "boolean") {
    return falla("B-08", `la etapa «${nombreEtapa(etapa)}» no dice si es su primer paso`);
  }
  if (etapa.primera && !etapa.acepta.some((aceptado) => calza(escritura.estadoLead, aceptado))) {
    return falla("B-08", `la etapa «${nombreEtapa(etapa)}» no acepta el estado en que está el lead`);
  }
  return pasa();
}

/** B-09: en `dev` están sus cuatro secretos; en ningún ambiente hay un secreto que solo es de `production`. */
export function barreraSecretos(contexto) {
  const env = contexto?.env;
  if (!esObjeto(contexto) || !AMBIENTES.includes(contexto.ambiente) || !esObjeto(env)) {
    return falla("B-09", "no hay variables del ambiente que revisar");
  }
  const ajenos = Object.keys(env).filter(
    (nombre) => SECRETOS_PRODUCTION.includes(nombre) || nombre.startsWith(PREFIJO_PRODUCTION),
  );
  if (ajenos.length > 0) {
    return falla("B-09", `hay variables que solo son de production: ${ajenos.join(", ")}`);
  }
  if (contexto.ambiente === "dev") {
    const faltan = SECRETOS_DEV.filter((nombre) => !textoLleno(env[nombre]));
    if (faltan.length > 0) return falla("B-09", `faltan variables del ambiente dev: ${faltan.join(", ")}`);
  }
  return pasa();
}

/** B-10: nunca un DELETE. */
export function barreraNadaSeBorra(contexto) {
  const metodo = metodoDe(contexto?.escritura);
  if (!metodo) return falla("B-10", "la escritura no dice su método");
  if (metodo === "DELETE") return falla("B-10", "la réplica nunca borra nada");
  return pasa();
}

/** Copia de solo lectura de los perfiles al crear la guardia; `null` si no se pueden copiar. */
function copiaCongelada(valor) {
  try {
    const copia = structuredClone(valor);
    const congelar = (v) => {
      if (typeof v === "object" && v !== null) {
        for (const hijo of Object.values(v)) congelar(hijo);
        Object.freeze(v);
      }
      return v;
    };
    return congelar(copia);
  } catch {
    return null;
  }
}

/**
 * La guardia de una corrida. `arrancar(lead?)` corre antes de abrir el navegador; `antesDeEscribir(escritura)`, antes
 * de cada escritura. La primera falla queda fija: es `DETENIDO` (3) si ya se autorizó una escritura del lead y
 * `NO CORRIÓ` (1) si no. La dirección es la de los perfiles al crearla; `env` se vuelve a leer en cada llamada.
 */
export function crearGuardia({ ambiente, perfiles, env, fetchImpl } = {}) {
  const perfilesFijos = copiaCongelada(perfiles);
  const enDev = ambiente === "dev";
  let fija = null;
  let escribioLead = false;
  let lead;

  const contextoDe = (extra) => ({ ambiente, perfiles: perfilesFijos, env, fetchImpl, lead, ...extra });

  function fijar(resultado) {
    if (!fija) {
      const tipo = escribioLead ? DETENIDO : NO_CORRIO;
      fija = Object.freeze({
        ok: false,
        resultado: tipo,
        codigo: CODIGO[tipo],
        barrera: resultado.barrera,
        nombre: resultado.nombre,
        causa: resultado.causa,
      });
    }
    return { ...fija };
  }

  async function evaluar(barreras, contexto) {
    for (const barrera of barreras) {
      const resultado = await barrera(contexto);
      // Otra llamada pudo fijar una falla mientras esta esperaba la red.
      if (fija) return { ...fija };
      if (resultado.ok !== true) return fijar(resultado);
    }
    return pasa();
  }

  return Object.freeze({
    async arrancar(leadRecibido) {
      if (fija) return { ...fija };
      lead = esObjeto(leadRecibido) ? { email: leadRecibido.email, nombre: leadRecibido.nombre } : undefined;
      const barreras = [barreraAmbiente, barreraPerfil, ...(enDev ? [barreraMarca] : []), barreraSecretos];
      return evaluar([...barreras, ...(enDev ? [barreraBase] : [])], contextoDe({}));
    },

    async antesDeEscribir(escritura) {
      if (fija) return { ...fija };
      const cuenta = esEscrituraDelLead(escritura);
      const barreras = [
        barreraAmbiente,
        barreraOrigen,
        barreraPerfil,
        ...(enDev ? [barreraMarca] : []),
        barreraRed,
        barreraSinCorreos,
        barreraEstadoLead,
        barreraSecretos,
        barreraNadaSeBorra,
        ...(enDev ? [barreraBase] : []),
      ];
      const resultado = await evaluar(barreras, contextoDe({ escritura }));
      if (resultado.ok === true && cuenta) escribioLead = true;
      return resultado;
    },
  });
}
