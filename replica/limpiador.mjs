// Limpiador de secretos de la réplica autónoma (Spec RF-73, RN-32, RNF-09, RNF-11): cada aparición de un secreto
// conocido, de un valor registrado o de una firma calculada sale como `[oculto]` por la consola, los flujos del
// proceso, la red (filas e imágenes al Supabase de pruebas), los errores y la pantalla antes de tomar su imagen.
// Solo módulos `node:` (RNF-10). Importarlo no instala nada: lo instala `principal()` del runner.
import { Buffer } from "node:buffer";
import { format, inspect } from "node:util";

export const OCULTO = "[oculto]";

/** Los tres de RF-73 primero y después el resto de la Spec RNF-02 y RNF-07. */
export const SECRETOS_CONOCIDOS = Object.freeze([
  "N8N_HMAC_SECRET",
  "CALENDLY_WEBHOOK_SECRET",
  "SUPABASE_SECRET_KEY",
  "CALENDLY_TOKEN",
  "HUBSPOT_TOKEN",
  "BREVO_WEBHOOK_TOKEN",
  "BREVO_API_KEY",
  "CONVERSION_HMAC_SECRET",
  "META_APP_SECRET",
  "META_VERIFY_TOKEN",
  "META_PAGE_TOKEN",
]);

const SIN_IMAGEN = "No se pudieron ocultar los secretos en la pantalla: la imagen de este paso no se guardó.";
const SIN_CONFIRMAR = "el navegador no confirmó que ocultó los secretos";

const buscable = (valor) => typeof valor === "string" && valor.trim() !== "";

const esObjetoPlano = (valor) => {
  const proto = Object.getPrototypeOf(valor);
  return proto === Object.prototype || proto === null;
};

/** Define una propiedad como la trae un `Error` nativo: no enumerable, escribible y configurable. */
const fijar = (objeto, clave, valor) =>
  Object.defineProperty(objeto, clave, { value: valor, writable: true, configurable: true, enumerable: false });

/**
 * Crea el limpiador. Los secretos conocidos se leen de `env` en cada limpieza, así que una variable que se define
 * después de crearlo también se oculta; `registrar` y `registrarFirma` suman valores en cualquier momento.
 */
export function crearLimpiador({ env = {} } = {}) {
  const registrados = new Set();

  /** La lista vigente, en crudo y con `encodeURIComponent`, de la más larga a la más corta. Nunca se imprime. */
  function valores() {
    const crudos = new Set();
    for (const nombre of SECRETOS_CONOCIDOS) {
      const valor = env?.[nombre];
      if (buscable(valor)) crudos.add(valor);
    }
    for (const valor of registrados) crudos.add(valor);
    const todos = new Set();
    for (const valor of crudos) {
      todos.add(valor);
      todos.add(encodeURIComponent(valor));
    }
    return [...todos].sort((a, b) => b.length - a.length);
  }

  function limpiar(texto) {
    const cadena = typeof texto === "string" ? texto : String(texto);
    let limpio = cadena;
    for (const valor of valores()) {
      if (limpio.includes(valor)) limpio = limpio.split(valor).join(OCULTO);
    }
    return limpio;
  }

  function registrar(valor) {
    if (buscable(valor)) registrados.add(valor);
    return valor;
  }

  function registrarFirma(encabezado) {
    if (typeof encabezado !== "string") return encabezado;
    registrar(encabezado);
    for (const parte of encabezado.split(",")) {
      const trozo = parte.trim();
      if (trozo.startsWith("v1=")) registrar(trozo.slice(3));
    }
    return encabezado;
  }

  function limpiarError(error, vistos = new WeakMap()) {
    if (!(error instanceof Error)) return new Error(limpiar(inspect(error)));
    if (vistos.has(error)) return vistos.get(error);
    const limpio = new Error(limpiar(error.message));
    vistos.set(error, limpio);
    fijar(limpio, "name", error.name);
    fijar(limpio, "stack", typeof error.stack === "string" ? limpiar(error.stack) : limpio.stack);
    if ("cause" in error) fijar(limpio, "cause", copiar(error.cause, vistos));
    return limpio;
  }

  function copiar(valor, vistos) {
    if (typeof valor === "string") return limpiar(valor);
    if (valor === null || typeof valor !== "object") return valor;
    if (valor instanceof Error) return limpiarError(valor, vistos);
    if (vistos.has(valor)) return vistos.get(valor);
    if (Array.isArray(valor)) {
      const lista = [];
      vistos.set(valor, lista);
      for (const elemento of valor) lista.push(copiar(elemento, vistos));
      return lista;
    }
    if (!esObjetoPlano(valor)) return valor;
    const objeto = {};
    vistos.set(valor, objeto);
    for (const [clave, elemento] of Object.entries(valor)) objeto[limpiar(clave)] = copiar(elemento, vistos);
    return objeto;
  }

  const limpiarValor = (valor) => copiar(valor, new WeakMap());

  return { limpiar, limpiarValor, limpiarError: (error) => limpiarError(error), registrar, registrarFirma, valores };
}

/**
 * Hace pasar por el limpiador `log`, `info`, `warn`, `error` y `debug` de la consola, `stdout.write` y
 * `stderr.write` del proceso, y un error sin capturar o un rechazo sin manejar. Lo que no trae ningún valor sale
 * tal cual (el mismo trozo). Devuelve `restaurar()`.
 */
export function protegerConsola(limpiador, { consola = console, proceso = process } = {}) {
  const guardados = [];
  const envolver = (objeto, clave, hacer) => {
    const original = objeto?.[clave];
    if (typeof original !== "function") return;
    guardados.push({ objeto, clave, original, propio: Object.hasOwn(objeto, clave) });
    objeto[clave] = hacer(original);
  };

  for (const metodo of ["log", "info", "warn", "error", "debug"]) {
    envolver(consola, metodo, (original) => (...args) => {
      const texto = format(...args);
      const limpio = limpiador.limpiar(texto);
      return limpio === texto ? original.apply(consola, args) : original.call(consola, limpio);
    });
  }

  for (const nombre of ["stdout", "stderr"]) {
    const flujo = proceso?.[nombre];
    envolver(flujo, "write", (original) => (trozo, ...resto) => {
      if (typeof trozo === "string") {
        const limpio = limpiador.limpiar(trozo);
        return original.call(flujo, limpio === trozo ? trozo : limpio, ...resto);
      }
      if (trozo instanceof Uint8Array && limpiador.valores().length > 0) {
        const texto = Buffer.from(trozo.buffer, trozo.byteOffset, trozo.byteLength).toString("utf8");
        const limpio = limpiador.limpiar(texto);
        if (limpio !== texto) return original.call(flujo, Buffer.from(limpio, "utf8"), ...resto);
      }
      return original.call(flujo, trozo, ...resto);
    });
  }

  const alFallar = (error) => {
    try {
      proceso.stderr.write(`${limpiador.limpiar(inspect(error))}\n`);
    } finally {
      proceso.exitCode = 1;
      proceso.exit(1);
    }
  };
  proceso.on("uncaughtException", alFallar);
  proceso.on("unhandledRejection", alFallar);

  return function restaurar() {
    for (const { objeto, clave, original, propio } of guardados.reverse()) {
      if (propio) objeto[clave] = original;
      else delete objeto[clave];
    }
    guardados.length = 0;
    proceso.removeListener("uncaughtException", alFallar);
    proceso.removeListener("unhandledRejection", alFallar);
  };
}

/**
 * Un `fetch` que limpia la URL y el cuerpo de texto antes de llamar a `fetchImpl`. Un cuerpo binario y los
 * encabezados pasan igual (la clave tiene que llegar al Supabase de pruebas en `apikey`); la respuesta es la suya.
 */
export function protegerFetch(limpiador, fetchImpl) {
  return async (entrada, opciones) => {
    let destino = entrada;
    if (typeof entrada === "string") destino = limpiador.limpiar(entrada);
    else if (entrada instanceof URL) destino = limpiador.limpiar(entrada.href);
    if (opciones && typeof opciones.body === "string") {
      return fetchImpl(destino, { ...opciones, body: limpiador.limpiar(opciones.body) });
    }
    return fetchImpl(destino, opciones);
  };
}

/**
 * La imagen de un paso con los secretos ya ocultos en la pantalla (Respuesta RF-73 · P1): oculta, toma la imagen y
 * devuelve sus bytes, o lanza. Si no se pudo ocultar, no toma la imagen (falla cerrada, RNF-09).
 */
export async function capturaLimpia({ limpiador, ocultar, capturar }) {
  try {
    await ocultar(limpiador.valores(), OCULTO);
  } catch {
    throw new Error(SIN_IMAGEN);
  }
  try {
    return await capturar();
  } catch (error) {
    throw limpiador.limpiarError(error);
  }
}

/**
 * La función `ocultar` de `capturaLimpia` para una pestaña por CDP: un solo `Runtime.evaluate` que cambia cada valor
 * por el reemplazo en los nodos de texto y en cada `input` y `textarea`. Rechaza si el navegador no lo confirma.
 */
export function ocultarPorCdp(enviar) {
  return async (valores, reemplazo) => {
    const lista = (Array.isArray(valores) ? valores : []).filter((v) => typeof v === "string" && v !== "");
    const expression = `(() => {
  const valores = ${JSON.stringify(lista)};
  const reemplazo = ${JSON.stringify(String(reemplazo))};
  const cambiar = (texto) => {
    let limpio = String(texto);
    for (const valor of valores) limpio = limpio.split(valor).join(reemplazo);
    return limpio;
  };
  const recorrido = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let nodo = recorrido.nextNode(); nodo; nodo = recorrido.nextNode()) {
    const limpio = cambiar(nodo.nodeValue);
    if (limpio !== nodo.nodeValue) nodo.nodeValue = limpio;
  }
  for (const campo of document.querySelectorAll("input, textarea")) {
    const limpio = cambiar(campo.value);
    if (limpio !== campo.value) campo.value = limpio;
  }
  return true;
})()`;
    let respuesta;
    try {
      respuesta = await enviar("Runtime.evaluate", { expression });
    } catch {
      throw new Error(SIN_CONFIRMAR);
    }
    if (respuesta?.exceptionDetails) throw new Error(SIN_CONFIRMAR);
  };
}
