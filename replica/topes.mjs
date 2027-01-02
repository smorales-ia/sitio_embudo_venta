// Topes de la réplica (Spec RF-67 y RNF-10): la corrida completa cabe en 12 minutos y el servicio la corta a los 20.

/** Cota de la corrida completa: la suma de las cotas de las etapas no puede pasarla. */
export const COTA_CORRIDA_MIN = 12;

/** Tope del servicio: a los 20 minutos el runner escribe su resumen y sale, aunque la corrida siga colgada. */
export const TOPE_SERVICIO_MIN = 20;

export const MS_POR_MINUTO = 60_000;

/** «1 minuto», «N minutos». */
export function minutos(n) {
  return n === 1 ? "1 minuto" : `${n} minutos`;
}

/** Suma de una lista de cotas en minutos; un valor que no es un número finito y positivo la deja infinita. */
export function sumaCotas(cotasMin) {
  let suma = 0;
  for (const cota of cotasMin ?? []) {
    if (typeof cota !== "number" || !Number.isFinite(cota) || cota <= 0) return Number.POSITIVE_INFINITY;
    suma += cota;
  }
  return suma;
}

/** Verdadero si las cotas caben en la cota de la corrida (falla cerrada con cualquier valor raro). */
export function cubreCota(cotasMin) {
  return sumaCotas(cotasMin) <= COTA_CORRIDA_MIN;
}

/**
 * Espera `promesa` hasta `ms`; al pasar el tope rechaza con un error que nombra la espera. El temporizador se limpia
 * apenas la promesa termina, así que una espera resuelta a tiempo nunca se rechaza después.
 */
export function conTope(promesa, ms, nombre) {
  let temporizador;
  const tope = new Promise((_, rechazar) => {
    temporizador = setTimeout(() => rechazar(new Error(`se acabó el tiempo de ${nombre}`)), ms);
  });
  return Promise.race([Promise.resolve(promesa), tope]).finally(() => clearTimeout(temporizador));
}
