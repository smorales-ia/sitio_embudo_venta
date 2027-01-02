// Tarea 162 · bloque 6 · INT-1: la corrida completa de la réplica, con sus cinco piezas unidas.
// Red, CDP, WebSocket y spawn simulados y datos inventados: nunca lanza un Chromium ni sale a la red.
// Se corre con: node --test replica/integracion.test.mjs
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { EventEmitter } from "node:events";
import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { PassThrough } from "node:stream";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const CARPETA = dirname(fileURLToPath(import.meta.url));
const RAIZ = resolve(CARPETA, "..");

// C13: durante todo el archivo, el `fetch` global cuenta sus llamadas y lanza.
let llamadasAlFetchGlobal = 0;
globalThis.fetch = async () => {
  llamadasAlFetchGlobal++;
  throw new Error("el fetch global está prohibido en las pruebas");
};
/** Todo pedido que recibió cualquier red simulada del archivo (C13). */
const todosLosPedidos = [];

const AMBIENTES = JSON.parse(readFileSync(resolve(CARPETA, "ambientes.json"), "utf8"));
const DEV = AMBIENTES.dev;
const PRD = AMBIENTES.production;
const D = DEV.direccion;
const M = DEV.marca;

const BASE_PRUEBAS = "https://pruebas.ejemplo.test";
const CLAVE_BASE = "base-secreta-ejemplo";
const HMAC = "hmac-del-transporte";
const WEBHOOK = "webhook-agenda-falso";
const envDev = () => ({
  SUPABASE_URL: BASE_PRUEBAS,
  SUPABASE_SECRET_KEY: CLAVE_BASE,
  N8N_HMAC_SECRET: HMAC,
  CALENDLY_WEBHOOK_SECRET: WEBHOOK,
});

const T0 = Date.parse("2027-01-02T15:00:00Z");
const reloj = { ahora: () => T0 };
const CASO = "diagnostico-califica-agenda";
const FOTOS = `${BASE_PRUEBAS}/storage/v1/object/replica/${CASO}-${T0}/`;
const BASE = ["--caso", CASO, "--etapa", "todo", "--ambiente", "dev"];
const SOLO_ENTRADA = ["--caso", CASO, "--etapa", "entrada", "--ambiente", "dev"];
const NOMBRES = ["entrada", "contacto", "preguntas", "cita", "recordatorios", "correos"];
const PNG = Buffer.from("png-ficticio");
const SIN_IMAGEN = "No se pudieron ocultar los secretos en la pantalla: la imagen de este paso no se guardó.";

// ── Simulados ──────────────────────────────────────────────────────────────────────────────

/** Red simulada: salud de `dev`, la fila centinela y la subida de imágenes. Todo lo demás se rechaza. */
function redSimulada() {
  const red = { pedidos: [], saludCae: false, alPedir: undefined };
  const responder = (cuerpo, status = 200) => new Response(JSON.stringify(cuerpo), { status });
  red.fetchImpl = async (url, opciones = {}) => {
    const pedido = {
      metodo: opciones.method ?? "GET",
      url: String(url),
      headers: opciones.headers ?? {},
      body: opciones.body,
      status: undefined,
    };
    red.pedidos.push(pedido);
    todosLosPedidos.push(pedido);
    red.alPedir?.(pedido);
    if (pedido.metodo === "GET" && pedido.url === `${D}/api/salud`) {
      pedido.status = red.saludCae ? 503 : 200;
      return red.saludCae
        ? responder({ ok: false, supabase: "error" }, 503)
        : responder({ ok: true, supabase: "ok", commit: "0b078a2" });
    }
    if (pedido.metodo === "GET" && pedido.url.startsWith(`${BASE_PRUEBAS}/rest/v1/leads?`)) {
      return responder([{ id: "00000000-0000-0000-0000-000000000001" }]);
    }
    if (pedido.metodo === "POST" && pedido.url.startsWith(FOTOS)) return responder({ Key: "x" });
    throw new TypeError("red no simulada");
  };
  red.posts = () => red.pedidos.filter((p) => p.metodo === "POST");
  return red;
}

const RESPUESTAS_CDP = {
  "Target.createTarget": { targetId: "T-1" },
  "Target.attachToTarget": { sessionId: "S-pagina" },
  "Page.navigate": { frameId: "F" },
  "Page.captureScreenshot": { data: PNG.toString("base64") },
  "Runtime.evaluate": { result: {} },
};

/** CDP simulado: registra cada orden, responde y deja emitir eventos. `fallar(orden)` responde con error. */
function cdpSimulado({ fallar = () => false } = {}) {
  const oyentes = new Map();
  const cdp = {
    ordenes: [],
    on(evento, fn) {
      oyentes.set(evento, [...(oyentes.get(evento) ?? []), fn]);
    },
    emitir(evento, params, sessionId) {
      for (const fn of oyentes.get(evento) ?? []) fn(params, sessionId);
    },
    send(metodo, params, sessionId) {
      const orden = { metodo, params, sessionId };
      cdp.ordenes.push(orden);
      return new Promise((resolver, rechazar) => {
        setImmediate(() => {
          if (fallar(orden)) return rechazar(new Error(`${metodo} falló`));
          resolver(RESPUESTAS_CDP[metodo] ?? {});
          if (metodo === "Page.navigate") setImmediate(() => cdp.emitir("Page.loadEventFired", {}, sessionId));
        });
      });
    },
  };
  return cdp;
}

const de = (cdp, metodo) => cdp.ordenes.filter((o) => o.metodo === metodo);

/** Abridor simulado: la pestaña real de `navegador.mjs` sobre el CDP simulado. */
function abridorSimulado(cdp, red) {
  const llamadas = [];
  const abrirNavegador = async ({ origen, alEscribir }) => {
    llamadas.push({ origen, pedidosAntes: red?.pedidos.length });
    const { crearPestana } = await import("./navegador.mjs");
    return crearPestana({ cdp, origen, topeMs: 50, alEscribir });
  };
  return { llamadas, abrirNavegador };
}

/** Etapa simulada congelada: corre sus pasos; `porPaso[nombre](contexto)` es el cuerpo de cada uno. */
function etapaSimulada(pasos, porPaso = {}) {
  const llamadas = [];
  return Object.freeze({
    llamadas,
    pasos,
    async correr(contexto) {
      llamadas.push(contexto);
      for (const paso of pasos) await contexto.paso(paso, async () => porPaso[paso]?.(contexto));
      return { resultado: "ETAPA LISTA" };
    },
  });
}

const cargador = (modulos) => async (nombre) => modulos[nombre] ?? null;

async function runner(nombre) {
  const mod = await import("./runner.mjs");
  assert.equal(typeof mod[nombre], "function", `runner.mjs no exporta ${nombre} (INT-1)`);
  return mod[nombre];
}

/** Los simulados de una corrida y `correr()`, que llama a `correrReplica` con ellos. */
function montar({ argv = BASE, env = envDev(), modulos, cargarEtapa, fallar, ...resto } = {}) {
  const red = redSimulada();
  const cdp = cdpSimulado({ fallar });
  const abridor = abridorSimulado(cdp, red);
  const correr = async () => {
    const correrReplica = await runner("correrReplica");
    return correrReplica({
      argv,
      env,
      fetchImpl: red.fetchImpl,
      reloj,
      abrirNavegador: abridor.abrirNavegador,
      ...(cargarEtapa ? { cargarEtapa } : modulos ? { cargarEtapa: cargador(modulos) } : {}),
      ...resto,
    });
  };
  return { red, cdp, abridor, correr };
}

function comprobar(salida, resultado, codigo) {
  assert.equal(salida.resultado, resultado, salida.resumen);
  assert.equal(salida.codigo, codigo, salida.resumen);
  assert.ok(salida.resumen.split("\n")[0].startsWith(`RESULTADO: ${resultado}`), salida.resumen);
}

function contiene(texto, ...partes) {
  for (const parte of partes) assert.ok(texto.includes(parte), `falta «${parte}» en: ${texto}`);
}

function pestanaCerrada(cdp) {
  assert.deepEqual(de(cdp, "Target.closeTarget").map((o) => o.params), [{ targetId: "T-1" }]);
}

const ESCRITURA_LEAD = (urlPagina = `${D}/empezar`) => ({
  metodo: "POST",
  url: `${D}/api/lead`,
  desde: "pantalla",
  urlPagina,
  etapa: { nombre: "contacto", primera: true, acepta: [null] },
  estadoLead: null,
});

/** Las tres primeras etapas de C5, con el paso `enviar` que da el caso. */
function etapasC5(enviar, entrada = etapaSimulada(["abrir"])) {
  return {
    entrada,
    contacto: etapaSimulada(["llenar", "enviar"], { enviar }),
    preguntas: etapaSimulada(["revisar"]),
  };
}

const PASOS_C9 = () => ({
  entrada: etapaSimulada(["abrir", "cookies"]),
  ...Object.fromEntries(NOMBRES.slice(1).map((n) => [n, etapaSimulada(["revisar"])])),
});
const ROTULOS_C9 = [
  "01-entrada-abrir",
  "02-entrada-cookies",
  "03-contacto-revisar",
  "04-preguntas-revisar",
  "05-cita-revisar",
  "06-recordatorios-revisar",
  "07-correos-revisar",
];

/** Deja correr lo encolado sin usar `setTimeout`, que en C8 va simulado. */
async function vaciar(vueltas = 50) {
  for (let i = 0; i < vueltas; i++) await new Promise((r) => setImmediate(r));
}

async function esperarA(condicion, que) {
  for (let i = 0; i < 500; i++) {
    if (condicion()) return;
    await new Promise((r) => setImmediate(r));
  }
  assert.fail(`no ocurrió: ${que}`);
}

const OPCIONES = { timeout: 10000 };

// ── Casos ──────────────────────────────────────────────────────────────────────────────────

test("INT-1 · C1 · la corrida completa llega hasta la primera etapa que falta", OPCIONES, async () => {
  const m = montar();
  const salida = await m.correr();
  comprobar(salida, "NO CORRIÓ", 1);
  contiene(salida.resumen, "entrada", "cargar");

  assert.deepEqual(m.red.pedidos.map((p) => p.metodo), ["GET", "GET"]);
  const [salud, centinela] = m.red.pedidos;
  assert.equal(salud.url, `${D}/api/salud`);
  assert.ok(centinela.url.startsWith(`${BASE_PRUEBAS}/rest/v1/leads?`), centinela.url);
  contiene(centinela.url, `email=eq.${encodeURIComponent(DEV.centinela.email)}`);
  assert.equal(centinela.headers.apikey, CLAVE_BASE);

  assert.equal(m.abridor.llamadas.length, 1);
  assert.equal(m.abridor.llamadas[0].origen, D);
  assert.equal(m.abridor.llamadas[0].pedidosAntes, 2, "la guardia arranca antes de abrir el navegador");
  pestanaCerrada(m.cdp);
});

test("INT-1 · C2 · kit y guardia cortan antes del navegador", OPCIONES, async () => {
  const sinKit = montar({ argv: BASE.map((v) => (v === CASO ? "caso-que-no-existe" : v)) });
  const sinSecreto = montar({
    env: Object.fromEntries(Object.entries(envDev()).filter(([k]) => k !== "N8N_HMAC_SECRET")),
  });
  const sinSalud = montar();
  sinSalud.red.saludCae = true;

  for (const [m, partes, pedidos] of [
    [sinKit, ["caso-que-no-existe/kit/ficha.json"], []],
    [sinSecreto, ["B-09", "N8N_HMAC_SECRET"], []],
    [sinSalud, ["B-03"], [["GET", `${D}/api/salud`]]],
  ]) {
    const salida = await m.correr();
    comprobar(salida, "NO CORRIÓ", 1);
    assert.equal(salida.cadena, null);
    contiene(salida.resumen, ...partes);
    assert.equal(m.abridor.llamadas.length, 0);
    assert.deepEqual(m.red.pedidos.map((p) => [p.metodo, p.url]), pedidos);
  }
});

test("INT-1 · C3 · un email de otro dominio termina en NO CORRIÓ antes de abrir el navegador", OPCIONES, async () => {
  const correr = async (extra, otras = {}) => {
    const entrada = etapaSimulada(["abrir"]);
    const m = montar({ argv: [...BASE, ...extra], modulos: { entrada }, ...otras });
    const salida = await m.correr();
    return { ...m, entrada, salida };
  };

  const ajeno = await correr(["--email", "persona@otro.ejemplo.test"]);
  comprobar(ajeno.salida, "NO CORRIÓ", 1);
  contiene(ajeno.salida.resumen, "B-05");
  assert.equal(ajeno.red.pedidos.length, 0);
  assert.equal(ajeno.abridor.llamadas.length, 0);

  const propio = `replica-int@${M}`;
  const retoma = await correr(["--email", propio]);
  assert.equal(retoma.abridor.llamadas.length, 1, retoma.salida.resumen);
  assert.equal(retoma.entrada.llamadas.length, 1, retoma.salida.resumen);
  assert.deepEqual(retoma.entrada.llamadas[0].lead, { email: propio, nombre: "Réplica califica-agenda" });
  assert.equal(retoma.entrada.llamadas[0].email, propio);

  const nuevo = await correr([]);
  assert.deepEqual(nuevo.entrada.llamadas[0]?.lead, {
    email: `${CASO}-20270102-1200@${M}`,
    nombre: "Réplica califica-agenda",
  });
  assert.equal(nuevo.entrada.llamadas[0].email, undefined);

  const noche = await correr([], { reloj: { ahora: () => Date.parse("2027-01-02T02:30:00Z") } });
  assert.equal(noche.entrada.llamadas[0]?.lead?.email, `${CASO}-20270101-2330@${M}`);
});

test("INT-1 · C4 · con el ambiente production, la corrida termina en NO CORRIÓ sin navegador ni red", OPCIONES, async () => {
  const argv = ["--caso", CASO, "--etapa", "entrada", "--ambiente", "production"];
  const escribe = structuredClone(AMBIENTES);
  escribe.production.perfil = "escribe";

  for (const [opciones, parte] of [
    [{ env: {} }, "production"],
    [{ env: {}, ambientes: escribe }, "B-04"],
    [{ env: { HUBSPOT_TOKEN: "valor-ficticio-hubspot" } }, "B-09"],
  ]) {
    let cargas = 0;
    const m = montar({
      argv,
      cargarEtapa: async () => {
        cargas++;
        return null;
      },
      ...opciones,
    });
    const salida = await m.correr();
    comprobar(salida, "NO CORRIÓ", 1);
    assert.equal(salida.cadena, null);
    contiene(salida.resumen, parte);
    assert.equal(salida.resumen.includes("valor-ficticio-hubspot"), false, salida.resumen);
    assert.equal(m.abridor.llamadas.length, 0);
    assert.equal(m.red.pedidos.length, 0);
    assert.equal(cargas, 0);
    assert.equal(llamadasAlFetchGlobal, 0);
  }
});

test("INT-1 · C5 · después de escribir el lead, DETENIDO y ninguna escritura más", OPCIONES, async () => {
  // (a) la etapa se cae después de escribir.
  let escrituras = 0;
  const caida = etapasC5(async (contexto) => {
    await contexto.antesDeEscribir(ESCRITURA_LEAD());
    escrituras++;
    throw new Error("sin red");
  });
  const a = montar({ modulos: caida });
  const salidaA = await a.correr();
  comprobar(salidaA, "DETENIDO", 3);
  contiene(salidaA.resumen, "contacto", "enviar");
  assert.equal(escrituras, 1);
  assert.equal(caida.preguntas.llamadas.length, 0);
  pestanaCerrada(a.cdp);

  // (b) la base deja de responder entre dos escrituras.
  let segundas = 0;
  let b;
  const conBarrera = etapasC5(async (contexto) => {
    await contexto.antesDeEscribir(ESCRITURA_LEAD());
    segundas++;
    b.red.saludCae = true;
    await contexto.antesDeEscribir(ESCRITURA_LEAD());
    segundas++;
  });
  b = montar({ modulos: conBarrera });
  const salidaB = await b.correr();
  comprobar(salidaB, "DETENIDO", 3);
  contiene(salidaB.resumen, "contacto", "enviar", "B-03", "base correcta");
  assert.equal(segundas, 1);
  assert.equal(conBarrera.preguntas.llamadas.length, 0);
  const caido = b.red.pedidos.findIndex((p) => p.status === 503);
  assert.notEqual(caido, -1, "la guardia volvió a leer la salud");
  assert.deepEqual(b.red.pedidos.slice(caido + 1).filter((p) => p.metodo === "POST"), []);
  pestanaCerrada(b.cdp);
});

test("INT-1 · C6 · una barrera que falla antes del primer POST deja NO CORRIÓ", OPCIONES, async () => {
  const ajena = () => ESCRITURA_LEAD("https://otro.ejemplo.test/empezar");
  const casos = [
    { nombre: "a", llamar: (c) => c.antesDeEscribir(ajena()) },
    { nombre: "b: la etapa atrapa el rechazo", llamar: (c) => c.antesDeEscribir(ajena()), atrapa: true },
    { nombre: "c: retoma", llamar: (c) => c.antesDeEscribir(ajena()), argv: [...BASE, "--email", `replica-int@${M}`] },
    { nombre: "d: sin descripción", llamar: (c) => c.antesDeEscribir() },
  ];
  for (const caso of casos) {
    let escrituras = 0;
    let antes;
    let m;
    const modulos = etapasC5(async (contexto) => {
      antes = m.red.pedidos.length;
      try {
        await caso.llamar(contexto);
        escrituras++;
      } catch (error) {
        if (!caso.atrapa) throw error;
      }
    });
    m = montar({ argv: caso.argv ?? BASE, modulos });
    const salida = await m.correr();
    comprobar(salida, "NO CORRIÓ", 1);
    contiene(salida.resumen, "B-02", "origen efectivo", "contacto", "enviar");
    assert.equal(escrituras, 0, caso.nombre);
    assert.equal(modulos.preguntas.llamadas.length, 0, caso.nombre);
    assert.deepEqual(
      m.red.pedidos.slice(0, antes).filter((p) => p.metodo === "POST").map((p) => p.url),
      [`${FOTOS}01-entrada-abrir.png`, `${FOTOS}02-contacto-llenar.png`],
      caso.nombre,
    );
    assert.deepEqual(m.red.posts().filter((p) => p.url.startsWith(D)), [], caso.nombre);
    assert.deepEqual(m.red.pedidos.slice(antes).filter((p) => p.metodo === "POST"), [], caso.nombre);
  }
});

test("INT-1 · C7 · una escritura que el filtro deja pasar enciende la marca", OPCIONES, async () => {
  const correr = async (destino) => {
    let m;
    const delPedido = () => m.cdp.ordenes.filter((o) => o.params?.requestId === "R-1");
    const entrada = Object.freeze({
      pasos: ["abrir"],
      async correr(contexto) {
        await contexto.paso("abrir", async () => {
          m.cdp.emitir("Fetch.requestPaused", { requestId: "R-1", request: { method: "POST", url: destino } }, "S-pagina");
          await esperarA(() => delPedido().length > 0, "una orden para R-1");
        });
        return { resultado: "NO CORRIÓ", paso: "abrir" };
      },
    });
    m = montar({ argv: SOLO_ENTRADA, modulos: { entrada } });
    const salida = await m.correr();
    return { salida, ordenes: delPedido().map((o) => [o.metodo, o.params.requestId]) };
  };

  const propia = await correr(`${D}/api/lead`);
  assert.deepEqual(propia.ordenes, [["Fetch.continueRequest", "R-1"]], propia.salida.resumen);
  comprobar(propia.salida, "DETENIDO", 3);

  const ajena = await correr("https://otro.ejemplo.test/api/lead");
  assert.deepEqual(ajena.ordenes, [["Fetch.failRequest", "R-1"]], ajena.salida.resumen);
  comprobar(ajena.salida, "NO CORRIÓ", 1);
});

test("INT-1 · C8 · la cota de cada etapa sale del registro de etapas", async (t) => {
  await runner("correrReplica");
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let empezo = false;
  const entrada = Object.freeze({
    pasos: ["abrir"],
    correr: () => {
      empezo = true;
      return new Promise(() => {});
    },
  });
  const contacto = etapaSimulada(["revisar"]);
  const m = montar({ modulos: { entrada, contacto } });
  const estado = { listo: false, valor: undefined, error: undefined };
  m.correr().then(
    (valor) => Object.assign(estado, { listo: true, valor }),
    (error) => Object.assign(estado, { listo: true, error }),
  );
  await esperarA(() => empezo || estado.listo, "que empiece la entrada");
  assert.equal(empezo, true, estado.valor?.resumen ?? String(estado.error));

  t.mock.timers.tick(59999);
  await vaciar();
  assert.equal(estado.listo, false, "a los 59 999 ms sigue corriendo");
  t.mock.timers.tick(1);
  await vaciar();
  assert.equal(estado.listo, true, "a los 60 000 ms termina");
  assert.equal(estado.error, undefined);
  comprobar(estado.valor, "NO CORRIÓ", 1);
  contiene(estado.valor.resumen, "entrada", "1 minuto");
  assert.equal(contacto.llamadas.length, 0);
  pestanaCerrada(m.cdp);
});

test("INT-1 · C9 · una imagen limpia por paso, en orden y tras la guardia", OPCIONES, async () => {
  const m = montar({ modulos: PASOS_C9() });
  const salida = await m.correr();
  comprobar(salida, "ETAPA LISTA", 0);

  const imagen = m.cdp.ordenes.filter((o) => ["Runtime.evaluate", "Page.captureScreenshot"].includes(o.metodo));
  assert.deepEqual(
    imagen.map((o) => [o.metodo, o.sessionId]),
    ROTULOS_C9.flatMap(() => [
      ["Runtime.evaluate", "S-pagina"],
      ["Page.captureScreenshot", "S-pagina"],
    ]),
  );

  assert.equal(m.red.pedidos.length, 23);
  const posts = m.red.posts();
  assert.deepEqual(posts.map((p) => p.url), ROTULOS_C9.map((r) => `${FOTOS}${r}.png`));
  for (const post of posts) {
    assert.equal(post.headers.apikey, CLAVE_BASE);
    assert.equal(post.headers["Content-Type"], "image/png");
    assert.deepEqual(Buffer.from(post.body), PNG);
    const i = m.red.pedidos.indexOf(post);
    const [salud, centinela] = m.red.pedidos.slice(i - 2, i);
    assert.deepEqual([salud.metodo, salud.url], ["GET", `${D}/api/salud`], post.url);
    assert.equal(centinela.metodo, "GET", post.url);
    assert.ok(centinela.url.startsWith(`${BASE_PRUEBAS}/rest/v1/leads?`), centinela.url);
  }
  assert.deepEqual(salida.cadena.fotos, ROTULOS_C9);
});

test("INT-1 · C10 · sin ocultar los secretos no se sube la imagen y la cadena sigue", OPCIONES, async () => {
  let evaluaciones = 0;
  const m = montar({
    argv: SOLO_ENTRADA,
    modulos: PASOS_C9(),
    fallar: (orden) => orden.metodo === "Runtime.evaluate" && ++evaluaciones === 1,
  });
  const salida = await m.correr();
  comprobar(salida, "ETAPA LISTA", 0);

  const imagen = m.cdp.ordenes
    .filter((o) => ["Runtime.evaluate", "Page.captureScreenshot"].includes(o.metodo))
    .map((o) => o.metodo);
  assert.deepEqual(imagen, ["Runtime.evaluate", "Runtime.evaluate", "Page.captureScreenshot"]);
  assert.deepEqual(m.red.posts().map((p) => p.url), [`${FOTOS}02-entrada-cookies.png`]);
  contiene(JSON.stringify(salida.cadena.notas), SIN_IMAGEN, "01-entrada-abrir");
});

test("INT-1 · C11 · ningún secreto sale en el resumen, las notas ni las URL", OPCIONES, async () => {
  const entrada = Object.freeze({
    pasos: ["abrir", "cookies"],
    async correr(contexto) {
      await contexto.paso("abrir", async () => {});
      contexto.saltar("cookies", `ya decididas con ${WEBHOOK}`);
      return { resultado: "ETAPA LISTA" };
    },
  });
  const m = montar({
    modulos: etapasC5(async (contexto) => {
      await contexto.antesDeEscribir(ESCRITURA_LEAD());
      throw new Error(`falló con ${HMAC} y ${CLAVE_BASE}`);
    }, entrada),
  });
  const salida = await m.correr();
  comprobar(salida, "DETENIDO", 3);
  contiene(salida.resumen, "contacto", "[oculto]");
  contiene(JSON.stringify(salida.cadena.notas), "[oculto]", "ya decididas");

  const todo = JSON.stringify({ resumen: salida.resumen, cadena: salida.cadena });
  for (const secreto of [HMAC, WEBHOOK, CLAVE_BASE]) {
    assert.equal(todo.includes(secreto), false, `sale ${secreto}`);
    assert.deepEqual(m.red.pedidos.filter((p) => p.url.includes(secreto)), [], `${secreto} en una URL`);
  }
  assert.deepEqual(
    m.red.posts().map((p) => p.url),
    ["01-entrada-abrir", "02-contacto-llenar", "03-contacto-enviar"].map((r) => `${FOTOS}${r}.png`),
  );
  for (const post of m.red.posts()) assert.equal(post.headers.apikey, CLAVE_BASE);
});

/** `spawn` simulado: escribe la dirección de depuración y registra los `kill`. */
function spawnSimulado() {
  const llamadas = [];
  const muertes = [];
  const spawnImpl = (ruta, args) => {
    llamadas.push({ ruta, args });
    const proceso = new EventEmitter();
    proceso.stderr = new PassThrough();
    proceso.kill = () => {
      muertes.push(ruta);
      setImmediate(() => proceso.emit("exit", 0));
    };
    setImmediate(() => proceso.stderr.write("DevTools listening on ws://127.0.0.1:9222/devtools/browser/abc\n"));
    return proceso;
  };
  return { llamadas, muertes, spawnImpl };
}

/** `WebSocket` simulado que responde cada orden por su `id`, como el CDP simulado. */
function socketSimulado({ fallar = () => false } = {}) {
  const urls = [];
  const ordenes = [];
  class WebSocketImpl {
    constructor(url) {
      urls.push(url);
      this.oyentes = new Map();
      setImmediate(() => this.emitir("open", {}));
    }
    addEventListener(tipo, fn) {
      this.oyentes.set(tipo, [...(this.oyentes.get(tipo) ?? []), fn]);
    }
    emitir(tipo, evento) {
      for (const fn of this.oyentes.get(tipo) ?? []) fn(evento);
    }
    mensaje(datos) {
      this.emitir("message", { data: JSON.stringify(datos) });
    }
    send(texto) {
      const { id, method, params, sessionId } = JSON.parse(texto);
      ordenes.push({ metodo: method, params, sessionId });
      setImmediate(() => {
        if (fallar(method)) return this.mensaje({ id, error: { message: "falló" } });
        this.mensaje({ id, result: RESPUESTAS_CDP[method] ?? {} });
        if (method === "Page.navigate") {
          setImmediate(() => this.mensaje({ method: "Page.loadEventFired", params: {}, sessionId }));
        }
      });
    }
    close() {
      setImmediate(() => this.emitir("close", {}));
    }
  }
  return { urls, ordenes, WebSocketImpl };
}

test("INT-1 · C12 · el navegador por omisión une Chromium, CDP y la pestaña filtrada", OPCIONES, async () => {
  const crearAbridor = await runner("crearAbridor");
  const origen = "https://dev.ejemplo.test";
  const ruta = "/ruta/ficticia/chromium";
  const alEscribir = () => {};

  const proceso = spawnSimulado();
  const socket = socketSimulado();
  const abrir = crearAbridor({ spawnImpl: proceso.spawnImpl, WebSocketImpl: socket.WebSocketImpl, ruta, topeMs: 50 });
  const pestana = await abrir({ origen, alEscribir });
  assert.equal(proceso.llamadas.length, 1);
  assert.equal(proceso.llamadas[0].ruta, ruta);
  assert.ok(proceso.llamadas[0].args.includes("--headless=new"));
  assert.deepEqual(socket.urls, ["ws://127.0.0.1:9222/devtools/browser/abc"]);

  await pestana.navegar(`${origen}/empezar`);
  const navegacion = socket.ordenes.findIndex((o) => o.metodo === "Page.navigate");
  const previa = (metodo) => {
    const orden = socket.ordenes.slice(0, navegacion).find((o) => o.metodo === metodo && o.sessionId === "S-pagina");
    assert.ok(orden, `${metodo} no se envió antes de navegar`);
    return orden.params;
  };
  previa("Fetch.enable");
  previa("Target.setAutoAttach");
  const medida = previa("Emulation.setDeviceMetricsOverride");
  assert.equal(medida.width, 375);
  assert.equal(medida.mobile, true);

  assert.equal(typeof pestana.enviar, "function", "la pestaña no expone enviar");
  await pestana.enviar("Runtime.evaluate", { expression: "1" });
  assert.deepEqual(socket.ordenes.at(-1), {
    metodo: "Runtime.evaluate",
    params: { expression: "1" },
    sessionId: "S-pagina",
  });

  assert.equal(proceso.muertes.length, 0);
  await pestana.cerrar();
  assert.equal(socket.ordenes.filter((o) => o.metodo === "Target.closeTarget").length, 1);
  assert.equal(proceso.muertes.length, 1);

  // Si la pestaña no se puede preparar, Chromium se termina y la corrida no escribe nada.
  const roto = spawnSimulado();
  const socketRoto = socketSimulado({ fallar: (metodo) => metodo === "Fetch.enable" });
  const abrirRoto = crearAbridor({
    spawnImpl: roto.spawnImpl,
    WebSocketImpl: socketRoto.WebSocketImpl,
    ruta,
    topeMs: 50,
  });
  await assert.rejects(() => abrirRoto({ origen, alEscribir }));
  assert.equal(roto.muertes.length, 1);

  const m = montar({ abrirNavegador: abrirRoto });
  const salida = await m.correr();
  comprobar(salida, "NO CORRIÓ", 1);
  assert.equal(roto.llamadas.length, 2, "la corrida intentó abrir el navegador");
  assert.equal(roto.muertes.length, 2);
  assert.deepEqual(m.red.posts(), []);

  // Sin `ruta`, la del paquete de Debian.
  const porOmision = spawnSimulado();
  const socketOmision = socketSimulado();
  const otra = await crearAbridor({
    spawnImpl: porOmision.spawnImpl,
    WebSocketImpl: socketOmision.WebSocketImpl,
    topeMs: 50,
  })({ origen, alEscribir });
  assert.equal(porOmision.llamadas[0].ruta, "/usr/bin/chromium");
  await otra.cerrar();
});

test("INT-1 · C16 · la línea de comandos corre la réplica completa", { timeout: 70000 }, () => {
  const ejecutar = (...extra) =>
    spawnSync(process.execPath, ["replica/runner.mjs", "--caso", CASO, "--etapa", "todo", ...extra], {
      cwd: RAIZ,
      env: { PATH: process.env.PATH },
      encoding: "utf8",
      timeout: 30000,
    });

  for (const [salida, parte] of [
    [ejecutar("--ambiente", "production"), "production"],
    [ejecutar("--ambiente", "dev", "--email", "persona@otro.ejemplo.test"), "B-05"],
  ]) {
    assert.equal(salida.status, 1, salida.stderr);
    assert.ok(salida.stdout.split("\n")[0].startsWith("RESULTADO: NO CORRIÓ"), salida.stdout || salida.stderr);
    contiene(salida.stdout, parte);
  }
});

// Va al final: mira lo que hicieron todos los casos de arriba.
test("INT-1 · C13 · ninguna prueba sale a la red real", () => {
  assert.equal(llamadasAlFetchGlobal, 0);
  assert.ok(todosLosPedidos.length > 0, "ningún caso llegó a usar la red simulada");
  const permitidos = [new URL(D).host, new URL(BASE_PRUEBAS).host];
  assert.equal(permitidos.includes(new URL(PRD.direccion).host), false);
  for (const pedido of todosLosPedidos) assert.ok(permitidos.includes(new URL(pedido.url).host), pedido.url);
});
