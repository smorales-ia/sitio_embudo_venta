#!/usr/bin/env node
// spec-estado.mjs · Mueve a «construido» la columna «Estado» de la Spec y comprueba que nada más cambie (#174).
//
// Lo corre el paso que va después de cada promoción a main (nota metodológica «Estado de cada requisito» de la
// Spec): `marcar` pasa a «construido (<fecha>)» solo la celda «Estado» de las filas «pendiente» cuya prueba citada
// ya está en el árbol, y `verificar` rechaza cualquier otro cambio a la Spec. El mapa se regenera aparte, con
// `pnpm spec:mapa`, en el mismo commit.
//
// Uso (desde la raíz del repo):
//   node scripts/brain/spec-estado.mjs marcar [--root <repo>] [--fecha <dd-mmm-aaaa>]
//   node scripts/brain/spec-estado.mjs verificar (--antes <archivo> | --base <ref de git>) [--despues <archivo>]
//        [--archivos <lista separada por comas o espacios>] [--root <repo>]
// Salida: 0 = bien · 1 = rechazado o error (los rechazos van por stderr, uno por línea).
// La Spec se ubica con `rutas.spec` de factory.config.json de --root (por defecto, la carpeta actual).
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

import { configFactory, leerConfig } from '../fabrica/config.mjs';

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const FECHA = `\\d{2}-(?:${MESES.join('|')})-\\d{4}`;
const RE_FECHA = new RegExp(`^${FECHA}$`);
const RE_CONSTRUIDO = new RegExp(`^construido \\(${FECHA}\\)$`);
/** Lo que `marcar` mueve: «pendiente» a secas o con una nota entre paréntesis. */
const RE_PENDIENTE_MARCABLE = /^pendiente(?:\s*\([^)]*\))?$/;
/** Lo que `verificar` admite como estado de partida: cualquier «pendiente…». */
const RE_PENDIENTE = /^pendiente\b/;
const RE_ID = /^[A-Z]+(?:-[A-Z]+)*-\d+$/;
const RE_PRUEBA = /\.test\.(?:ts|tsx|mjs)$/;
const COL_ID = 'ID';
const COL_ESTADO = 'Estado';
const COL_CRITERIO = 'Criterio verificable';
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// ── Fecha y sha ──────────────────────────────────────────────────────────────────────────────

/** Fecha del día en hora de Chile con el formato de la Spec («31-dic-2026»). */
export function fechaChile(fecha = new Date()) {
  const partes = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', { timeZone: 'America/Santiago', year: 'numeric', month: 'numeric', day: '2-digit' })
      .formatToParts(fecha)
      .map((p) => [p.type, p.value]),
  );
  return `${partes.day}-${MESES[Number(partes.month) - 1]}-${partes.year}`;
}

/** sha256 (hex completo) del contenido de la Spec con el fin de línea llevado a LF: el mismo en Windows y en Linux. */
export function shaSpec(contenido) {
  const texto = Buffer.isBuffer(contenido) ? contenido.toString('utf8') : String(contenido);
  return createHash('sha256').update(texto.replace(/\r\n/g, '\n'), 'utf8').digest('hex');
}

// ── Tablas de la Spec ────────────────────────────────────────────────────────────────────────

/**
 * Parte una línea de tabla en `{ prefijo, celdas[{ inicio, fin, texto }], sufijo }` por sus `|`. Un `\|` no corta y,
 * con `conCodigo`, tampoco un `|` dentro de un tramo entre comillas invertidas. null si no es una fila de tabla.
 */
function partir(linea, conCodigo) {
  const cortes = [];
  let codigo = 0;
  for (let i = 0; i < linea.length; i++) {
    const c = linea[i];
    if (c === '\\' && linea[i + 1] === '|') { i++; continue; }
    if (c === '`' && conCodigo) {
      let n = 1;
      while (linea[i + n] === '`') n++;
      if (!codigo) codigo = n;
      else if (codigo === n) codigo = 0;
      i += n - 1;
      continue;
    }
    if (c === '|' && !codigo) cortes.push(i);
  }
  if (codigo || !cortes.length || linea.slice(0, cortes[0]).trim()) return null;
  const celdas = [];
  for (let k = 0; k + 1 < cortes.length; k++) {
    celdas.push({ inicio: cortes[k] + 1, fin: cortes[k + 1], texto: linea.slice(cortes[k] + 1, cortes[k + 1]) });
  }
  let sufijo = linea.slice(cortes[cortes.length - 1] + 1);
  if (sufijo.trim()) { // fila sin «|» final: lo que sigue al último corte es la última celda
    celdas.push({ inicio: cortes[cortes.length - 1] + 1, fin: linea.length, texto: sufijo });
    sufijo = '';
  }
  return { prefijo: linea.slice(0, cortes[0]), celdas, sufijo };
}

/** Celdas de una fila con `n` columnas: primero respetando el código entre comillas invertidas, después sin él. */
function celdasDeFila(linea, n) {
  for (const conCodigo of [true, false]) {
    const p = partir(linea, conCodigo);
    if (p && p.celdas.length === n) return p;
  }
  return null;
}

const esSeparador = (linea) => /^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)*\|?\s*$/.test(linea);
const esFence = (linea) => /^\s*(```|~~~)/.test(linea);

/**
 * Filas con ID de las tablas que tienen las columnas «Estado» y «Criterio verificable» (la de los TBD usa «Criterio
 * de cierre» y no cuenta). Cada fila: `{ linea, id, columnas, iEstado, iCriterio, legible, celdas, estado, criterio }`;
 * `legible` es false si la fila no tiene tantas celdas como la cabecera (entonces no se toca).
 */
export function filasConEstado(texto) {
  const L = texto.split('\n');
  const filas = [];
  let fence = false;
  for (let i = 0; i < L.length; i++) {
    if (esFence(L[i])) { fence = !fence; continue; }
    if (fence || !esSeparador(L[i + 1] ?? '')) continue;
    const cab = partir(L[i], false);
    if (!cab) continue;
    const columnas = cab.celdas.map((c) => c.texto.trim());
    const iEstado = columnas.indexOf(COL_ESTADO);
    const iCriterio = columnas.indexOf(COL_CRITERIO);
    if (columnas[0] !== COL_ID || iEstado < 0 || iCriterio < 0) continue;
    let j = i + 2;
    for (; j < L.length && /^\s*\|/.test(L[j]); j++) {
      const primera = partir(L[j], false);
      const id = primera?.celdas[0]?.texto.replace(/\*\*/g, '').trim() ?? '';
      if (!RE_ID.test(id)) continue;
      const p = celdasDeFila(L[j], columnas.length);
      filas.push({
        linea: j + 1,
        id,
        columnas,
        iEstado,
        iCriterio,
        legible: Boolean(p),
        celdas: p,
        estado: p ? p.celdas[iEstado].texto.trim() : null,
        criterio: p ? p.celdas[iCriterio].texto.trim() : null,
      });
    }
    i = j - 1;
  }
  return filas;
}

// ── marcar ───────────────────────────────────────────────────────────────────────────────────

/** Nombres «…» del paréntesis que sigue a una cita (`ruta` («uno», «dos»)). */
function nombresDe(resto) {
  const m = /^\s*\(/.exec(resto);
  if (!m) return [];
  const nombres = [];
  for (let i = m[0].length; i < resto.length && resto[i] !== ')'; i++) {
    if (resto[i] !== '«') continue;
    const fin = resto.indexOf('»', i + 1);
    if (fin < 0) break;
    nombres.push(resto.slice(i + 1, fin));
    i = fin;
  }
  return nombres;
}

/** Archivos de prueba citados entre comillas invertidas, cada uno con los nombres de su paréntesis. */
function pruebasCitadas(criterio) {
  const citas = [];
  for (const m of criterio.matchAll(/`([^`]+)`/g)) {
    const ruta = m[1].trim();
    if (/\s/.test(ruta) || !RE_PRUEBA.test(ruta)) continue;
    citas.push({ ruta, nombres: nombresDe(criterio.slice(m.index + m[0].length)) });
  }
  return citas;
}

/** Por qué el criterio de la fila no está cumplido en el árbol, o null si lo está (regla S1 de la tarea #174). */
function motivoSinCumplir(fila, leer) {
  const citas = pruebasCitadas(fila.criterio);
  if (!citas.length) return 'sin prueba citada (el criterio no nombra un archivo *.test.ts, *.test.tsx ni *.test.mjs)';
  const motivos = [];
  for (const { ruta, nombres } of citas) {
    if (ruta.startsWith('/') || ruta.split('/').includes('..')) { motivos.push(`ruta no admitida: ${ruta}`); continue; }
    const contenido = leer(ruta);
    if (contenido == null) { motivos.push(`no está en el árbol: ${ruta}`); continue; }
    if (nombres.length) {
      // Un nombre cortado con «…» en la Spec se busca hasta antes de los puntos suspensivos.
      const faltan = nombres.filter((n) => {
        const buscado = n.replace(/(?:…|\.\.\.)\s*$/, '').trim();
        return !buscado || !contenido.includes(buscado);
      });
      if (faltan.length) motivos.push(`${ruta} no contiene ${faltan.map((n) => `«${n}»`).join(', ')}`);
    } else if (!new RegExp(`(?<![A-Za-z0-9-])${esc(fila.id)}(?![0-9])`).test(contenido)) {
      motivos.push(`${ruta} no nombra ${fila.id} y la cita no trae nombres de prueba`);
    }
  }
  return motivos.length ? motivos.join(' · ') : null;
}

/**
 * Pasa a `construido (<fecha>)` la celda «Estado» de cada fila «pendiente» cuyo criterio se cumple en el árbol
 * (`leer(ruta)` → contenido o null). No toca ninguna otra celda ni línea.
 * Devuelve `{ texto, movidos: [id], sinMover: [{ id, motivo }] }`.
 */
export function marcarConstruidos(texto, { leer, fecha }) {
  if (!RE_FECHA.test(fecha)) throw new Error(`fecha «${fecha}» no tiene el formato dd-mmm-aaaa (p. ej. 31-dic-2026)`);
  const L = texto.split('\n');
  const movidos = [];
  const sinMover = [];
  for (const fila of filasConEstado(texto)) {
    if (!fila.legible) { sinMover.push({ id: fila.id, motivo: 'no se pudo leer la fila (celdas de más o de menos)' }); continue; }
    if (!RE_PENDIENTE_MARCABLE.test(fila.estado)) continue;
    const motivo = motivoSinCumplir(fila, leer);
    if (motivo) { sinMover.push({ id: fila.id, motivo }); continue; }
    const celda = fila.celdas.celdas[fila.iEstado];
    const linea = L[fila.linea - 1];
    L[fila.linea - 1] = linea.slice(0, celda.inicio) + celda.texto.replace(fila.estado, `construido (${fecha})`) + linea.slice(celda.fin);
    movidos.push(fila.id);
  }
  return { texto: L.join('\n'), movidos, sinMover };
}

// ── verificar ────────────────────────────────────────────────────────────────────────────────

/** Rutas que el paso puede cambiar: la Spec (`rutas.spec`, con su comodín) y su mapa (`rutas.spec_mapa`). */
export function permitidosDe(config) {
  const spec = new RegExp(`^${config.rutas.spec.split('*').map(esc).join('[^/]*')}$`);
  const mapa = config.rutas.spec_mapa;
  return (ruta) => spec.test(ruta) || ruta === mapa;
}

/**
 * Compara la Spec de antes con la de después (y, si se da, la lista de archivos cambiados). Solo admite una celda
 * «Estado» que pasa de «pendiente…» a `construido (<dd-mmm-aaaa>)`. Devuelve `{ ok, cambios, errores }`: un error
 * por cambio rechazado, con la línea, el ID (si hay) y la columna o el archivo.
 */
export function verificarCambio({ antes, despues, archivos, permitidos }) {
  const errores = [];
  const cambios = [];
  if (archivos) {
    const admitido = permitidos ?? permitidosDe(configFactory());
    for (const a of archivos) if (!admitido(a)) errores.push(`${a}: el paso solo puede cambiar la Spec y su mapa`);
  }
  const A = antes.split('\n');
  const D = despues.split('\n');
  if (A.length !== D.length) {
    errores.push(`la Spec tenía ${A.length} líneas y ahora tiene ${D.length}: el paso no agrega ni quita líneas`);
    return { ok: false, cambios, errores };
  }
  const filas = new Map(filasConEstado(antes).map((f) => [f.linea, f]));
  for (let i = 0; i < A.length; i++) {
    if (A[i] === D[i]) continue;
    const n = i + 1;
    const f = filas.get(n);
    if (!f || !f.legible) { errores.push(`línea ${n}${f ? ` · ${f.id}` : ''}: cambio fuera de la columna «Estado»`); continue; }
    const d = celdasDeFila(D[i], f.columnas.length);
    if (!d) { errores.push(`línea ${n} · ${f.id}: la fila cambió de forma (celdas de más o de menos)`); continue; }
    if (d.prefijo !== f.celdas.prefijo || d.sufijo !== f.celdas.sufijo) {
      errores.push(`línea ${n} · ${f.id}: cambio fuera de la columna «Estado» (antes o después de la tabla)`);
    }
    for (let k = 0; k < f.columnas.length; k++) {
      const ta = f.celdas.celdas[k].texto;
      const td = d.celdas[k].texto;
      if (ta === td) continue;
      if (k !== f.iEstado) {
        errores.push(`línea ${n} · ${f.id}: cambió la columna «${f.columnas[k] || `columna ${k + 1}`}»; el paso solo puede cambiar «Estado»`);
        continue;
      }
      const va = ta.trim();
      const vd = td.trim();
      if (!RE_PENDIENTE.test(va) || !RE_CONSTRUIDO.test(vd)) {
        errores.push(`línea ${n} · ${f.id}: la columna «Estado» pasó de «${va}» a «${vd}»; solo se admite de «pendiente» a «construido (<dd-mmm-aaaa>)»`);
        continue;
      }
      if (ta.replace(va, vd) !== td) {
        errores.push(`línea ${n} · ${f.id}: cambiaron los espacios de la columna «Estado»`);
        continue;
      }
      cambios.push({ linea: n, id: f.id, antes: va, despues: vd });
    }
  }
  return { ok: errores.length === 0, cambios, errores };
}

// ── Línea de comandos ────────────────────────────────────────────────────────────────────────

/** Ruta (relativa, con «/») de la única Spec de `raiz` según `rutas.spec`, igual que spec-mapa.mjs. */
function ubicarSpec(raiz, config) {
  const partes = config.rutas.spec.split('/');
  const nombre = new RegExp(`^${partes.pop().split('*').map(esc).join('[^/]*')}$`);
  const dir = partes.join('/');
  const specs = readdirSync(join(raiz, ...partes)).filter((f) => nombre.test(f)).sort();
  if (specs.length !== 1) throw new Error(`se esperaba UNA Spec en ${dir} y hay ${specs.length}: ${specs.join(', ') || '(ninguna)'}`);
  return `${dir}/${specs[0]}`;
}

const leerDesde = (raiz) => (ruta) => {
  try {
    return readFileSync(join(raiz, ...ruta.split('/')), 'utf8');
  } catch {
    return null;
  }
};

const git = (raiz, args) =>
  execFileSync('git', args, { cwd: raiz, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 64 * 1024 * 1024 });

function main(args) {
  const opcion = (k) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : undefined; };
  const raiz = resolve(opcion('--root') ?? process.cwd());
  const modo = args[0];
  if (modo === 'marcar') {
    const fecha = opcion('--fecha') ?? fechaChile(new Date());
    const { config } = leerConfig({ raiz });
    const ruta = ubicarSpec(raiz, config);
    const archivo = join(raiz, ...ruta.split('/'));
    const original = readFileSync(archivo, 'utf8');
    const r = marcarConstruidos(original, { leer: leerDesde(raiz), fecha });
    if (r.texto !== original) writeFileSync(archivo, r.texto, 'utf8');
    console.log(`✔ ${ruta}: ${r.movidos.length} a construido (${fecha})${r.movidos.length ? `: ${r.movidos.join(', ')}` : ''}`);
    if (r.sinMover.length) console.log(`  siguen pendientes (${r.sinMover.length}):`);
    for (const s of r.sinMover) console.log(`  · ${s.id}: ${s.motivo}`);
    return 0;
  }
  if (modo === 'verificar') {
    const base = opcion('--base');
    const rutaAntes = opcion('--antes');
    if (Boolean(base) === Boolean(rutaAntes)) throw new Error('verificar pide --antes <archivo> o --base <ref de git> (uno de los dos)');
    if (base?.startsWith('-')) throw new Error(`ref de git no admitida: ${base}`);
    let config = null;
    let ruta = null;
    const cfg = () => (config ??= leerConfig({ raiz }).config);
    const spec = () => (ruta ??= ubicarSpec(raiz, cfg()));
    const despues = readFileSync(opcion('--despues') ? resolve(opcion('--despues')) : join(raiz, ...spec().split('/')), 'utf8');
    const antes = base ? git(raiz, ['show', `${base}:${spec()}`]) : readFileSync(resolve(rutaAntes), 'utf8');
    const lista = opcion('--archivos');
    const archivos = lista != null
      ? lista.split(/[\s,]+/).filter(Boolean)
      : base ? git(raiz, ['diff', '--name-only', base, '--']).split('\n').filter(Boolean) : undefined;
    const r = verificarCambio({ antes, despues, archivos, permitidos: archivos ? permitidosDe(cfg()) : undefined });
    if (!r.ok) {
      for (const e of r.errores) console.error(`✖ ${e}`);
      return 1;
    }
    console.log(`✔ la Spec solo cambia en «Estado»: ${r.cambios.length} fila(s) a construido${r.cambios.length ? ` (${r.cambios.map((c) => c.id).join(', ')})` : ''}`);
    return 0;
  }
  throw new Error('uso: spec-estado.mjs marcar [--root <repo>] [--fecha <dd-mmm-aaaa>] | verificar (--antes <archivo> | --base <ref>) [--despues <archivo>] [--archivos <lista>] [--root <repo>]');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    process.exitCode = main(process.argv.slice(2));
  } catch (e) {
    console.error(`✖ ${e.message}`);
    process.exitCode = 1;
  }
}
