// Runner de la réplica autónoma (Spec RF-67): `node replica/runner.mjs --caso <caso> --etapa <etapa|todo>
// --ambiente <dev|production> [--email <lead>]`. Termina siempre en ETAPA LISTA (0), DETENIDO (3) o NO CORRIÓ (1).
// Importar este archivo no corre nada: la línea de comandos es `principal()` y solo arranca como programa.
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { ETAPAS, cargarEtapa as cargarEtapaPorOmision, correrCadena, resolverEtapas } from "./etapas.mjs";
import { cargarKit } from "./kit.mjs";
import { crearLimpiador, protegerConsola, protegerFetch } from "./limpiador.mjs";
import { DETENIDO, ETAPA_LISTA, NO_CORRIO, salidaDe } from "./resultado.mjs";
import { COTA_CORRIDA_MIN, MS_POR_MINUTO, TOPE_SERVICIO_MIN, conTope, cubreCota, minutos, sumaCotas } from "./topes.mjs";

const OPCIONES = Object.freeze(["--caso", "--etapa", "--ambiente", "--email"]);
const AMBIENTES = Object.freeze(["dev", "production"]);
const NOMBRE_CASO = /^[a-z0-9]+(-[a-z0-9]+)*$/;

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
          antesDeEscribir: async (escritura) => {
            sigueViva();
            return contexto.antesDeEscribir(escritura);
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
 * Corre una vez: lee los argumentos, valida el kit del caso, revisa las cotas, abre el navegador y corre la cadena. Devuelve
 * `{ resultado, codigo, resumen }` y nunca se rechaza.
 */
export async function correr({
  argv = [],
  abrirNavegador,
  fetchImpl,
  reloj = { ahora: () => Date.now() },
  cargarEtapa = cargarEtapaPorOmision,
  etapas = ETAPAS,
  marca = crearMarca(),
} = {}) {
  const args = leerArgumentos(argv, etapas);
  if (!args.ok) return salidaDe(NO_CORRIO, [`Causa: ${args.causa}`]);

  // Spec RF-82: el kit se valida antes de abrir el navegador o llamar a la red, y lo que falte se nombra.
  const kit = cargarKit(args.caso);
  if (!kit.ok) {
    return salidaDe(NO_CORRIO, [
      `Causa: el kit del caso ${citar(args.caso)} no está completo`,
      ...kit.faltantes.map((faltante) => `- ${faltante}`),
    ]);
  }

  const cotas = resolverEtapas(args.etapa, etapas).map((e) => e?.cota);
  if (!cubreCota(cotas)) {
    const suma = sumaCotas(cotas);
    const cuanto = Number.isFinite(suma) ? `suman ${minutos(suma)}` : "traen una cota inválida";
    return salidaDe(NO_CORRIO, [
      `Causa: las etapas pedidas ${cuanto} y no caben en la cota de la corrida, de ${minutos(COTA_CORRIDA_MIN)}`,
    ]);
  }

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
 * Entrada de la línea de comandos: instala el limpiador de secretos (RF-73), crea la marca, corre, escribe el resumen
 * y fija el código de salida del proceso. A los 20 minutos escribe el resumen del tope y llama a `salir`, aunque la
 * corrida siga colgada. `env`, `consola` y `proceso` son inyectables para las pruebas.
 */
export function principal({
  argv = process.argv.slice(2),
  env = process.env,
  consola = console,
  proceso = process,
  escribir = (texto) => proceso.stdout.write(`${texto}\n`),
  salir = (codigo) => proceso.exit(codigo),
  correrImpl = correr,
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
      salida = await correrImpl({ argv, marca });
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
