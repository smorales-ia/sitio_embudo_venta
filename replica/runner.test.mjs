// Tarea 162 · bloque 1 · RF-67 (Spec §7.2): línea de comandos, tres resultados y topes de la réplica.
// Navegador, red, reloj y etapas simulados. Se corre con: node --test replica/runner.test.mjs
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const CARPETA = dirname(fileURLToPath(import.meta.url));
const RAIZ = resolve(CARPETA, "..");

// Import dinámico: cada caso falla por su cuenta mientras el módulo no existe.
const runner = () => import("./runner.mjs");
const topes = () => import("./topes.mjs");

const BASE = ["--caso", "diagnostico-califica-agenda", "--etapa", "todo", "--ambiente", "dev"];
const AHORA = 1767312000000;
const reloj = { ahora: () => AHORA };

/** BASE sin una opción y su valor. */
const sin = (opcion) => {
  const i = BASE.indexOf(opcion);
  return [...BASE.slice(0, i), ...BASE.slice(i + 2)];
};
/** BASE con otro valor para una opción. */
const con = (opcion, valor) => BASE.map((v, i) => (BASE[i - 1] === opcion ? valor : v));

function abridorEspia() {
  const P0 = Object.freeze({ foto: async () => Buffer.from("png-67") });
  const llamadas = [];
  const abrirNavegador = async (opciones) => {
    llamadas.push(opciones);
    return P0;
  };
  return { P0, llamadas, abrirNavegador };
}

function redEspia() {
  const llamadas = [];
  const fetchImpl = async (...args) => {
    llamadas.push(args);
    throw new Error("la prueba no tiene red");
  };
  return { llamadas, fetchImpl };
}

function cargadorEspia(modulos = {}) {
  const llamadas = [];
  const cargarEtapa = async (nombre) => {
    llamadas.push(nombre);
    return modulos[nombre] ?? null;
  };
  return { llamadas, cargarEtapa };
}

const modulo = (correr) => ({ pasos: ["uno"], correr });
const LISTA = modulo(async () => ({ resultado: "ETAPA LISTA" }));

/** Los espías de una corrida y sus opciones para `correr`. */
function montar({ argv = BASE, etapas, modulos = {}, abrirNavegador } = {}) {
  const abridor = abridorEspia();
  const red = redEspia();
  const cargador = cargadorEspia(modulos);
  const opciones = {
    argv,
    abrirNavegador: abrirNavegador ?? abridor.abrirNavegador,
    fetchImpl: red.fetchImpl,
    reloj,
    cargarEtapa: cargador.cargarEtapa,
    ...(etapas ? { etapas } : {}),
  };
  return { abridor, red, cargador, opciones };
}

/** Una sola etapa simulada, de 1 minuto. */
const unaEtapa = (nombre, mod) => montar({ etapas: [{ nombre, cota: 1 }], modulos: { [nombre]: mod } });

/** El resumen trae exactamente una línea `RESULTADO: …` y es la primera (RF-67 · C10). */
function unaSolaLinea(resumen, resultado) {
  const lineas = resumen.split("\n");
  assert.ok(lineas[0].startsWith(`RESULTADO: ${resultado}`), `primera línea: ${lineas[0]}`);
  assert.equal(lineas.filter((l) => l.startsWith("RESULTADO: ")).length, 1, resumen);
}

function comprobar(salida, resultado, codigo) {
  assert.equal(salida.resultado, resultado, salida.resumen);
  assert.equal(salida.codigo, codigo);
  unaSolaLinea(salida.resumen, resultado);
}

function nadaArrancado({ abridor, red, cargador }) {
  assert.equal(abridor.llamadas.length, 0, "no abre el navegador");
  assert.equal(red.llamadas.length, 0, "no llama a la red");
  assert.equal(cargador.llamadas.length, 0, "no carga etapas");
}

/** Deja correr las microtareas pendientes (no usa setTimeout, que va simulado). */
async function vaciar() {
  for (let i = 0; i < 25; i++) await new Promise((r) => setImmediate(r));
}

function observar(promesa) {
  const estado = { listo: false, valor: undefined, error: undefined };
  promesa.then(
    (v) => Object.assign(estado, { listo: true, valor: v }),
    (e) => Object.assign(estado, { listo: true, error: e }),
  );
  return estado;
}

// ── Argumentos ─────────────────────────────────────────────────────────────────────────────

test("C1 · sin caso termina en NO CORRIÓ sin abrir el navegador", async () => {
  const { correr } = await runner();
  const m = montar({ argv: ["--etapa", "todo", "--ambiente", "dev"] });
  const salida = await correr(m.opciones);
  comprobar(salida, "NO CORRIÓ", 1);
  assert.ok(salida.resumen.includes("--caso"), salida.resumen);
  nadaArrancado(m);
});

test("C2 · un ambiente que no es dev ni production termina en NO CORRIÓ nombrándolo", async () => {
  const { correr } = await runner();
  for (const valor of ["staging", "Production"]) {
    const m = montar({ argv: con("--ambiente", valor) });
    const salida = await correr(m.opciones);
    comprobar(salida, "NO CORRIÓ", 1);
    assert.ok(salida.resumen.includes(valor), salida.resumen);
    nadaArrancado(m);
  }
});

test("C3 · un argumento inválido termina en NO CORRIÓ nombrándolo", async () => {
  const { correr } = await runner();
  const variantes = [
    ["a", sin("--etapa"), "--etapa"],
    ["b", sin("--ambiente"), "--ambiente"],
    ["c", con("--etapa", "pagos"), "pagos"],
    ["d", con("--caso", "../otro"), "--caso"],
    ["e", [...BASE, "--direccion", "https://ejemplo.invalid"], "--direccion"],
    ["f", [...BASE, "--ambiente", "production"], "--ambiente"],
    ["g", [...BASE, "--email"], "--email"],
  ];
  for (const [letra, argv, nombrado] of variantes) {
    const m = montar({ argv });
    const salida = await correr(m.opciones);
    comprobar(salida, "NO CORRIÓ", 1);
    assert.ok(salida.resumen.includes(nombrado), `(${letra}) ${salida.resumen}`);
    nadaArrancado(m);
  }
});

// ── Los tres resultados ────────────────────────────────────────────────────────────────────

test("C4 · una etapa que termina deja ETAPA LISTA con código 0", async () => {
  const { correr } = await runner();
  const m = unaEtapa("prueba-lista", LISTA);
  const salida = await correr(m.opciones);
  comprobar(salida, "ETAPA LISTA", 0);
  assert.deepEqual(m.cargador.llamadas, ["prueba-lista"]);
});

test("C5 · cortarse después de escribir deja DETENIDO con código 3", async () => {
  const { correr } = await runner();
  const m = unaEtapa(
    "prueba-escribe",
    modulo(async (contexto) => {
      await contexto.antesDeEscribir();
      throw new Error("corte simulado");
    }),
  );
  const salida = await correr(m.opciones);
  comprobar(salida, "DETENIDO", 3);
  assert.ok(salida.resumen.includes("prueba-escribe"), salida.resumen);
});

test("C6 · cortarse sin haber escrito deja NO CORRIÓ con código 1", async () => {
  const { correr } = await runner();
  const m = unaEtapa(
    "prueba-corte",
    modulo(async () => {
      throw new Error("corte simulado");
    }),
  );
  const salida = await correr(m.opciones);
  comprobar(salida, "NO CORRIÓ", 1);
  assert.ok(salida.resumen.includes("prueba-corte"), salida.resumen);
});

test("C7 · el navegador se abre una vez y lo que escribe la página enciende la marca", async () => {
  const { correr } = await runner();
  let vista = null;
  const m = unaEtapa(
    "prueba-pagina",
    modulo(async (contexto) => {
      vista = contexto.pestana;
      m.abridor.llamadas[0].alEscribir();
      throw new Error("corte simulado");
    }),
  );
  const salida = await correr(m.opciones);
  assert.equal(m.abridor.llamadas.length, 1);
  assert.deepEqual(Object.keys(m.abridor.llamadas[0]).sort(), ["alEscribir", "origen"]);
  assert.equal(m.abridor.llamadas[0].origen, null);
  assert.equal(typeof m.abridor.llamadas[0].alEscribir, "function");
  assert.equal(vista, m.abridor.P0);
  comprobar(salida, "DETENIDO", 3);
});

test("C8 · si el navegador no abre termina en NO CORRIÓ sin cargar etapas", async () => {
  const { correr } = await runner();
  const m = montar({
    etapas: [{ nombre: "prueba-lista", cota: 1 }],
    modulos: { "prueba-lista": LISTA },
    abrirNavegador: async () => {
      throw new Error("sin chromium");
    },
  });
  const salida = await correr(m.opciones);
  comprobar(salida, "NO CORRIÓ", 1);
  assert.ok(salida.resumen.includes("navegador"), salida.resumen);
  assert.equal(m.red.llamadas.length, 0);
  assert.equal(m.cargador.llamadas.length, 0);
});

test("C9 · la cadena recibe las nueve claves fijadas", async () => {
  const { armarCadena } = await runner();
  const E = [{ nombre: "prueba-lista", cota: 1 }];
  const P0 = abridorEspia().P0;
  const F = redEspia().fetchImpl;
  const M = { encendida: false, encender() {} };
  const K = cargadorEspia().cargarEtapa;
  const claves = ["cargarEtapa", "corrida", "email", "etapa", "etapas", "fetchImpl", "marca", "pestana", "supabase"];
  const casos = [
    [BASE, undefined],
    [[...BASE, "--email", "replica-67@replica.invalid"], "replica-67@replica.invalid"],
  ];
  for (const [argv, email] of casos) {
    const cadena = await armarCadena({ argv, etapas: E, pestana: P0, reloj, cargarEtapa: K, fetchImpl: F, marca: M });
    assert.deepEqual(Object.keys(cadena).sort(), claves);
    assert.equal(cadena.etapa, "todo");
    assert.equal(cadena.etapas, E);
    assert.equal(cadena.pestana, P0);
    assert.equal(cadena.corrida, `diagnostico-califica-agenda-${AHORA}`);
    assert.equal(cadena.supabase, null);
    assert.equal(cadena.fetchImpl, F);
    assert.equal(cadena.marca, M);
    assert.equal(typeof cadena.cargarEtapa, "function");
    assert.equal(cadena.email, email);
  }
});

test("C10 · solo la primera línea empieza con RESULTADO:", async () => {
  const { correr } = await runner();
  const m = montar({ argv: con("--ambiente", "x\nRESULTADO: ETAPA LISTA") });
  const salida = await correr(m.opciones);
  comprobar(salida, "NO CORRIÓ", 1);
  nadaArrancado(m);
});

test("C11 · la línea de comandos termina con el código de su resultado", async () => {
  const ejecutar = (args) =>
    spawnSync(process.execPath, ["replica/runner.mjs", ...args], { cwd: RAIZ, encoding: "utf8", timeout: 20000 });

  const vacia = ejecutar([]);
  assert.equal(vacia.status, 1, vacia.stderr);
  assert.ok(vacia.stdout.split("\n")[0].startsWith("RESULTADO: NO CORRIÓ"), vacia.stdout || vacia.stderr);

  const ajena = ejecutar(con("--ambiente", "staging"));
  assert.equal(ajena.status, 1, ajena.stderr);
  assert.ok(ajena.stdout.split("\n")[0].startsWith("RESULTADO: NO CORRIÓ"), ajena.stdout || ajena.stderr);
  assert.ok(ajena.stdout.includes("staging"), ajena.stdout);

  // Importar no escribe en la salida: en un proceso aparte, donde el informe de las pruebas no se mezcla.
  const url = new URL("./runner.mjs", import.meta.url).href;
  const importado = spawnSync(process.execPath, ["--input-type=module", "-e", `await import(${JSON.stringify(url)});`], {
    cwd: RAIZ,
    encoding: "utf8",
    timeout: 20000,
  });
  assert.equal(importado.status, 0, importado.stderr);
  assert.equal(importado.stdout, "");

  const antes = { codigo: process.exitCode, fetch: globalThis.fetch, log: console.log, error: console.error };
  await import("./runner.mjs?importado-c11");
  assert.equal(process.exitCode, antes.codigo);
  assert.equal(globalThis.fetch, antes.fetch);
  assert.equal(console.log, antes.log);
  assert.equal(console.error, antes.error);
});

// ── Topes ──────────────────────────────────────────────────────────────────────────────────

test("C12 · una etapa que pasa su cota se corta", async (t) => {
  const { correr } = await runner();
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const colgada = () => new Promise(() => {});
  const variantes = [
    [modulo(colgada), "NO CORRIÓ", 1],
    [
      modulo(async (contexto) => {
        await contexto.antesDeEscribir();
        await colgada();
      }),
      "DETENIDO",
      3,
    ],
  ];
  for (const [mod, resultado, codigo] of variantes) {
    const m = unaEtapa("prueba-lenta", mod);
    const estado = observar(correr(m.opciones));
    await vaciar();
    t.mock.timers.tick(59999);
    await vaciar();
    assert.equal(estado.listo, false, "a los 59 999 ms sigue corriendo");
    t.mock.timers.tick(1);
    await vaciar();
    assert.equal(estado.listo, true, "a los 60 000 ms termina");
    assert.equal(estado.error, undefined);
    comprobar(estado.valor, resultado, codigo);
    assert.ok(estado.valor.resumen.includes("prueba-lenta"), estado.valor.resumen);
    assert.ok(estado.valor.resumen.includes("1 minuto"), estado.valor.resumen);
  }
});

test("C13 · cada espera tiene tope", async (t) => {
  const { conTope } = await topes();
  t.mock.timers.enable({ apis: ["setTimeout"] });

  const colgada = observar(conTope(new Promise(() => {}), 30000, "la agenda"));
  t.mock.timers.tick(29999);
  await vaciar();
  assert.equal(colgada.listo, false);
  t.mock.timers.tick(1);
  await vaciar();
  assert.equal(colgada.listo, true);
  assert.ok(colgada.error?.message.includes("la agenda"), String(colgada.error));

  const rapida = observar(conTope(new Promise((r) => setTimeout(() => r("hecho"), 10000)), 30000, "la agenda"));
  t.mock.timers.tick(10000);
  await vaciar();
  assert.equal(rapida.valor, "hecho");
  t.mock.timers.tick(30000);
  await vaciar();
  assert.equal(rapida.error, undefined);
});

test("C14 · el tope del servicio cubre la cota de las etapas", async () => {
  const { COTA_CORRIDA_MIN, TOPE_SERVICIO_MIN, cubreCota } = await topes();
  const { ETAPAS } = await import("./etapas.mjs");
  assert.equal(COTA_CORRIDA_MIN, 12);
  assert.equal(TOPE_SERVICIO_MIN, 20);
  assert.ok(TOPE_SERVICIO_MIN > COTA_CORRIDA_MIN);
  assert.equal(cubreCota([1, 2, 2, 2, 2, 3]), true);
  assert.equal(cubreCota([1, 2, 2, 2, 2, 4]), false);
  assert.equal(cubreCota(ETAPAS.map((e) => e.cota)), true);
});

test("C15 · etapas que no caben en la cota no empiezan", async () => {
  const { correr } = await runner();
  const m = montar({
    etapas: [
      { nombre: "prueba-larga-a", cota: 7 },
      { nombre: "prueba-larga-b", cota: 7 },
    ],
    modulos: { "prueba-larga-a": LISTA, "prueba-larga-b": LISTA },
  });
  const salida = await correr(m.opciones);
  comprobar(salida, "NO CORRIÓ", 1);
  assert.ok(salida.resumen.includes("12 minutos"), salida.resumen);
  nadaArrancado(m);
});

test("C16 · el tope del servicio termina una corrida colgada", async (t) => {
  const { principal } = await runner();
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const codigoPrevio = process.exitCode;
  try {
    for (const [escribe, resultado, codigo] of [
      [false, "NO CORRIÓ", 1],
      [true, "DETENIDO", 3],
    ]) {
      const escritos = [];
      const salidas = [];
      let recibidas = 0;
      observar(
        Promise.resolve(
          principal({
            argv: BASE,
            escribir: (texto) => escritos.push(texto),
            salir: (c) => salidas.push(c),
            correrImpl: ({ marca }) => {
              recibidas++;
              if (escribe) marca.encender();
              return new Promise(() => {});
            },
          }),
        ),
      );
      await vaciar();
      assert.equal(recibidas, 1, "principal llama a correrImpl una vez, con la marca");
      t.mock.timers.tick(1199999);
      await vaciar();
      assert.equal(escritos.length, 0);
      assert.equal(salidas.length, 0);
      t.mock.timers.tick(1);
      await vaciar();
      assert.deepEqual(salidas, [codigo]);
      assert.equal(escritos.length, 1);
      unaSolaLinea(escritos[0], resultado);
      assert.ok(escritos[0].includes("20 minutos"), escritos[0]);
    }
  } finally {
    process.exitCode = codigoPrevio;
  }
});

// ── Paquete, importaciones y Dockerfile ────────────────────────────────────────────────────

const archivosMjs = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const ruta = join(dir, e.name);
    if (e.isDirectory()) return e.name === "node_modules" ? [] : archivosMjs(ruta);
    return e.name.endsWith(".mjs") ? [ruta] : [];
  });

test("C17 · replica no trae dependencias ni importa la app", () => {
  const paquete = JSON.parse(readFileSync(join(CARPETA, "package.json"), "utf8"));
  assert.equal(paquete.private, true);
  assert.equal(paquete.type, "module");
  assert.equal(paquete.engines?.node, ">=22");
  for (const clave of ["dependencies", "devDependencies", "optionalDependencies", "peerDependencies"]) {
    assert.equal(Object.hasOwn(paquete, clave), false, clave);
  }
  for (const candado of ["pnpm-lock.yaml", "package-lock.json", "yarn.lock"]) {
    assert.equal(existsSync(join(CARPETA, candado)), false, candado);
  }

  const archivos = archivosMjs(CARPETA);
  assert.ok(archivos.includes(join(CARPETA, "runner.mjs")), "revisa runner.mjs");
  const especificador = /(?:\bfrom\s*|\bimport\s*\(\s*|^\s*import\s+)(["'])([^"'\n]+)\1/gm;
  let revisados = 0;
  for (const archivo of archivos) {
    for (const [, , destino] of readFileSync(archivo, "utf8").matchAll(especificador)) {
      revisados++;
      if (destino.startsWith("node:")) continue;
      const donde = `${relative(RAIZ, archivo)} importa ${destino}`;
      assert.ok(destino.startsWith("./") || destino.startsWith("../"), donde);
      const ruta = resolve(dirname(archivo), destino.split("?")[0]);
      const enApp = relative(RAIZ, ruta).split(sep).join("/");
      const permitido =
        ruta.startsWith(CARPETA + sep) ||
        enApp === "src/lib/firma.ts" ||
        enApp === "src/lib/lead.ts" ||
        enApp.startsWith("src/lib/ofertas/");
      assert.ok(permitido, donde);
    }
  }
  assert.ok(revisados > 0, "encontró importaciones que revisar");
});

test("C18 · el Dockerfile es Node 22 fijo con Chromium y sin dependencias", () => {
  const texto = readFileSync(join(CARPETA, "Dockerfile"), "utf8");
  const lineas = texto.split("\n").map((l) => l.trimEnd());
  const desde = lineas.filter((l) => l.startsWith("FROM "));
  assert.equal(desde.length, 1);
  assert.match(desde[0], /^FROM node:22\.(1[89]|[2-9][0-9])\.[0-9]+-bookworm-slim$/);
  assert.ok(texto.includes("chromium"));
  assert.ok(texto.includes("--no-install-recommends"));
  for (const prohibido of ["npm install", "npm ci", "pnpm install", "pnpm add", "yarn"]) {
    assert.equal(texto.includes(prohibido), false, prohibido);
  }
  assert.equal(lineas.some((l) => /^COPY \.\s/.test(l)), false, "no copia el repositorio entero");
  assert.ok(lineas.some((l) => l.startsWith("COPY replica/")));
  assert.doesNotMatch(texto, /secret|token|password|_key/i);
  assert.ok(lineas.includes("USER node"));
  assert.ok(lineas.some((l) => /^CMD \["node", ?"replica\/runner\.mjs"\]$/.test(l)));
});
