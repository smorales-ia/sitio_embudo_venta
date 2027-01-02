// Kit del caso de la réplica autónoma (Spec RF-82 · §7.4): `replica/casos/<caso>/kit/` con `ficha.json`,
// `recorrido.json` y `README.md`, y el caso de la corrida automática en `replica/casos/vigente.json`.
// El kit se valida antes de abrir el navegador y cada archivo o campo que falte se nombra. Un caso nuevo se agrega solo
// con datos: este módulo no nombra ningún caso. Solo módulos `node:` (RNF-10) y el registro de etapas de la réplica.
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { ETAPAS } from "./etapas.mjs";

/** Raíz de los casos por omisión: `replica/casos`, junto a este módulo. */
export const RAIZ_CASOS = join(dirname(fileURLToPath(import.meta.url)), "casos");

const NOMBRE_CASO = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** Los ocho campos del recorrido (Spec RF-82, diseño §7.2). */
export const CAMPOS_RECORRIDO = Object.freeze([
  "oferta",
  "contacto",
  "utm",
  "cookies",
  "respuestas",
  "cita",
  "recordatorios",
  "bot",
]);

/** Las seis secciones de la ficha (diseño §7.1; la lista de diferencias esperadas vive en el README, RN-35). */
export const SECCIONES_FICHA = Object.freeze(["pantallas", "supabase", "hubspot", "pixel", "recordatorios", "correos"]);

/** Los dos encabezados que el README del kit trae siempre. */
export const ENCABEZADOS_README = Object.freeze(["Pistas", "Diferencias esperadas"]);

const COOKIES = Object.freeze(["aceptar", "rechazar"]);
const PREFIJO_CLAVE = "src/content/";

const citar = (valor) => JSON.stringify(String(valor));
const esObjeto = (valor) => valor !== null && typeof valor === "object" && !Array.isArray(valor);

/** Lee un archivo del kit. `{ ok: true, texto }` o `{ ok: false, faltante }` con la ruta relativa a la raíz. */
function leer(raiz, relativa) {
  const ruta = join(raiz, ...relativa.split("/"));
  if (!existsSync(ruta)) return { ok: false, faltante: `${relativa}: falta el archivo` };
  try {
    return { ok: true, texto: readFileSync(ruta, "utf8") };
  } catch {
    return { ok: false, faltante: `${relativa}: no se pudo leer el archivo` };
  }
}

/** Lee y parsea un JSON del kit, conservando `null` y `""` tal cual vienen. Debe ser un objeto. */
function leerJson(raiz, relativa) {
  const archivo = leer(raiz, relativa);
  if (!archivo.ok) return archivo;
  let datos;
  try {
    datos = JSON.parse(archivo.texto);
  } catch {
    return { ok: false, faltante: `${relativa}: no es un JSON válido` };
  }
  if (!esObjeto(datos)) return { ok: false, faltante: `${relativa}: debe ser un objeto JSON` };
  return { ok: true, datos };
}

function revisarRecorrido(recorrido, relativa) {
  const faltantes = [];
  for (const campo of CAMPOS_RECORRIDO) {
    if (!Object.hasOwn(recorrido, campo) || recorrido[campo] === null) {
      faltantes.push(`${relativa} · campo ${campo}: falta`);
    }
  }
  if (Object.hasOwn(recorrido, "cookies") && recorrido.cookies !== null && !COOKIES.includes(recorrido.cookies)) {
    faltantes.push(`${relativa} · campo cookies: debe valer aceptar o rechazar`);
  }
  if (Object.hasOwn(recorrido, "bot") && recorrido.bot !== null && typeof recorrido.bot !== "boolean") {
    faltantes.push(`${relativa} · campo bot: debe ser true o false`);
  }
  return faltantes;
}

/** Cada texto y cada botón de una pantalla trae su `clave`, que empieza con `src/content/` (RN-34). */
function revisarClaves(pantalla, i, relativa) {
  const faltantes = [];
  for (const lista of ["textos", "botones"]) {
    if (!Object.hasOwn(pantalla, lista)) continue;
    const elementos = pantalla[lista];
    if (!Array.isArray(elementos)) {
      faltantes.push(`${relativa} · pantallas[${i}].${lista}: debe ser una lista`);
      continue;
    }
    elementos.forEach((elemento, j) => {
      const donde = `pantallas[${i}].${lista}[${j}].clave`;
      const clave = esObjeto(elemento) ? elemento.clave : undefined;
      if (typeof clave !== "string" || clave === "") faltantes.push(`${relativa} · ${donde}: falta`);
      else if (!clave.startsWith(PREFIJO_CLAVE)) faltantes.push(`${relativa} · ${donde}: no empieza con ${PREFIJO_CLAVE}`);
    });
  }
  return faltantes;
}

/** `supabase` y `hubspot` van por etapa de RF-68; sus valores (también `null` y `""`) no se revisan aquí. */
function revisarPorEtapa(ficha, seccion, relativa) {
  const valor = ficha[seccion];
  if (!esObjeto(valor)) return [`${relativa} · sección ${seccion}: debe ser un objeto por etapa`];
  const nombres = ETAPAS.map((e) => e.nombre);
  const faltantes = [];
  for (const [etapa, fila] of Object.entries(valor)) {
    if (!nombres.includes(etapa)) {
      faltantes.push(`${relativa} · ${seccion}.${etapa}: la etapa ${citar(etapa)} no existe (${nombres.join(", ")})`);
    } else if (!esObjeto(fila)) {
      faltantes.push(`${relativa} · ${seccion}.${etapa}: debe ser un objeto`);
    }
  }
  return faltantes;
}

function revisarFicha(ficha, relativa) {
  const faltantes = [];
  for (const seccion of SECCIONES_FICHA) {
    if (!Object.hasOwn(ficha, seccion) || ficha[seccion] === null) faltantes.push(`${relativa} · sección ${seccion}: falta`);
  }
  if (Object.hasOwn(ficha, "pantallas") && ficha.pantallas !== null) {
    if (!Array.isArray(ficha.pantallas)) faltantes.push(`${relativa} · sección pantallas: debe ser una lista`);
    else if (ficha.pantallas.length === 0) faltantes.push(`${relativa} · sección pantallas: está vacía`);
    else {
      ficha.pantallas.forEach((pantalla, i) => {
        if (!esObjeto(pantalla)) faltantes.push(`${relativa} · pantallas[${i}]: debe ser un objeto`);
        else faltantes.push(...revisarClaves(pantalla, i, relativa));
      });
    }
  }
  for (const seccion of ["supabase", "hubspot"]) {
    if (Object.hasOwn(ficha, seccion) && ficha[seccion] !== null) faltantes.push(...revisarPorEtapa(ficha, seccion, relativa));
  }
  for (const seccion of ["pixel", "recordatorios"]) {
    if (Object.hasOwn(ficha, seccion) && ficha[seccion] !== null && !Array.isArray(ficha[seccion])) {
      faltantes.push(`${relativa} · sección ${seccion}: debe ser una lista`);
    }
  }
  if (Object.hasOwn(ficha, "correos") && ficha.correos !== null && !esObjeto(ficha.correos)) {
    faltantes.push(`${relativa} · sección correos: debe ser un objeto`);
  }
  return faltantes;
}

function revisarReadme(readme, relativa) {
  const lineas = readme.split(/\r\n|\n|\r/).map((l) => l.trim());
  return ENCABEZADOS_README.filter((titulo) => !lineas.includes(`## ${titulo}`)).map(
    (titulo) => `${relativa} · falta el encabezado «## ${titulo}»`,
  );
}

/**
 * Lee y valida el kit de un caso. Devuelve `{ ok: true, kit: { ficha, recorrido, readme } }` o
 * `{ ok: false, faltantes }`, una entrada por archivo o campo que falta o no sirve, con la ruta relativa a la raíz.
 * El nombre del caso se valida antes de leer nada: nunca se lee fuera de la raíz.
 */
export function cargarKit(caso, { raiz = RAIZ_CASOS } = {}) {
  if (typeof caso !== "string") return { ok: false, faltantes: ["el nombre del caso no es un texto"] };
  if (caso === "") return { ok: false, faltantes: ["el nombre del caso viene vacío"] };
  if (!NOMBRE_CASO.test(caso)) {
    return { ok: false, faltantes: [`el nombre del caso ${citar(caso)} no es válido: solo minúsculas, dígitos y guiones`] };
  }

  const rutas = {
    ficha: `${caso}/kit/ficha.json`,
    recorrido: `${caso}/kit/recorrido.json`,
    readme: `${caso}/kit/README.md`,
  };
  const faltantes = [];

  const recorrido = leerJson(raiz, rutas.recorrido);
  if (!recorrido.ok) faltantes.push(recorrido.faltante);
  else faltantes.push(...revisarRecorrido(recorrido.datos, rutas.recorrido));

  const ficha = leerJson(raiz, rutas.ficha);
  if (!ficha.ok) faltantes.push(ficha.faltante);
  else faltantes.push(...revisarFicha(ficha.datos, rutas.ficha));

  const readme = leer(raiz, rutas.readme);
  if (!readme.ok) faltantes.push(readme.faltante);
  else faltantes.push(...revisarReadme(readme.texto, rutas.readme));

  if (faltantes.length > 0) return { ok: false, faltantes };
  return { ok: true, kit: { ficha: ficha.datos, recorrido: recorrido.datos, readme: readme.texto } };
}

/**
 * Lee `vigente.json` de la raíz y comprueba que el caso declarado tenga un kit que `cargarKit` acepta. Devuelve
 * `{ ok: true, caso }` o `{ ok: false, motivo }` con el archivo o el caso que falta.
 */
export function leerVigente({ raiz = RAIZ_CASOS } = {}) {
  const vigente = leerJson(raiz, "vigente.json");
  if (!vigente.ok) return { ok: false, motivo: vigente.faltante };
  const { caso } = vigente.datos;
  if (typeof caso !== "string" || caso === "") return { ok: false, motivo: "vigente.json: falta el campo caso" };
  const kit = cargarKit(caso, { raiz });
  if (!kit.ok) return { ok: false, motivo: `el caso vigente ${citar(caso)} no tiene un kit completo: ${kit.faltantes.join("; ")}` };
  return { ok: true, caso };
}
