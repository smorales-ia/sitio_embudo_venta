/**
 * Respuesta automática de Instagram y Facebook (Spec RF-59 · §6.9). Meta avisa a `GET|POST /api/social/meta`; la app
 * verifica el aviso, decide qué responder y deja la respuesta en la cola de salida (`salidas`, destino `social`), que
 * n8n entrega con la API Graph (RN-15: n8n no decide).
 * - Comentario con la palabra ESCRITURA en una publicación de `publicaciones` → respuesta pública corta y DM con el
 *   enlace. Sin la palabra clave → solo queda anotado en `interacciones`, sin respuesta (Respuesta R7 del issue #142).
 * - Mensaje directo → el texto espontáneo con el enlace (sin palabra clave, R7).
 * - Cuenta propia, eco, publicación ajena, `id_externo` ya visto o un cambio que no es un comentario nuevo → nada.
 * Orden de escrituras (RO-06): primero las salidas, con clave recalculable, y después la fila de `interacciones`, que
 * marca el aviso como visto. De la persona se guarda solo lo que permite RN-23; los logs llevan solo eventos y estados.
 * Sin dependencias de Next.js, para probarla con fetch, reloj y logger simulados.
 */
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { social } from "@/content/social";
import { filaInteraccion } from "@/lib/interacciones";
import { encolarSalida, pedirSupabase, type OpcionesSalidas } from "@/lib/salidas";
import type { SupabaseConfig } from "@/lib/supabase";

type Logger = Pick<Console, "log" | "error">;

export type RedSocial = "instagram" | "facebook";

/** Dominio de los enlaces que salen por DM (Respuesta R1): fijo, porque un enlace ya enviado no se puede cambiar. */
const SITIO_ENLACES = "https://iapro.cl";

/** `utm_content` del enlace de un mensaje directo que no viene de ninguna publicación (spec de la tarea, P1). */
const UTM_CONTENT_DM = "dm";

/** Eventos de Meta por minuto que se procesan; el resto se acusa con 200 y se descarta (diseño §15). */
export const MAX_EVENTOS_POR_MINUTO = 60;
const VENTANA_MS = 60_000;

const ORIGEN_DM: Record<RedSocial, string> = { instagram: "ig_dm", facebook: "fb_dm" };

// ---------------------------------------------------------------------------------------------
// Piezas puras
// ---------------------------------------------------------------------------------------------

/**
 * True si el texto trae la palabra ESCRITURA completa, sin distinguir mayúsculas, tildes ni signos alrededor (R7).
 * «escrituras» o «reescritura» no cuentan: es otra palabra.
 */
export function contienePalabraClave(texto: string | null | undefined): boolean {
  if (!texto) return false;
  const limpio = texto.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
  return limpio.split(/[^\p{L}\p{N}]+/u).includes("escritura");
}

/** Enlace del DM a `/escritura` con sus UTM; sin `utmContent`, el enlace va sin él. */
export function enlaceDm(red: RedSocial, utmContent: string): string {
  const parametros = new URLSearchParams({
    utm_source: ORIGEN_DM[red],
    utm_medium: "social",
    utm_campaign: "escritura",
  });
  if (utmContent) parametros.set("utm_content", utmContent);
  return `${SITIO_ENLACES}/escritura?${parametros.toString()}`;
}

export interface Limitador {
  /** True si el evento entra en el cupo del minuto que corre (y lo cuenta). */
  permitir(ahora: Date): boolean;
}

/** Límite de eventos por minuto, en memoria del proceso (supuesto S8: tras un reinicio parte de cero). */
export function crearLimitador(maximo: number = MAX_EVENTOS_POR_MINUTO, ventanaMs: number = VENTANA_MS): Limitador {
  let inicio = Number.NEGATIVE_INFINITY;
  let cuenta = 0;
  return {
    permitir(ahora: Date) {
      const t = ahora.getTime();
      if (t - inicio >= ventanaMs) {
        inicio = t;
        cuenta = 0;
      }
      if (cuenta >= maximo) return false;
      cuenta += 1;
      return true;
    },
  };
}

/** Compara dos textos en tiempo constante: compara sus resúmenes, que siempre tienen el mismo largo. */
function igualesSeguro(a: string, b: string): boolean {
  return timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());
}

/** True si `X-Hub-Signature-256` es `sha256=<hex>` del HMAC-SHA256 del cuerpo crudo con el secreto de la app. */
export function verificarFirmaMeta(cuerpo: string, firma: string | null | undefined, secreto: string): boolean {
  if (!firma?.startsWith("sha256=")) return false;
  const hex = firma.slice("sha256=".length).trim();
  if (!/^[0-9a-f]+$/i.test(hex)) return false;
  const esperado = createHmac("sha256", secreto).update(cuerpo).digest();
  const recibido = Buffer.from(hex, "hex");
  return recibido.length === esperado.length && timingSafeEqual(recibido, esperado);
}

// ---------------------------------------------------------------------------------------------
// GET /api/social/meta (reto de verificación de Meta)
// ---------------------------------------------------------------------------------------------

export interface VerificacionMetaDeps {
  parametros: URLSearchParams;
  /** `META_VERIFY_TOKEN`; vacío = sin configurar (503). */
  tokenVerificacion: string | undefined;
  logger?: Logger;
}

export interface RespuestaTexto {
  status: number;
  body: string;
}

/** Devuelve `hub.challenge` tal cual solo si `hub.verify_token` es el token configurado; si no, 403. */
export function manejarVerificacionMeta(deps: VerificacionMetaDeps): RespuestaTexto {
  const logger = deps.logger ?? console;
  if (!deps.tokenVerificacion) {
    logger.error(JSON.stringify({ evento: "social_sin_config", falta: "META_VERIFY_TOKEN" }));
    return { status: 503, body: "" };
  }
  const recibido = deps.parametros.get("hub.verify_token");
  const modo = deps.parametros.get("hub.mode");
  if (modo !== "subscribe" || recibido === null || !igualesSeguro(recibido, deps.tokenVerificacion)) {
    return { status: 403, body: "" };
  }
  const reto = deps.parametros.get("hub.challenge");
  if (!reto) return { status: 400, body: "" };
  return { status: 200, body: reto };
}

// ---------------------------------------------------------------------------------------------
// POST /api/social/meta (avisos de comentarios y mensajes)
// ---------------------------------------------------------------------------------------------

export interface WebhookMetaDeps extends OpcionesSalidas {
  cuerpo: string;
  /** Encabezado `X-Hub-Signature-256`. */
  firma: string | null | undefined;
  /** `META_APP_SECRET`; vacío = sin configurar (503). */
  secreto: string | undefined;
  /** `leerConfigSupabase(process.env)`; `null` = sin configurar (503). */
  supabase: SupabaseConfig | null;
  /** Lo que devuelve `crearLimitador()`; el Route Handler usa uno solo para todo el proceso. */
  limitador: Limitador;
  ahora?: Date;
  logger?: Logger;
}

export interface RespuestaMeta {
  status: number;
  body: Record<string, unknown>;
}

const fallo = (status: number): RespuestaMeta => ({ status, body: { ok: false } });
const LISTO: RespuestaMeta = { status: 200, body: { ok: true } };

/** Ids de Meta que viajan en la carga `social` (`cargaSocialSchema`: solo dígitos y `_`). */
const idMeta = z.string().regex(/^[0-9_]+$/).max(200);
/** Ids que solo sirven de llave (`message.mid` no es numérico). */
const idLlave = z.string().min(1).max(500);
const textoOpcional = z.string().max(10_000).optional();

const avisoSchema = z.object({ object: z.enum(["instagram", "page"]), entry: z.array(z.unknown()) });

const entradaSchema = z.object({
  id: idMeta,
  changes: z.array(z.unknown()).optional(),
  messaging: z.array(z.unknown()).optional(),
});

const comentarioInstagramSchema = z.object({
  field: z.literal("comments"),
  value: z.object({
    id: idMeta,
    text: textoOpcional,
    from: z.object({ id: idMeta, username: z.string().max(200).optional() }),
    media: z.object({ id: idMeta }),
  }),
});

const comentarioFacebookSchema = z.object({
  field: z.literal("feed"),
  value: z.object({
    item: z.literal("comment"),
    verb: z.literal("add"),
    comment_id: idMeta,
    post_id: idMeta,
    message: textoOpcional,
    from: z.object({ id: idMeta, name: z.string().max(200).optional() }),
  }),
});

const mensajeSchema = z.object({
  sender: z.object({ id: idMeta }),
  recipient: z.object({ id: idMeta }).optional(),
  message: z.object({ mid: idLlave, text: textoOpcional, is_echo: z.boolean().optional() }),
});

/** Un comentario o mensaje de otra persona, con solo lo que RN-23 deja guardar. */
interface Evento {
  tipo: "comentario" | "mensaje";
  red: RedSocial;
  /** id del comentario o `mid` del mensaje: llave de `interacciones` y de las salidas. */
  idExterno: string;
  /** id de la persona en la red (a quien va el DM). */
  usuario: string;
  nombre: string | null;
  texto: string | null;
  /** `media.id` o `post_id`: con qué se busca la publicación (solo en comentarios). */
  publicacionExterna: string | null;
}

/** Saca los comentarios nuevos y los mensajes de otras personas; lo demás (propio, eco, edición, reacción) no cuenta. */
function leerEventos(object: "instagram" | "page", entradas: unknown[]): Evento[] {
  const red: RedSocial = object === "instagram" ? "instagram" : "facebook";
  const eventos: Evento[] = [];
  for (const cruda of entradas) {
    const entrada = entradaSchema.safeParse(cruda);
    if (!entrada.success) continue;
    const cuenta = entrada.data.id;

    for (const cambio of entrada.data.changes ?? []) {
      if (red === "instagram") {
        const c = comentarioInstagramSchema.safeParse(cambio);
        if (!c.success || c.data.value.from.id === cuenta) continue;
        const v = c.data.value;
        eventos.push({
          tipo: "comentario",
          red,
          idExterno: v.id,
          usuario: v.from.id,
          nombre: v.from.username ?? null,
          texto: v.text ?? null,
          publicacionExterna: v.media.id,
        });
      } else {
        const c = comentarioFacebookSchema.safeParse(cambio);
        if (!c.success || c.data.value.from.id === cuenta) continue;
        const v = c.data.value;
        eventos.push({
          tipo: "comentario",
          red,
          idExterno: v.comment_id,
          usuario: v.from.id,
          nombre: v.from.name ?? null,
          texto: v.message ?? null,
          publicacionExterna: v.post_id,
        });
      }
    }

    for (const item of entrada.data.messaging ?? []) {
      const m = mensajeSchema.safeParse(item);
      if (!m.success || m.data.message.is_echo === true || m.data.sender.id === cuenta) continue;
      eventos.push({
        tipo: "mensaje",
        red,
        idExterno: m.data.message.mid,
        usuario: m.data.sender.id,
        nombre: null,
        texto: m.data.message.text ?? null,
        publicacionExterna: null,
      });
    }
  }
  return eventos;
}

const publicacionSchema = z.object({ id: z.string().min(1), utm_content: z.string().nullable().optional() });

interface Contexto {
  config: SupabaseConfig;
  op: OpcionesSalidas;
  logger: Logger;
  ahora: Date;
}

/** Supabase no respondió: solo el paso, la red, el tipo, el estado y los intentos (nunca datos de la persona). */
function supabaseFallido(ctx: Contexto, evento: Evento, paso: string, r: { status?: number; attempts: number }) {
  ctx.logger.error(
    JSON.stringify({
      evento: "social_supabase_fallido",
      paso,
      red: evento.red,
      tipo: evento.tipo,
      status: r.status ?? null,
      intentos: r.attempts,
    }),
  );
}

const urlTabla = (config: SupabaseConfig, tabla: string, filtros: string) => `${config.url}/rest/v1/${tabla}?${filtros}`;

/** Una salida `social` de la respuesta; la clave se recalcula del aviso, así que repetirlo no la duplica. */
interface SalidaSocialNueva {
  tipo: "respuesta_comentario" | "dm";
  id: string;
  texto: string;
}

/** Procesa un evento; devuelve false si Supabase falló y Meta debe reintentar (502). */
async function procesarEvento(evento: Evento, ctx: Contexto): Promise<boolean> {
  const { config, op } = ctx;

  const visto = await pedirSupabase(
    urlTabla(config, "interacciones", `select=id&id_externo=eq.${encodeURIComponent(evento.idExterno)}&limit=1`),
    "GET",
    config,
    op,
  );
  if (!visto.ok) {
    supabaseFallido(ctx, evento, "leer_interacciones", visto);
    return false;
  }
  if (Array.isArray(visto.datos) && visto.datos.length > 0) return true;

  let publicacionId: string | null = null;
  let utmContent = UTM_CONTENT_DM;
  if (evento.tipo === "comentario") {
    const lectura = await pedirSupabase(
      urlTabla(
        config,
        "publicaciones",
        `select=id,utm_content&red=eq.${evento.red}&id_externo=eq.${encodeURIComponent(evento.publicacionExterna ?? "")}&limit=1`,
      ),
      "GET",
      config,
      op,
    );
    if (!lectura.ok) {
      supabaseFallido(ctx, evento, "leer_publicacion", lectura);
      return false;
    }
    const fila = publicacionSchema.safeParse(Array.isArray(lectura.datos) ? lectura.datos[0] : undefined);
    // Publicación ajena (o fila ilegible): no se responde ni se guarda nada (RF-59, supuesto S2).
    if (!fila.success) return true;
    publicacionId = fila.data.id;
    utmContent = fila.data.utm_content?.trim() ?? "";
  }

  const salidas: SalidaSocialNueva[] = [];
  let respuesta: string | null = null;
  if (evento.tipo === "mensaje") {
    respuesta = social.mensajeEspontaneo.replace("{enlace}", enlaceDm(evento.red, utmContent));
    salidas.push({ tipo: "dm", id: evento.usuario, texto: respuesta });
  } else if (contienePalabraClave(evento.texto)) {
    respuesta = social.comentarioPublico;
    salidas.push(
      { tipo: "respuesta_comentario", id: evento.idExterno, texto: social.comentarioPublico },
      {
        tipo: "dm",
        id: evento.usuario,
        texto: social.mensajeTrasComentario.replace("{enlace}", enlaceDm(evento.red, utmContent)),
      },
    );
  }

  // RO-06: primero lo que no se recalcula solo (las salidas), después la fila que da el aviso por visto.
  for (const salida of salidas) {
    const r = await encolarSalida(
      {
        destino: "social",
        tipo: salida.tipo,
        clave: `social:${evento.idExterno}:${salida.tipo}`,
        carga: { red: evento.red, id: salida.id, texto: salida.texto },
      },
      config,
      op,
    );
    if (!r.ok) {
      supabaseFallido(ctx, evento, "encolar", r);
      return false;
    }
  }

  // RN-23: la fila lleva solo los campos permitidos, aunque el evento de Meta traiga más.
  const fila = filaInteraccion({
    red: evento.red,
    tipo: evento.tipo,
    id_externo: evento.idExterno,
    publicacion_id: publicacionId,
    usuario_externo: evento.usuario,
    nombre_mostrado: evento.nombre,
    texto: evento.texto,
    respuesta,
    respondida_en: respuesta === null ? null : ctx.ahora.toISOString(),
  });
  const guardada = await pedirSupabase(
    urlTabla(config, "interacciones", "on_conflict=id_externo"),
    "POST",
    config,
    op,
    fila,
    "resolution=ignore-duplicates,return=minimal",
  );
  if (!guardada.ok) {
    supabaseFallido(ctx, evento, "guardar_interaccion", guardada);
    return false;
  }
  return true;
}

/**
 * Aviso de Meta, en este orden: secreto (503), firma sobre el cuerpo crudo (401), Supabase (503), JSON (400), forma
 * de Meta (otra cosa responde 200 sin escribir) y límite por minuto. Si Supabase falla en algún evento responde 502
 * para que Meta reintente; el reintento no duplica nada (claves de `salidas` e `id_externo` de `interacciones`).
 */
export async function manejarWebhookMeta(deps: WebhookMetaDeps): Promise<RespuestaMeta> {
  const logger = deps.logger ?? console;
  const ahora = deps.ahora ?? new Date();

  if (!deps.secreto) {
    logger.error(JSON.stringify({ evento: "social_sin_config", falta: "META_APP_SECRET" }));
    return fallo(503);
  }
  if (!verificarFirmaMeta(deps.cuerpo, deps.firma, deps.secreto)) return fallo(401);
  if (!deps.supabase) {
    logger.error(JSON.stringify({ evento: "social_sin_config", falta: "supabase" }));
    return fallo(503);
  }

  let datos: unknown;
  try {
    datos = JSON.parse(deps.cuerpo);
  } catch {
    return fallo(400);
  }
  const aviso = avisoSchema.safeParse(datos);
  if (!aviso.success) return LISTO;

  const ctx: Contexto = {
    config: deps.supabase,
    op: { fetchImpl: deps.fetchImpl, sleep: deps.sleep },
    logger,
    ahora,
  };

  let descartados = 0;
  let todoBien = true;
  for (const evento of leerEventos(aviso.data.object, aviso.data.entry)) {
    if (!deps.limitador.permitir(ahora)) {
      descartados += 1;
      continue;
    }
    if (!(await procesarEvento(evento, ctx))) todoBien = false;
  }
  if (descartados > 0) logger.error(JSON.stringify({ evento: "social_meta_limite", descartados }));

  return todoBien ? LISTO : fallo(502);
}
