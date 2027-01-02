// Los tres resultados de una corrida de la réplica (Spec RF-67) y su resumen, con una sola línea «RESULTADO: …».

export const ETAPA_LISTA = "ETAPA LISTA";
export const DETENIDO = "DETENIDO";
export const NO_CORRIO = "NO CORRIÓ";

export const RESULTADOS = Object.freeze([ETAPA_LISTA, DETENIDO, NO_CORRIO]);

const CODIGOS = Object.freeze({ [ETAPA_LISTA]: 0, [DETENIDO]: 3, [NO_CORRIO]: 1 });

/** 0 con `ETAPA LISTA`, 3 con `DETENIDO`; 1 con `NO CORRIÓ` y con cualquier otro valor (falla cerrada). */
export function codigoDe(resultado) {
  return Object.hasOwn(CODIGOS, resultado) ? CODIGOS[resultado] : 1;
}

const PREFIJO = "RESULTADO:";

/**
 * Arma el resumen: la primera línea es `RESULTADO: <resultado>` y ninguna otra empieza con `RESULTADO:`, aunque un
 * valor recibido traiga un salto de línea (esa línea queda con una sangría).
 */
export function armarResumen(resultado, lineas = []) {
  const valido = RESULTADOS.includes(resultado) ? resultado : NO_CORRIO;
  const detalle = lineas
    .filter((l) => l !== undefined && l !== null && l !== "")
    .flatMap((l) => String(l).split(/\r\n|\n|\r/))
    .map((l) => (l.trimStart().startsWith(PREFIJO) ? `  ${l.trimStart()}` : l));
  return [`${PREFIJO} ${valido}`, ...detalle].join("\n");
}

/** `{ resultado, codigo, resumen }` de una corrida. */
export function salidaDe(resultado, lineas = []) {
  const valido = RESULTADOS.includes(resultado) ? resultado : NO_CORRIO;
  return { resultado: valido, codigo: codigoDe(valido), resumen: armarResumen(valido, lineas) };
}
