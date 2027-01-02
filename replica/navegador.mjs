// Navegador de la réplica (Spec RF-69, RN-29, RNF-06, RNF-09, RNF-10): un Chromium manejado por CDP, sin
// dependencias, que mira la landing a 375 px y que no puede escribir fuera del ambiente, llamar a Meta ni reservar en
// Calendly. El filtro corta cada petición prohibida y la anota sin su query ni su cuerpo. Solo módulos de Node 22.
import { spawn } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

/** Ancho del teléfono con que se mira cada pantalla (Spec RNF-06, RF-69). */
export const ANCHO_MOVIL = 375;

/** Alto de la ventana emulada: la Spec fija solo el ancho (spec de la tarea §8). */
const ALTO_MOVIL = 812;

const LECTURAS = Object.freeze(["GET", "HEAD", "OPTIONS"]);
const ESQUEMAS_WEB = Object.freeze(["http:", "https:"]);
const PATRONES = Object.freeze([Object.freeze({ urlPattern: "*", requestStage: "Request" })]);
/** Las órdenes CDP que `pestana.enviar` deja pasar: hoy solo la de `ocultarPorCdp` (issue #162 · INT-1). */
const ORDENES_DE_LA_PESTANA = Object.freeze(["Runtime.evaluate"]);
const EVENTO_PIXEL = /^[A-Za-z0-9_]{1,64}$/;
const ESPERA_CONEXION_MS = 15_000;

const permitida = () => ({ permitir: true, motivo: null });
const bloqueada = (motivo) => ({ permitir: false, motivo });

const esTexto = (v) => typeof v === "string" && v.trim() !== "";

/** Verdadero si `host` es `dominio` o un subdominio suyo (nunca `notdominio` ni `dominio.otro`). */
function esDominioOSub(host, dominio) {
  return host === dominio || host.endsWith(`.${dominio}`);
}

/** Meta: el host exacto `connect.facebook.net` y `facebook.com` con sus subdominios (spec S3). */
function esMeta(host) {
  return host === "connect.facebook.net" || esDominioOSub(host, "facebook.com");
}

function esLectura(metodo) {
  return LECTURAS.includes(metodo);
}

/** El origen del ambiente (`URL.origin`, esquema http o https) o `null` si no se entiende. */
function origenDe(texto) {
  if (!esTexto(texto)) return null;
  try {
    const url = new URL(texto);
    return ESQUEMAS_WEB.includes(url.protocol) ? url.origin : null;
  } catch {
    return null;
  }
}

/**
 * Dice si una petición del navegador pasa o se corta, y por qué: `pixel`, `calendly_post`, `fuera_del_origen` o
 * `no_reconocida`. Lectura = GET, HEAD u OPTIONS; toda otra es escritura y pasa solo hacia el origen exacto del
 * ambiente. Pura: sin red ni estado. Nunca lanza: ante cualquier duda, bloquea (RNF-09).
 */
export function decidirPeticion(peticion, origen) {
  try {
    const metodo = peticion?.metodo;
    const texto = peticion?.url;
    if (!esTexto(metodo) || !esTexto(texto)) return bloqueada("no_reconocida");
    let url;
    try {
      url = new URL(texto);
    } catch {
      return bloqueada("no_reconocida");
    }
    const verbo = metodo.trim().toUpperCase();
    const host = url.hostname.toLowerCase();

    if (esMeta(host)) return bloqueada("pixel");
    if (verbo === "POST" && esDominioOSub(host, "calendly.com")) return bloqueada("calendly_post");
    if (esLectura(verbo)) return permitida();

    if (!ESQUEMAS_WEB.includes(url.protocol)) return bloqueada("no_reconocida");
    const delAmbiente = origenDe(origen);
    if (delAmbiente === null) return bloqueada("no_reconocida");
    return url.origin === delAmbiente ? permitida() : bloqueada("fuera_del_origen");
  } catch {
    return bloqueada("no_reconocida");
  }
}

/** Método, origen y ruta de una petición, sin query ni cuerpo (innegociable 1 de CLAUDE.md). */
function describir(metodo, texto) {
  const verbo = esTexto(metodo) ? metodo.trim().toUpperCase() : null;
  try {
    const url = new URL(texto);
    if (!ESQUEMAS_WEB.includes(url.protocol)) return { metodo: verbo, origen: url.protocol, ruta: null };
    return { metodo: verbo, origen: url.origin, ruta: url.pathname };
  } catch {
    return { metodo: verbo, origen: null, ruta: null };
  }
}

/** El evento del Pixel que trae el parámetro `ev`, o `null`. */
function eventoPixel(texto) {
  try {
    const ev = new URL(texto).searchParams.get("ev");
    return ev !== null && EVENTO_PIXEL.test(ev) ? ev : null;
  } catch {
    return null;
  }
}

/** Espera `promesa` hasta `ms`; al pasar el tope rechaza con `mensaje` (la misma forma de `topes.mjs` · conTope). */
function conTope(promesa, ms, mensaje) {
  let temporizador;
  const tope = new Promise((_, rechazar) => {
    temporizador = setTimeout(() => rechazar(new Error(mensaje)), ms);
  });
  return Promise.race([Promise.resolve(promesa), tope]).finally(() => clearTimeout(temporizador));
}

const esTope = (ms) => typeof ms === "number" && Number.isFinite(ms) && ms > 0;

/**
 * Abre una pestaña en el Chromium que ya conecta `cdp` (`{ send(metodo, params, sessionId), on(evento, fn) }`), con
 * el filtro de red y los 375 px puestos antes de la primera navegación. Si alguno de esos pasos falla, rechaza y no
 * navega. Cada escritura que el filtro deja pasar avisa a `alEscribir({ metodo, origen, ruta })` y espera su promesa
 * antes de seguir; si el aviso falla, la petición se corta (RNF-09). Las tandas C y D suman métodos a la pestaña.
 */
export async function crearPestana({ cdp, origen, topeMs, alEscribir } = {}) {
  if (typeof cdp?.send !== "function" || typeof cdp?.on !== "function") {
    throw new Error("no hay conexión con el navegador");
  }
  const delAmbiente = origenDe(origen);
  if (delAmbiente === null) throw new Error("el origen del ambiente no es válido");
  if (!esTope(topeMs)) throw new Error("la pestaña necesita un tope de espera");
  if (alEscribir !== undefined && alEscribir !== null && typeof alEscribir !== "function") {
    throw new Error("el aviso de escritura no es una función");
  }

  const sesiones = new Set();
  const anotaciones = [];
  const pixel = [];
  const hallazgos = [];
  const esperasDeCarga = new Set();
  let sesion = null;
  let targetId = null;
  let cerrada = false;

  const enviar = (metodo, params, sessionId) =>
    conTope(cdp.send(metodo, params, sessionId), topeMs, `el navegador no respondió ${metodo} en ${topeMs} ms`);
  const sinFallar = (promesa) => Promise.resolve(promesa).catch(() => {});

  const cortar = (requestId, sessionId) =>
    sinFallar(cdp.send("Fetch.failRequest", { requestId, errorReason: "BlockedByClient" }, sessionId));
  const seguir = (requestId, sessionId) => sinFallar(cdp.send("Fetch.continueRequest", { requestId }, sessionId));

  function anotar(motivo, descripcion) {
    anotaciones.push({ motivo, ...descripcion });
  }

  async function filtrar(params, sessionId) {
    const requestId = params?.requestId;
    if (!esTexto(requestId)) return;
    try {
      const metodo = params.request?.method;
      const url = params.request?.url;
      const decision = decidirPeticion({ metodo, url }, delAmbiente);
      const descripcion = describir(metodo, url);
      if (!decision.permitir) {
        anotar(decision.motivo, descripcion);
        if (decision.motivo === "pixel") {
          pixel.push({ evento: eventoPixel(url), estado: "intentado", origen: descripcion.origen, ruta: descripcion.ruta });
        }
        return cortar(requestId, sessionId);
      }
      if (!esLectura(descripcion.metodo) && typeof alEscribir === "function") {
        try {
          await conTope(Promise.resolve(alEscribir({ ...descripcion })), topeMs, "el aviso de escritura no terminó");
        } catch {
          anotar("no_reconocida", descripcion);
          return cortar(requestId, sessionId);
        }
      }
      return seguir(requestId, sessionId);
    } catch {
      return cortar(requestId, sessionId);
    }
  }

  /** Un `iframe` o un worker adjunto: el mismo filtro antes de que corra; si no se puede, se suelta sin correr. */
  async function adjuntar(params, padre) {
    const hijo = params?.sessionId;
    if (!esTexto(hijo)) return;
    sesiones.add(hijo);
    try {
      await enviar("Fetch.enable", { patterns: PATRONES }, hijo);
      await enviar("Target.setAutoAttach", { autoAttach: true, waitForDebuggerOnStart: true, flatten: true }, hijo);
    } catch {
      sesiones.delete(hijo);
      await sinFallar(cdp.send("Target.detachFromTarget", { sessionId: hijo }, padre));
      return;
    }
    if (params.waitingForDebugger) await sinFallar(cdp.send("Runtime.runIfWaitingForDebugger", {}, hijo));
  }

  cdp.on("Fetch.requestPaused", (params, sessionId) => {
    if (!sesiones.has(sessionId)) return;
    void filtrar(params, sessionId);
  });
  cdp.on("Target.attachedToTarget", (params, sessionId) => {
    if (cerrada || !sesiones.has(sessionId)) return;
    void adjuntar(params, sessionId);
  });
  cdp.on("Target.detachedFromTarget", (params, sessionId) => {
    if (sesiones.has(sessionId) && esTexto(params?.sessionId)) sesiones.delete(params.sessionId);
  });
  cdp.on("Page.loadEventFired", (_params, sessionId) => {
    if (sessionId !== sesion) return;
    for (const avisar of [...esperasDeCarga]) avisar();
  });

  try {
    ({ targetId } = await enviar("Target.createTarget", { url: "about:blank" }));
    if (!esTexto(targetId)) throw new Error("el navegador no abrió la pestaña");
    const adjunta = await enviar("Target.attachToTarget", { targetId, flatten: true });
    if (!esTexto(adjunta?.sessionId)) throw new Error("el navegador no entregó la sesión de la pestaña");
    sesion = adjunta.sessionId;
    sesiones.add(sesion);
    await enviar("Fetch.enable", { patterns: PATRONES }, sesion);
    await enviar(
      "Emulation.setDeviceMetricsOverride",
      { width: ANCHO_MOVIL, height: ALTO_MOVIL, deviceScaleFactor: 2, mobile: true },
      sesion,
    );
    await enviar("Target.setAutoAttach", { autoAttach: true, waitForDebuggerOnStart: true, flatten: true }, sesion);
    await enviar("Page.enable", {}, sesion);
  } catch (error) {
    cerrada = true;
    sesiones.clear();
    if (esTexto(targetId)) await sinFallar(enviar("Target.closeTarget", { targetId }));
    throw new Error(`no se pudo preparar la pestaña: ${error instanceof Error ? error.message : "error desconocido"}`);
  }

  const pestana = {
    /** Va a `url` y espera su carga hasta el tope. El error nombra solo la ruta, nunca la query. */
    async navegar(url) {
      if (cerrada) throw new Error("la pestaña está cerrada");
      const { ruta } = describir("GET", url);
      const nombre = ruta ?? "una dirección que no se entiende";
      if (ruta === null) throw new Error(`no se puede navegar a ${nombre}`);
      let avisar;
      const carga = new Promise((resolver) => {
        avisar = resolver;
        esperasDeCarga.add(avisar);
      });
      try {
        await conTope(
          (async () => {
            const respuesta = await cdp.send("Page.navigate", { url }, sesion);
            if (esTexto(respuesta?.errorText)) throw new Error(`no se pudo abrir ${nombre}`);
            await carga;
          })(),
          topeMs,
          `${nombre} no cargó en ${topeMs} ms`,
        );
      } catch (error) {
        const causa = error instanceof Error && error.message.includes(nombre) ? error.message : `no se pudo abrir ${nombre}`;
        throw new Error(causa);
      } finally {
        esperasDeCarga.delete(avisar);
      }
    },

    /** Mide el ancho del documento; si pasa de 375 px deja un hallazgo con la pantalla y el ancho y lo devuelve. */
    async revisarAncho(pantalla) {
      const respuesta = await enviar(
        "Runtime.evaluate",
        {
          expression:
            "Math.max(document.documentElement ? document.documentElement.scrollWidth : 0, document.body ? document.body.scrollWidth : 0)",
          returnByValue: true,
        },
        sesion,
      );
      const ancho = respuesta?.result?.value;
      if (typeof ancho !== "number" || !Number.isFinite(ancho) || respuesta?.exceptionDetails) {
        throw new Error(`no se pudo medir el ancho de ${pantalla}`);
      }
      if (ancho <= ANCHO_MOVIL) return null;
      const hallazgo = { pantalla, ancho, maximo: ANCHO_MOVIL };
      hallazgos.push(hallazgo);
      return { ...hallazgo };
    },

    /** La imagen de la pantalla, en PNG (respuesta RF-69 · P2: sin argumento). */
    async foto() {
      const respuesta = await enviar("Page.captureScreenshot", { format: "png" }, sesion);
      if (!esTexto(respuesta?.data)) throw new Error("el navegador no entregó la imagen de la pantalla");
      return Buffer.from(respuesta.data, "base64");
    },

    /**
     * Manda una orden CDP en la sesión de la pestaña, con el mismo tope (issue #162 · INT-1; la usa `ocultarPorCdp`).
     * Solo admite las órdenes de `ORDENES_DE_LA_PESTANA`: otra rechaza sin mandar nada, para que una etapa no pueda
     * apagar el filtro ni soltar un `iframe` (RF-69, RNF-09: falla cerrada).
     */
    enviar: (metodo, params = {}) => {
      if (cerrada) return Promise.reject(new Error("la pestaña está cerrada"));
      if (!ORDENES_DE_LA_PESTANA.includes(metodo)) return Promise.reject(new Error("la pestaña no admite esa orden"));
      return enviar(metodo, params, sesion);
    },

    /** Cierra la pestaña. Se puede llamar más de una vez y nunca rechaza. */
    async cerrar() {
      if (cerrada) return;
      cerrada = true;
      await sinFallar(enviar("Target.closeTarget", { targetId }));
      sesiones.clear();
    },

    /** Las peticiones cortadas: motivo, método, origen y ruta. */
    anotaciones: () => anotaciones.map((a) => ({ ...a })),
    /** Los eventos del Pixel: siempre `intentado`, nunca enviados. */
    pixel: () => pixel.map((p) => ({ ...p })),
    /** Las pantallas más anchas que 375 px. */
    hallazgos: () => hallazgos.map((h) => ({ ...h })),
  };
  return pestana;
}

/** Texto de un mensaje del socket (texto, `Buffer` o `ArrayBuffer`). */
function textoDe(data) {
  if (typeof data === "string") return data;
  try {
    return Buffer.from(data).toString("utf8");
  } catch {
    return "";
  }
}

/**
 * Transporte CDP sobre el `WebSocket` de Node 22 (sin paquetes): empareja cada respuesta con su orden por `id`,
 * rechaza las que vuelven con error y las pendientes al cerrarse el socket, y reparte los eventos como
 * `fn(params, sessionId)`. Resuelve `{ send, on, cerrar }` cuando el socket abre.
 */
export function conectarCdp({ url, WebSocketImpl = globalThis.WebSocket, topeMs = ESPERA_CONEXION_MS } = {}) {
  if (!esTexto(url) || !/^wss?:\/\//.test(url)) return Promise.reject(new Error("la dirección del navegador no es válida"));
  if (typeof WebSocketImpl !== "function") return Promise.reject(new Error("no hay WebSocket con qué conectar"));
  if (!esTope(topeMs)) return Promise.reject(new Error("la conexión necesita un tope de espera"));

  const pendientes = new Map();
  const oyentes = new Map();
  let siguiente = 0;
  let cerrado = false;
  let socket;
  try {
    socket = new WebSocketImpl(url);
  } catch {
    return Promise.reject(new Error("no se pudo conectar con el navegador"));
  }

  const escuchar = (tipo, fn) => {
    if (typeof socket.addEventListener === "function") socket.addEventListener(tipo, fn);
    else socket[`on${tipo}`] = fn;
  };

  function alCerrar() {
    if (cerrado) return;
    cerrado = true;
    for (const { rechazar } of pendientes.values()) rechazar(new Error("se cerró la conexión con el navegador"));
    pendientes.clear();
  }

  escuchar("message", (evento) => {
    let mensaje;
    try {
      mensaje = JSON.parse(textoDe(evento?.data));
    } catch {
      return;
    }
    if (mensaje === null || typeof mensaje !== "object") return;
    if (typeof mensaje.id === "number") {
      const pendiente = pendientes.get(mensaje.id);
      if (!pendiente) return;
      pendientes.delete(mensaje.id);
      if (mensaje.error) {
        const detalle = typeof mensaje.error.message === "string" ? mensaje.error.message.slice(0, 200) : "sin detalle";
        pendiente.rechazar(new Error(`${pendiente.metodo} falló: ${detalle}`));
      } else {
        pendiente.resolver(mensaje.result ?? {});
      }
      return;
    }
    if (typeof mensaje.method === "string") {
      for (const fn of oyentes.get(mensaje.method) ?? []) {
        try {
          fn(mensaje.params ?? {}, mensaje.sessionId);
        } catch {
          // Un oyente que falla no corta a los demás.
        }
      }
    }
  });
  escuchar("close", alCerrar);

  const cdp = {
    send(metodo, params = {}, sessionId) {
      if (cerrado) return Promise.reject(new Error("se cerró la conexión con el navegador"));
      const id = ++siguiente;
      return new Promise((resolver, rechazar) => {
        pendientes.set(id, { metodo, resolver, rechazar });
        try {
          socket.send(JSON.stringify({ id, method: metodo, params, ...(sessionId ? { sessionId } : {}) }));
        } catch {
          pendientes.delete(id);
          rechazar(new Error(`no se pudo enviar ${metodo}`));
        }
      });
    },
    on(evento, fn) {
      if (typeof fn === "function") oyentes.set(evento, [...(oyentes.get(evento) ?? []), fn]);
    },
    cerrar() {
      try {
        socket.close();
      } catch {
        // Ya estaba cerrado.
      }
      alCerrar();
    },
  };

  const abierto = new Promise((resolver, rechazar) => {
    escuchar("open", () => resolver(cdp));
    escuchar("error", () => rechazar(new Error("no se pudo conectar con el navegador")));
    escuchar("close", () => rechazar(new Error("se cerró la conexión con el navegador")));
  });
  return conTope(abierto, topeMs, `el navegador no aceptó la conexión en ${topeMs} ms`).catch((error) => {
    cdp.cerrar();
    throw error;
  });
}

/**
 * Arranca Chromium sin cabeza con su puerto de depuración y un perfil temporal, y resuelve `{ wsUrl, cerrar }` con
 * la dirección `ws://` que escribe en su salida de errores. Si termina antes o no la escribe a tiempo, rechaza (y en
 * el segundo caso lo termina).
 */
export async function lanzarChromium({ ruta, topeMs, spawnImpl = spawn } = {}) {
  if (!esTexto(ruta)) throw new Error("falta la ruta de Chromium");
  if (!esTope(topeMs)) throw new Error("lanzar Chromium necesita un tope de espera");
  if (typeof spawnImpl !== "function") throw new Error("no hay con qué lanzar Chromium");

  const perfil = await mkdtemp(join(tmpdir(), "replica-chromium-"));
  const borrarPerfil = () => rm(perfil, { recursive: true, force: true }).catch(() => {});
  const args = [
    "--headless=new",
    "--remote-debugging-port=0",
    `--user-data-dir=${perfil}`,
    "--no-first-run",
    "--no-default-browser-check",
    "--disable-background-networking",
    "--disable-component-update",
    "--disable-sync",
    "--disable-extensions",
    "--mute-audio",
    "about:blank",
  ];

  let proceso;
  try {
    proceso = spawnImpl(ruta, args, { stdio: ["ignore", "ignore", "pipe"] });
  } catch {
    await borrarPerfil();
    throw new Error("no se pudo lanzar Chromium");
  }

  let termino = false;
  const terminado = new Promise((resolver) => {
    proceso.once?.("exit", () => {
      termino = true;
      resolver();
    });
  });

  let salida = "";
  let alLeer;
  const direccion = new Promise((resolver, rechazar) => {
    alLeer = (trozo) => {
      salida = (salida + String(trozo)).slice(-8192);
      const hallada = /DevTools listening on (ws:\/\/\S+)/.exec(salida);
      if (hallada) resolver(hallada[1]);
    };
    proceso.stderr?.on?.("data", alLeer);
    proceso.on?.("error", () => rechazar(new Error("no se pudo lanzar Chromium")));
    terminado.then(() => rechazar(new Error("Chromium terminó antes de dar su dirección")));
  });

  const matar = () => {
    try {
      proceso.kill?.();
    } catch {
      // Ya había terminado.
    }
  };

  let wsUrl;
  try {
    wsUrl = await conTope(direccion, topeMs, `Chromium no dio su dirección en ${topeMs} ms`);
  } catch (error) {
    if (!termino) matar();
    void conTope(terminado, topeMs, "").catch(() => {}).finally(borrarPerfil);
    throw error;
  } finally {
    proceso.stderr?.off?.("data", alLeer);
    proceso.stderr?.resume?.();
  }

  let cerrado = false;
  return {
    wsUrl,
    async cerrar() {
      if (cerrado) return;
      cerrado = true;
      if (!termino) matar();
      await conTope(terminado, topeMs, "").catch(() => {});
      await borrarPerfil();
    },
  };
}
