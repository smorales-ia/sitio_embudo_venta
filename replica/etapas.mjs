// Registro y cadena de etapas de la réplica (Spec RF-68): seis etapas con nombre, orden y cota, corridas seguidas con
// la misma pestaña, que se detienen en la primera que no termina y dejan una imagen por paso ejecutado.
// Cada etapa es un módulo `replica/etapas/<nombre>.mjs` con `pasos` y `correr(contexto)`; agregar una no toca las demás.
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { guardarFoto } from "./evidencia.mjs";
import { DETENIDO, ETAPA_LISTA, NO_CORRIO } from "./resultado.mjs";

const NOMBRE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

const etapa = (nombre, cota) => Object.freeze({ nombre, cota });

/** Las seis etapas del recorrido, en orden, con su cota en minutos (suman 12). */
export const ETAPAS = Object.freeze([
  etapa("entrada", 1),
  etapa("contacto", 2),
  etapa("preguntas", 2),
  etapa("cita", 2),
  etapa("recordatorios", 2),
  etapa("correos", 3),
]);

/** `todo` da la lista entera en su orden; un nombre de la lista, solo esa; cualquier otro valor, `null`. */
export function resolverEtapas(valor, etapas = ETAPAS) {
  if (!Array.isArray(etapas)) return null;
  if (valor === "todo") return [...etapas];
  const una = etapas.find((e) => e?.nombre === valor);
  return una ? [una] : null;
}

/** Cargador por omisión: el módulo `replica/etapas/<nombre>.mjs`, o `null` si el nombre no vale o no existe. */
export async function cargarEtapa(nombre) {
  if (typeof nombre !== "string" || !NOMBRE.test(nombre)) return null;
  const url = new URL(`./etapas/${nombre}.mjs`, import.meta.url);
  if (!existsSync(fileURLToPath(url))) return null;
  return import(url.href);
}

function moduloValido(mod) {
  return (
    mod !== null &&
    typeof mod === "object" &&
    typeof mod.correr === "function" &&
    Array.isArray(mod.pasos) &&
    mod.pasos.length > 0 &&
    mod.pasos.every((p) => typeof p === "string" && NOMBRE.test(p))
  );
}

const mensaje = (error) => (error instanceof Error ? error.message : String(error));

/** Cuenta como escritura del lead todo aviso salvo el de la memoria de la réplica (`desde: "supabase"`). */
const esEscrituraDelLead = (escritura) =>
  escritura === null || typeof escritura !== "object" || escritura.desde !== "supabase";

/**
 * Corre las etapas que da `resolverEtapas(etapa, etapas)` con la misma `pestana`. Devuelve `resultado`, `porEtapa`,
 * `fotos` y `notas` y, si no terminó, `etapa`, `paso` y `causa`. No lanza por lo que haga una etapa.
 */
export async function correrCadena({
  etapa: pedida,
  etapas = ETAPAS,
  pestana,
  email,
  corrida,
  supabase,
  cargarEtapa: cargar = cargarEtapa,
  fetchImpl,
  marca,
} = {}) {
  const porEtapa = [];
  const fotos = [];
  const notas = [];
  let escribio = false;
  let numero = 0;

  const detener = ({ nombre, paso, causa, propio }) => {
    const resultado = escribio || email !== undefined || propio === DETENIDO ? DETENIDO : NO_CORRIO;
    return { resultado, etapa: nombre, paso, causa, porEtapa, fotos, notas };
  };

  const lista = resolverEtapas(pedida, etapas);
  if (!lista) {
    return detener({ nombre: String(pedida), paso: undefined, causa: `la etapa ${JSON.stringify(String(pedida))} no existe` });
  }

  const antesDeEscribir = async (escritura) => {
    if (esEscrituraDelLead(escritura)) {
      escribio = true;
      marca?.encender?.();
    }
    return { ok: true };
  };

  const tomarFoto = async (rotulo) => {
    let bytes;
    try {
      bytes = await pestana.foto(rotulo);
    } catch (error) {
      notas.push(`no se pudo tomar la imagen ${rotulo}: ${mensaje(error)}`);
      return;
    }
    const guardada = await guardarFoto({ supabase, corrida, rotulo, bytes, fetchImpl });
    if (guardada.ok) fotos.push(rotulo);
    else notas.push(`no se pudo guardar la imagen ${rotulo} (${guardada.motivo})`);
  };

  for (const { nombre } of lista) {
    let mod;
    try {
      mod = await cargar(nombre);
    } catch (error) {
      return detener({ nombre, paso: "cargar", causa: `la etapa ${nombre} no se pudo cargar: ${mensaje(error)}` });
    }
    if (!moduloValido(mod)) {
      return detener({ nombre, paso: "cargar", causa: `la etapa ${nombre} no tiene un módulo válido` });
    }

    const declarados = new Set(mod.pasos);
    let pasoIlegal;
    let pasoFallido;
    let enCurso;

    const contexto = {
      etapa: nombre,
      pestana,
      email,
      corrida,
      antesDeEscribir,
      saltar(paso, motivo) {
        notas.push(`paso saltado ${nombre} · ${paso}: ${motivo}`);
      },
      async paso(paso, fn) {
        if (!declarados.has(paso)) {
          pasoIlegal ??= String(paso);
          throw new Error(`el paso ${JSON.stringify(String(paso))} no está declarado en la etapa ${nombre}`);
        }
        numero += 1;
        const rotulo = `${String(numero).padStart(2, "0")}-${nombre}-${paso}`;
        enCurso = paso;
        try {
          return await fn();
        } catch (error) {
          pasoFallido = { paso, error };
          throw error;
        } finally {
          enCurso = undefined;
          await tomarFoto(rotulo);
        }
      },
    };

    let salida;
    let lanzado;
    let lanzo = false;
    try {
      salida = await mod.correr(contexto);
    } catch (error) {
      lanzo = true;
      lanzado = error;
    }

    if (pasoIlegal !== undefined) {
      const causa = `la etapa ${nombre} usó el paso ${pasoIlegal}, que no declaró`;
      const fin = detener({ nombre, paso: pasoIlegal, causa });
      porEtapa.push({ etapa: nombre, resultado: fin.resultado, paso: pasoIlegal, causa });
      return fin;
    }

    if (lanzo) {
      // El último paso que falló, solo si su error es el que salió de la etapa (uno atrapado por la etapa no cuenta).
      // Se pregunta primero si hubo paso fallido: una etapa que lanza `undefined` sin paso fallido no puede romper esto.
      const paso = (pasoFallido && pasoFallido.error === lanzado ? pasoFallido.paso : undefined) ?? enCurso ?? "correr";
      const causa = `la etapa ${nombre} se detuvo en el paso ${paso}: ${mensaje(lanzado)}`;
      const fin = detener({ nombre, paso, causa });
      porEtapa.push({ etapa: nombre, resultado: fin.resultado, paso, causa });
      return fin;
    }

    const propio = salida !== null && typeof salida === "object" ? salida : {};
    if (propio.resultado !== ETAPA_LISTA) {
      const paso = typeof propio.paso === "string" && propio.paso ? propio.paso : "correr";
      const motivo = propio.causa ? `: ${propio.causa}` : "";
      const causa = `la etapa ${nombre} se detuvo en el paso ${paso}${motivo}`;
      const fin = detener({ nombre, paso, causa, propio: propio.resultado });
      porEtapa.push({ ...propio, etapa: nombre, resultado: fin.resultado, paso, causa });
      return fin;
    }

    porEtapa.push({ ...propio, etapa: nombre });
  }

  return { resultado: ETAPA_LISTA, porEtapa, fotos, notas };
}
