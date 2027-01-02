// Runner de la réplica autónoma (Spec RF-67): `node replica/runner.mjs --caso <caso> --etapa <etapa|todo>
// --ambiente <dev|production> [--email <lead>]`. Termina siempre en ETAPA LISTA (0), DETENIDO (3) o NO CORRIÓ (1).
// Importar este archivo no corre nada: la línea de comandos es `principal()` y solo arranca como programa.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { crearGuardia } from "./barreras.mjs";
import { ETAPAS, cargarEtapa as cargarEtapaPorOmision, correrCadena, resolverEtapas } from "./etapas.mjs";
import { cargarKit } from "./kit.mjs";
import { capturaLimpia, crearLimpiador, ocultarPorCdp, protegerConsola, protegerFetch } from "./limpiador.mjs";
import { conectarCdp, crearPestana, lanzarChromium } from "./navegador.mjs";
import { DETENIDO, ETAPA_LISTA, NO_CORRIO, salidaDe } from "./resultado.mjs";
import { COTA_CORRIDA_MIN, MS_POR_MINUTO, TOPE_SERVICIO_MIN, conTope, cubreCota, minutos, sumaCotas } from "./topes.mjs";

const OPCIONES = Object.freeze(["--caso", "--etapa", "--ambiente", "--email"]);
const AMBIENTES = Object.freeze(["dev", "production"]);
const NOMBRE_CASO = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** Ruta de Chromium del paquete `chromium` de Debian que instala `replica/Dockerfile` (spec INT-1 S7). */
const RUTA_CHROMIUM = "/usr/bin/chromium";
/** Tope de cada espera del navegador real: arrancar, conectar, cada orden CDP y cada carga de página. */
const TOPE_NAVEGADOR_MS = 30_000;
const ZONA_CHILE = "America/Santiago";

const citar = (valor) => JSON.stringify(String(valor));
const mensaje = (error) => (error instanceof Error ? error.message : String(error));

/** La marca «ya escribió» de la corrida: la enciende la página (`alEscribir`) o la etapa (`antesDeEscribir`). */
export function crearMarca() {
  const marca = {
    encendida: false,
    encender() {
      marca.encendida = true;
    },
  };
  return marca;
}

/**
 * Lee los argumentos. Devuelve `{ ok: true, caso, etapa, ambiente, email }` o `{ ok: false, causa }`, con la opción o
 * el valor nombrados. No abre nada ni llama a la red.
 */
export function leerArgumentos(argv, etapas = ETAPAS) {
  const valores = {};
  const lista = Array.isArray(argv) ? argv : [];
  for (let i = 0; i < lista.length; i += 2) {
    const opcion = String(lista[i]);
    if (!OPCIONES.includes(opcion)) return { ok: false, causa: `la opción ${citar(opcion)} no existe` };
    if (Object.hasOwn(valores, opcion)) return { ok: false, causa: `la opción ${opcion} viene repetida` };
    const valor = lista[i + 1];
    if (typeof valor !== "string" || valor === "" || valor.startsWith("--")) {
      return { ok: false, causa: `la opción ${opcion} viene sin valor` };
    }
    valores[opcion] = valor;
  }
  for (const opcion of ["--caso", "--etapa", "--ambiente"]) {
    if (!Object.hasOwn(valores, opcion)) return { ok: false, causa: `falta la opción ${opcion}` };
  }
  const caso = valores["--caso"];
  const etapa = valores["--etapa"];
  const ambiente = valores["--ambiente"];
  if (!AMBIENTES.includes(ambiente)) {
    return { ok: false, causa: `el ambiente ${citar(ambiente)} no es dev ni production (--ambiente)` };
  }
  if (!resolverEtapas(etapa, etapas)) return { ok: false, causa: `la etapa ${citar(etapa)} no existe (--etapa)` };
  if (!NOMBRE_CASO.test(caso)) return { ok: false, causa: `la opción --caso no es un nombre válido: ${citar(caso)}` };
  return { ok: true, caso, etapa, ambiente, email: valores["--email"] };
}

/**
 * Envuelve el cargador: el `correr` de cada módulo queda cortado por la cota de su etapa. Una etapa cortada queda
 * cerrada: desde el corte, `paso` y `antesDeEscribir` lanzan sin ejecutar nada ni encender la marca, así que no
 * puede escribir después de que el resumen ya salió (Spec RF-67: NO CORRIÓ es «no escribió nada»).
 */
function cargadorConCota(cargar, etapas) {
  return async (nombre) => {
    const mod = await cargar(nombre);
    if (mod === null || typeof mod !== "object" || typeof mod.correr !== "function") return mod;
    const cota = etapas.find((e) => e?.nombre === nombre)?.cota;
    if (typeof cota !== "number" || !Number.isFinite(cota) || cota <= 0) return mod;
    const correrOriginal = mod.correr;
    return {
      ...mod,
      correr: (contexto) => {
        let cortada = false;
        const sigueViva = () => {
          if (cortada) throw new Error(`la etapa ${nombre} ya se cortó`);
        };
        const vivo = {
          ...contexto,
          // Se mira antes y después de esperar el permiso: si la cota vence mientras la guardia lee, no se escribe.
          antesDeEscribir: async (escritura) => {
            sigueViva();
            const permiso = await contexto.antesDeEscribir(escritura);
            sigueViva();
            return permiso;
          },
          paso: async (paso, fn) => {
            sigueViva();
            return contexto.paso(paso, fn);
          },
        };
        return conTope(
          new Promise((r) => r(correrOriginal(vivo))),
          cota * MS_POR_MINUTO,
          `la etapa ${nombre}, que pasó su cota de ${minutos(cota)}`,
        ).catch((error) => {
          cortada = true;
          throw error;
        });
      },
    };
  };
}

/** El objeto que recibe `correrCadena`, con exactamente las nueve claves fijadas (Respuesta RF-68 · P1). */
export function armarCadena({
  argv,
  etapas = ETAPAS,
  pestana,
  reloj = { ahora: () => Date.now() },
  cargarEtapa = cargarEtapaPorOmision,
  fetchImpl,
  marca,
} = {}) {
  const args = leerArgumentos(argv, etapas);
  if (!args.ok) throw new Error(args.causa);
  return {
    etapa: args.etapa,
    etapas,
    pestana,
    email: args.email,
    corrida: `${args.caso}-${reloj.ahora()}`,
    supabase: null,
    cargarEtapa: cargadorConCota(cargarEtapa, etapas),
    fetchImpl,
    marca,
  };
}

function lineasDeCadena(cadena) {
  if (cadena?.resultado === ETAPA_LISTA) {
    const hechas = (cadena.porEtapa ?? []).map((e) => e?.etapa).filter(Boolean);
    return [`Etapas que terminaron: ${hechas.join(", ")}`];
  }
  return [
    cadena?.etapa ? `Etapa: ${cadena.etapa}` : undefined,
    cadena?.paso ? `Paso: ${cadena.paso}` : undefined,
    `Causa: ${cadena?.causa ?? "la cadena no devolvió una causa"}`,
  ];
}

/**
 * Lo que se revisa antes de abrir el navegador o llamar a la red, igual en `correr` y en `correrReplica`: el kit del
 * caso (RF-82, nombra lo que falte) y que las etapas pedidas quepan en la cota de la corrida (RF-67). Devuelve
 * `{ ok: true, kit }` o `{ ok: false, paso: "kit" | "cotas", lineas }`.
 */
function revisarAntesDeAbrir(args, etapas) {
  const kit = cargarKit(args.caso);
  if (!kit.ok) {
    return {
      ok: false,
      paso: "kit",
      lineas: [
        `Causa: el kit del caso ${citar(args.caso)} no está completo`,
        ...kit.faltantes.map((faltante) => `- ${faltante}`),
      ],
    };
  }

  const cotas = resolverEtapas(args.etapa, etapas).map((e) => e?.cota);
  if (!cubreCota(cotas)) {
    const suma = sumaCotas(cotas);
    const cuanto = Number.isFinite(suma) ? `suman ${minutos(suma)}` : "traen una cota inválida";
    return {
      ok: false,
      paso: "cotas",
      lineas: [
        `Causa: las etapas pedidas ${cuanto} y no caben en la cota de la corrida, de ${minutos(COTA_CORRIDA_MIN)}`,
      ],
    };
  }
  return { ok: true, kit: kit.kit };
}

/**
 * Corre una vez: lee los argumentos, valida el kit del caso, revisa las cotas, abre el navegador y corre la cadena. Devuelve
 * `{ resultado, codigo, resumen }` y nunca se rechaza. Sin guardia ni red: la corrida completa es `correrReplica`. Su
 * abridor por omisión es el de `crearAbridor()` (Respuesta RF-69 · P2).
 */
export async function correr({
  argv = [],
  abrirNavegador = crearAbridor(),
  fetchImpl,
  reloj = { ahora: () => Date.now() },
  cargarEtapa = cargarEtapaPorOmision,
  etapas = ETAPAS,
  marca = crearMarca(),
} = {}) {
  const args = leerArgumentos(argv, etapas);
  if (!args.ok) return salidaDe(NO_CORRIO, [`Causa: ${args.causa}`]);

  // Spec RF-82: el kit se valida antes de abrir el navegador o llamar a la red, y lo que falte se nombra.
  const previa = revisarAntesDeAbrir(args, etapas);
  if (!previa.ok) return salidaDe(NO_CORRIO, previa.lineas);

  if (typeof abrirNavegador !== "function") {
    return salidaDe(NO_CORRIO, ["Causa: no hay cómo abrir el navegador"]);
  }
  let pestana;
  try {
    pestana = await abrirNavegador({ origen: null, alEscribir: () => marca.encender() });
  } catch {
    return salidaDe(NO_CORRIO, ["Causa: no se pudo abrir el navegador"]);
  }

  try {
    const cadena = await correrCadena(armarCadena({ argv, etapas, pestana, reloj, cargarEtapa, fetchImpl, marca }));
    let resultado;
    if (cadena?.resultado === ETAPA_LISTA) resultado = ETAPA_LISTA;
    else if (marca.encendida) resultado = DETENIDO;
    else resultado = cadena?.resultado === DETENIDO ? DETENIDO : NO_CORRIO;
    return salidaDe(resultado, lineasDeCadena(cadena));
  } catch (error) {
    return salidaDe(marca.encendida ? DETENIDO : NO_CORRIO, [`Causa: la corrida se cortó: ${mensaje(error)}`]);
  }
}

/**
 * El navegador por omisión (issue #162 · INT-1): `abrirNavegador({ origen, alEscribir })` lanza Chromium, se conecta
 * por CDP con su `wsUrl` y abre la pestaña filtrada a 375 px (RF-69). La pestaña que entrega cierra también Chromium;
 * si la pestaña no se puede preparar, termina Chromium y rechaza. Crear el abridor no lanza nada.
 */
export function crearAbridor({ spawnImpl, WebSocketImpl, ruta = RUTA_CHROMIUM, topeMs = TOPE_NAVEGADOR_MS } = {}) {
  return async function abrirNavegador({ origen, alEscribir } = {}) {
    const chromium = await lanzarChromium({ ruta, topeMs, spawnImpl });
    let cdp;
    let pestana;
    try {
      cdp = await conectarCdp({ url: chromium.wsUrl, WebSocketImpl, topeMs });
      pestana = await crearPestana({ cdp, origen, topeMs, alEscribir });
    } catch (error) {
      cdp?.cerrar();
      await chromium.cerrar();
      throw error;
    }
    const cerrarPestana = pestana.cerrar;
    let cerrado = false;
    pestana.cerrar = async () => {
      if (cerrado) return;
      cerrado = true;
      await cerrarPestana();
      cdp.cerrar();
      await chromium.cerrar();
    };
    return pestana;
  };
}

const esObjeto = (valor) => valor !== null && typeof valor === "object" && !Array.isArray(valor);
const textoLleno = (valor) => typeof valor === "string" && valor.trim() !== "";

/** El contenido de `replica/ambientes.json` (RF-82), o `null` si no se puede leer: la guardia falla cerrada (B-01). */
function leerAmbientes() {
  try {
    return JSON.parse(readFileSync(new URL("./ambientes.json", import.meta.url), "utf8"));
  } catch {
    return null;
  }
}

/** `AAAAMMDD-HHMM` del instante `ms` en hora de Chile, con su horario de verano (Respuesta INT-1 · P2). */
function selloDeChile(ms) {
  const partes = new Intl.DateTimeFormat("en-US", {
    timeZone: ZONA_CHILE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(ms));
  const valor = (tipo) => partes.find((p) => p.type === tipo)?.value ?? "";
  return `${valor("year")}${valor("month")}${valor("day")}-${valor("hour")}${valor("minute")}`;
}

/** `Causa: …` de una barrera que no dejó seguir: su id, su nombre y su causa (RF-74). */
function lineaDeBarrera(falla) {
  const id = textoLleno(falla?.barrera) ? falla.barrera : "de la guardia";
  const nombre = textoLleno(falla?.nombre) ? ` (${falla.nombre})` : "";
  const causa = textoLleno(falla?.causa) ? falla.causa : "sin causa";
  return `Causa: la barrera ${id}${nombre} no dejó seguir: ${causa}`;
}

async function cerrarSinFallar(pestana) {
  try {
    await pestana?.cerrar?.();
  } catch {
    // Cerrar nunca cambia el resultado de la corrida.
  }
}

/**
 * La corrida completa (issue #162 · INT-1), la que usa la línea de comandos. En orden: argumentos y cotas (RF-67),
 * kit (RF-82), guardia con su arranque (RF-74) y, en `production`, `NO CORRIÓ` sin abrir el navegador ni usar la
 * red (Respuesta INT-1 · P1). Después abre el navegador en la dirección del ambiente y corre la cadena (RF-68) con la
 * guardia antes de cada escritura, la imagen limpia de cada paso (RF-73) y el lead de la corrida. Devuelve
 * `{ resultado, codigo, resumen, cadena }`, con el resumen y la cadena ya limpios, y nunca se rechaza.
 */
export async function correrReplica({
  argv = [],
  env = process.env,
  fetchImpl = globalThis.fetch,
  reloj = { ahora: () => Date.now() },
  cargarEtapa = cargarEtapaPorOmision,
  etapas = ETAPAS,
  ambientes = leerAmbientes(),
  abrirNavegador = crearAbridor(),
  marca = crearMarca(),
} = {}) {
  const limpiador = crearLimpiador({ env });
  const salida = (resultado, lineas, cadena = null) => {
    const base = salidaDe(resultado, lineas);
    return {
      ...base,
      resumen: limpiador.limpiar(base.resumen),
      cadena: cadena === null ? null : limpiador.limpiarValor(cadena),
    };
  };
  const antesDelNavegador = (paso, lineas) =>
    salida(NO_CORRIO, ["Etapa: ninguna (la corrida se cortó antes de abrir el navegador)", `Paso: ${paso}`, ...lineas]);

  try {
    const args = leerArgumentos(argv, etapas);
    if (!args.ok) return antesDelNavegador("argumentos", [`Causa: ${args.causa}`]);

    const previa = revisarAntesDeAbrir(args, etapas);
    if (!previa.ok) return antesDelNavegador(previa.paso, previa.lineas);

    const perfiles = esObjeto(ambientes) ? Object.values(ambientes) : [];
    const perfil = perfiles.find((p) => esObjeto(p) && p.nombre === args.ambiente);
    const email =
      args.email ?? (textoLleno(perfil?.marca) ? `${args.caso}-${selloDeChile(reloj.ahora())}@${perfil.marca}` : undefined);
    const lead = { email, nombre: previa.kit.recorrido?.contacto?.nombre };

    const guardia = crearGuardia({ ambiente: args.ambiente, perfiles, env, fetchImpl });
    const arranque = await guardia.arrancar(lead);
    if (arranque?.ok !== true) return antesDelNavegador("guardia", [lineaDeBarrera(arranque)]);

    if (args.ambiente === "production") {
      return antesDelNavegador("ambiente", [
        "Causa: en production la réplica solo puede leer: no abre el navegador ni escribe nada",
      ]);
    }

    if (typeof abrirNavegador !== "function") {
      return antesDelNavegador("navegador", ["Causa: no hay cómo abrir el navegador"]);
    }
    let pestana;
    try {
      pestana = await abrirNavegador({ origen: perfil.direccion, alEscribir: () => marca.encender() });
    } catch {
      return antesDelNavegador("navegador", ["Causa: no se pudo abrir el navegador"]);
    }

    let fallaGuardia = null;
    const autorizar = async (escritura) => {
      let respuesta;
      try {
        respuesta = await guardia.antesDeEscribir(escritura);
      } catch {
        respuesta = { ok: false, causa: "la guardia no respondió" };
      }
      if (respuesta?.ok !== true) fallaGuardia ??= respuesta ?? { ok: false };
      return respuesta;
    };
    const tomarFoto = (deLaEtapa) =>
      capturaLimpia({ limpiador, ocultar: ocultarPorCdp(deLaEtapa?.enviar), capturar: () => deLaEtapa.foto() });

    let cadena;
    try {
      const protegido = typeof fetchImpl === "function" ? protegerFetch(limpiador, fetchImpl) : undefined;
      const opciones = armarCadena({ argv, etapas, pestana, reloj, cargarEtapa, fetchImpl: protegido, marca });
      cadena = await correrCadena({
        ...opciones,
        supabase: { url: env?.SUPABASE_URL, clave: env?.SUPABASE_SECRET_KEY },
        autorizar,
        lead,
        tomarFoto,
      });
    } catch (error) {
      cadena = { resultado: NO_CORRIO, causa: `la corrida se cortó: ${mensaje(error)}`, porEtapa: [], fotos: [], notas: [] };
    } finally {
      await cerrarSinFallar(pestana);
    }

    // Spec RF-67 y RF-74: con la marca encendida, toda parada es DETENIDO; una barrera sin escritura, NO CORRIÓ.
    const termino = cadena?.resultado === ETAPA_LISTA;
    let resultado;
    if ((!termino || fallaGuardia) && marca.encendida) resultado = DETENIDO;
    else if (fallaGuardia) resultado = NO_CORRIO;
    else if (!termino) resultado = cadena?.resultado === DETENIDO ? DETENIDO : NO_CORRIO;
    else resultado = ETAPA_LISTA;

    const lineas = lineasDeCadena(cadena);
    if (fallaGuardia && !(textoLleno(fallaGuardia.barrera) && String(cadena?.causa ?? "").includes(fallaGuardia.barrera))) {
      lineas.push(lineaDeBarrera(fallaGuardia));
    }
    return salida(resultado, lineas, cadena);
  } catch (error) {
    return salida(marca.encendida ? DETENIDO : NO_CORRIO, [`Causa: la corrida se cortó: ${mensaje(error)}`]);
  }
}

/**
 * Entrada de la línea de comandos: instala el limpiador de secretos (RF-73), crea la marca, corre la réplica completa
 * (`correrReplica`, con el `env` recibido), escribe el resumen y fija el código de salida del proceso. A los 20 minutos
 * escribe el resumen del tope y llama a `salir`, aunque la corrida siga colgada. `env`, `consola` y `proceso` son
 * inyectables para las pruebas.
 */
export function principal({
  argv = process.argv.slice(2),
  env = process.env,
  consola = console,
  proceso = process,
  escribir = (texto) => proceso.stdout.write(`${texto}\n`),
  salir = (codigo) => proceso.exit(codigo),
  correrImpl = correrReplica,
} = {}) {
  // Antes de leer los argumentos: desde aquí todo lo que sale por la consola, el proceso o la red va limpio.
  const limpiador = crearLimpiador({ env });
  protegerConsola(limpiador, { consola, proceso });
  if (typeof globalThis.fetch === "function") globalThis.fetch = protegerFetch(limpiador, globalThis.fetch);

  const marca = crearMarca();
  let terminado = false;
  let temporizador;

  const terminar = (salida) => {
    if (terminado) return undefined;
    terminado = true;
    clearTimeout(temporizador);
    escribir(salida.resumen);
    proceso.exitCode = salida.codigo;
    return salida.codigo;
  };

  const porTope = new Promise((resolver) => {
    temporizador = setTimeout(() => {
      if (terminado) return;
      const salida = salidaDe(marca.encendida ? DETENIDO : NO_CORRIO, [
        `Causa: la corrida pasó el tope del servicio, de ${minutos(TOPE_SERVICIO_MIN)}, y se cortó`,
      ]);
      terminar(salida);
      salir(salida.codigo);
      resolver(salida.codigo);
    }, TOPE_SERVICIO_MIN * MS_POR_MINUTO);
  });

  const porCorrida = (async () => {
    let salida;
    try {
      salida = await correrImpl({ argv, env, marca });
      if (!salida || typeof salida.resumen !== "string") throw new Error("la corrida no devolvió un resumen");
    } catch (error) {
      salida = salidaDe(marca.encendida ? DETENIDO : NO_CORRIO, [`Causa: la corrida se cortó: ${mensaje(error)}`]);
    }
    return terminar(salida);
  })();

  return Promise.race([porCorrida, porTope]);
}

const comoPrograma = typeof process.argv[1] === "string" && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (comoPrograma) void principal();
