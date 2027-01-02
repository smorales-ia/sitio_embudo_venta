// Tarea 162 · bloque 4 · RF-73 (Spec §7.2, RN-32, RNF-09, RNF-11): ningún secreto ni firma calculada sale de la réplica.
// Valores inventados; consola, proceso, red y CDP simulados. Se corre con: node --test replica/limpiador.test.mjs
import assert from "node:assert/strict";
import { Buffer } from "node:buffer";
import { spawnSync } from "node:child_process";
import { createHmac } from "node:crypto";
import { EventEmitter } from "node:events";
import { dirname, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath, pathToFileURL } from "node:url";
import { format, inspect } from "node:util";
import vm from "node:vm";

// Import dinámico: cada caso falla por su cuenta mientras el módulo no existe.
const mod = () => import("./limpiador.mjs");

const CARPETA = dirname(fileURLToPath(import.meta.url));
const RAIZ = resolve(CARPETA, "..");

const TRANSPORTE = "hmac-del-transporte";
const AGENDA = "webhook-agenda-falso";
const ALMACEN = "base-secreta-ejemplo";
const DESPUES = "brevo-simulado";
const TARDE = "valor-registrado-tarde";
const FICTICIOS = [TRANSPORTE, AGENDA, ALMACEN];

const SIN_IMAGEN = "No se pudieron ocultar los secretos en la pantalla: la imagen de este paso no se guardó.";

// Cada llamada entrega una copia nueva: ningún caso ensucia a otro.
const ENV = () => ({
  N8N_HMAC_SECRET: TRANSPORTE,
  CALENDLY_WEBHOOK_SECRET: AGENDA,
  SUPABASE_SECRET_KEY: ALMACEN,
});

async function montar(env = ENV()) {
  const m = await mod();
  return { ...m, env, limpiador: m.crearLimpiador({ env }) };
}

function sinValores(texto, donde = "salida") {
  for (const valor of FICTICIOS) assert.ok(!String(texto).includes(valor), `${donde} muestra ${valor}: ${texto}`);
}

/** Consola y proceso que guardan, por método, todo lo que les llega. */
function salidasSimuladas() {
  const guardado = { log: [], info: [], warn: [], error: [], debug: [], stdout: [], stderr: [] };
  const consola = {};
  for (const metodo of ["log", "info", "warn", "error", "debug"]) {
    consola[metodo] = (...args) => {
      guardado[metodo].push(format(...args));
    };
  }
  const proceso = new EventEmitter();
  proceso.exitCode = undefined;
  proceso.exit = () => {};
  for (const flujo of ["stdout", "stderr"]) {
    proceso[flujo] = {
      write: (trozo, ...resto) => {
        guardado[flujo].push(Buffer.isBuffer(trozo) || trozo instanceof Uint8Array ? Buffer.from(trozo).toString() : String(trozo));
        const aviso = resto.find((r) => typeof r === "function");
        if (aviso) aviso();
        return true;
      },
    };
  }
  const todo = () => Object.values(guardado).flat().join("\n");
  return { consola, proceso, guardado, todo };
}

// ── Valores ────────────────────────────────────────────────────────────────────────────────

test("C1 · cada secreto conocido queda como [oculto]", async () => {
  const { limpiador } = await montar();
  assert.equal(
    limpiador.limpiar(`a ${TRANSPORTE} b ${AGENDA} c ${ALMACEN} d ${TRANSPORTE}`),
    "a [oculto] b [oculto] c [oculto] d [oculto]",
  );
});

test("C2 · un secreto que se define después del arranque también se oculta", async () => {
  const { limpiador, env } = await montar();
  assert.equal(limpiador.limpiar(`x ${DESPUES}`), `x ${DESPUES}`, "antes de definirlo no es secreto");
  env.BREVO_WEBHOOK_TOKEN = DESPUES;
  assert.equal(limpiador.registrar(TARDE), TARDE);
  assert.equal(limpiador.limpiar(`x ${DESPUES} y ${TARDE}`), "x [oculto] y [oculto]");
});

test("C3 · una firma calculada no aparece ni entera ni su v1", async () => {
  const { limpiador } = await montar({});
  const t = 1798800000;
  const cuerpo = '{"id":"x"}';
  const v1 = createHmac("sha256", TRANSPORTE).update(`${t}.${cuerpo}`).digest("hex");
  const encabezado = `t=${t},v1=${v1}`;
  assert.equal(limpiador.registrarFirma(encabezado), encabezado);
  assert.equal(limpiador.limpiar(`firma ${encabezado}`), "firma [oculto]");
  assert.equal(limpiador.limpiar(`hex ${v1}`), "hex [oculto]");
});

test("C4 · oculta la forma codificada y el valor más largo primero", async () => {
  const { limpiador } = await montar();
  const conEspacios = "valor con espacios/y barra";
  limpiador.registrar(conEspacios);
  limpiador.registrar(`${TRANSPORTE}-largo`);
  assert.equal(limpiador.limpiar(`url ${encodeURIComponent(conEspacios)}`), "url [oculto]");
  assert.equal(limpiador.limpiar(`url ${conEspacios}`), "url [oculto]");
  assert.equal(limpiador.limpiar(`${TRANSPORTE}-largo`), "[oculto]");
});

test("C5 · los vacíos no se buscan y el nombre de la variable queda", async () => {
  const { limpiador } = await montar({ CALENDLY_WEBHOOK_SECRET: "", SUPABASE_SECRET_KEY: "   " });
  const texto = "falta N8N_HMAC_SECRET en el ambiente   dev";
  assert.equal(limpiador.limpiar(texto), texto);
});

test("C6 · la lista de secretos conocidos es la de RNF-02 y RNF-07", async () => {
  const { SECRETOS_CONOCIDOS, OCULTO } = await mod();
  assert.deepStrictEqual(SECRETOS_CONOCIDOS, [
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
  assert.equal(Object.isFrozen(SECRETOS_CONOCIDOS), true);
  assert.equal(OCULTO, "[oculto]");
});

// ── Filas y errores ────────────────────────────────────────────────────────────────────────

test("C7 · la fila de datos sale limpia, con null distinto de vacío y sin tocar el original", async () => {
  const { limpiador } = await montar();
  const fila = {
    resultado: "DETENIDO",
    causa: `falló con ${TRANSPORTE}`,
    hallazgos: [{ detalle: AGENDA }],
    datos: { [ALMACEN]: 1, nulo: null, vacio: "", numero: 3, bandera: true },
  };
  const copia = structuredClone(fila);
  const limpia = limpiador.limpiarValor(fila);

  sinValores(JSON.stringify(limpia), "la fila");
  assert.equal(limpia.resultado, "DETENIDO");
  assert.equal(limpia.causa, "falló con [oculto]");
  assert.equal(Array.isArray(limpia.hallazgos), true);
  assert.equal(limpia.hallazgos[0].detalle, "[oculto]");
  assert.equal(limpia.datos["[oculto]"], 1);
  assert.equal(limpia.datos.nulo, null);
  assert.equal(limpia.datos.vacio, "");
  assert.equal(limpia.datos.numero, 3);
  assert.equal(limpia.datos.bandera, true);
  assert.deepStrictEqual(fila, copia);
});

test("C8 · un mensaje de error y su causa salen limpios", async () => {
  const { limpiador } = await montar();
  const error = new Error(`sin acceso con ${ALMACEN}`, { cause: new TypeError(`firma ${TRANSPORTE}`) });
  const limpio = limpiador.limpiarError(error);

  assert.ok(limpio instanceof Error);
  assert.notEqual(limpio, error);
  assert.equal(limpio.name, "Error");
  assert.equal(limpio.message, "sin acceso con [oculto]");
  assert.equal(typeof limpio.stack, "string");
  assert.equal(limpio.cause.name, "TypeError");
  assert.equal(limpio.cause.message, "firma [oculto]");
  for (const texto of [String(limpio), limpio.stack, limpio.cause.stack, inspect(limpio)]) sinValores(texto, "el error");

  // Un Error dentro de una fila se limpia igual (spec §3, «Filas y resumen»).
  const dentro = limpiador.limpiarValor({ fallas: [error] }).fallas[0];
  assert.ok(dentro instanceof Error);
  assert.equal(dentro.message, "sin acceso con [oculto]");
  sinValores(inspect(dentro), "el error dentro de la fila");
});

// ── Consola y procesos ─────────────────────────────────────────────────────────────────────

test("C9 · la consola y los flujos de salida pasan por el limpiador", async () => {
  const { limpiador, protegerConsola } = await montar();
  const { consola, proceso, guardado, todo } = salidasSimuladas();
  const originales = () => [
    consola.log,
    consola.info,
    consola.warn,
    consola.error,
    consola.debug,
    proceso.stdout.write,
    proceso.stderr.write,
  ];
  const antes = originales();

  const restaurar = protegerConsola(limpiador, { consola, proceso });
  assert.equal(proceso.listenerCount("uncaughtException"), 1);
  assert.equal(proceso.listenerCount("unhandledRejection"), 1);

  consola.log("token", { clave: TRANSPORTE });
  consola.error(new Error(AGENDA));
  consola.warn(ALMACEN);
  consola.info(ALMACEN);
  consola.debug(ALMACEN);
  proceso.stdout.write(`${TRANSPORTE}\n`);
  proceso.stderr.write(Buffer.from(ALMACEN));

  sinValores(todo(), "la consola");
  for (const [salida, escritos] of Object.entries(guardado)) {
    assert.ok(escritos.join("").includes("[oculto]"), `${salida} no trae [oculto]: ${escritos.join("")}`);
  }

  restaurar();
  originales().forEach((metodo, i) => assert.equal(metodo, antes[i], `método ${i} sin restaurar`));
  assert.equal(proceso.listenerCount("uncaughtException"), 0);
  assert.equal(proceso.listenerCount("unhandledRejection"), 0);
});

test("C10 · un error sin capturar sale limpio", async () => {
  await mod();
  const url = pathToFileURL(resolve(CARPETA, "limpiador.mjs")).href;
  const correr = (falla) =>
    spawnSync(
      process.execPath,
      [
        "--input-type=module",
        "-e",
        `const { crearLimpiador, protegerConsola } = await import(${JSON.stringify(url)});
         protegerConsola(crearLimpiador({ env: process.env }));
         ${falla}`,
      ],
      { env: { PATH: process.env.PATH, N8N_HMAC_SECRET: TRANSPORTE }, encoding: "utf8", timeout: 20000 },
    );

  for (const falla of [
    "setImmediate(() => { throw new Error(process.env.N8N_HMAC_SECRET); });",
    "Promise.reject(new Error(process.env.N8N_HMAC_SECRET));",
  ]) {
    const hijo = correr(falla);
    sinValores(hijo.stdout + hijo.stderr, falla);
    assert.ok(hijo.stderr.includes("[oculto]"), `${falla} → ${hijo.stderr}`);
    assert.equal(typeof hijo.status, "number", falla);
    assert.notEqual(hijo.status, 0, falla);
  }
});

// ── Red ────────────────────────────────────────────────────────────────────────────────────

test("C11 · lo que sale por la red hacia el Supabase de pruebas va limpio y con su clave", async () => {
  const { limpiador, protegerFetch } = await montar();
  const llamadas = [];
  const respuestas = [];
  const fetchImpl = async (url, opciones) => {
    llamadas.push({ url: String(url), opciones });
    const respuesta = new Response("{}");
    respuestas.push(respuesta);
    return respuesta;
  };
  const protegido = protegerFetch(limpiador, fetchImpl);

  const bytes = [137, 80, 0, 255];
  const prefijo = "https://pruebas.ejemplo.test/storage/v1/object/replica/";
  const primera = await protegido(prefijo + encodeURIComponent(`paso ${AGENDA}`), {
    method: "POST",
    headers: { apikey: ALMACEN },
    body: new Uint8Array(bytes),
  });
  const segunda = await protegido("https://pruebas.ejemplo.test/rest/v1/replica_corridas", {
    method: "POST",
    headers: { apikey: ALMACEN },
    body: JSON.stringify({ causa: TRANSPORTE }),
  });

  assert.equal(llamadas.length, 2);
  assert.ok(llamadas[0].url.startsWith(prefijo), llamadas[0].url);
  assert.ok(!llamadas[0].url.includes(AGENDA), llamadas[0].url);
  assert.ok(llamadas[0].url.includes("oculto"), llamadas[0].url);
  assert.equal(llamadas[0].opciones.method, "POST");
  assert.equal(new Headers(llamadas[0].opciones.headers).get("apikey"), ALMACEN);
  assert.ok(llamadas[0].opciones.body instanceof Uint8Array);
  assert.deepStrictEqual([...llamadas[0].opciones.body], bytes);

  assert.equal(llamadas[1].url, "https://pruebas.ejemplo.test/rest/v1/replica_corridas");
  assert.equal(llamadas[1].opciones.body, '{"causa":"[oculto]"}');
  assert.equal(new Headers(llamadas[1].opciones.headers).get("apikey"), ALMACEN);

  assert.equal(primera, respuestas[0]);
  assert.equal(segunda, respuestas[1]);
});

// ── Imágenes ───────────────────────────────────────────────────────────────────────────────

/** Página simulada: `ocultar` cambia su texto y `capturar` fotografía el texto que quede. */
function pagina(texto) {
  const p = { texto, orden: [], ocultados: [], capturas: [] };
  p.ocultar = async (valores, reemplazo) => {
    await null;
    p.orden.push("ocultar");
    p.ocultados.push({ valores: [...valores], reemplazo });
    for (const valor of valores) p.texto = p.texto.split(valor).join(reemplazo);
  };
  p.capturar = async (...args) => {
    p.orden.push("capturar");
    p.capturas.push(args);
    return Buffer.from(p.texto);
  };
  return p;
}

test("C12 · la imagen del paso se toma con los secretos ya ocultos en la pantalla", async () => {
  const { limpiador, capturaLimpia } = await montar();
  limpiador.registrar(TARDE);
  const p = pagina(`hola ${TRANSPORTE} y ${TARDE}`);

  const imagen = await capturaLimpia({ limpiador, ocultar: p.ocultar, capturar: p.capturar });

  assert.deepStrictEqual(p.orden, ["ocultar", "capturar"]);
  assert.equal(p.ocultados[0].reemplazo, "[oculto]");
  assert.ok(p.ocultados[0].valores.includes(TRANSPORTE));
  assert.ok(p.ocultados[0].valores.includes(TARDE));
  assert.deepStrictEqual(p.capturas, [[]]);
  assert.ok(Buffer.isBuffer(imagen));
  assert.deepStrictEqual(imagen, Buffer.from("hola [oculto] y [oculto]"));
});

const noSeTomo = (error) => {
  assert.ok(error instanceof Error);
  assert.equal(error.message, SIN_IMAGEN);
  assert.equal(error.cause, undefined);
  sinValores(String(error), "el error");
  sinValores(error.stack, "la traza");
  return true;
};

test("C13 · si no se puede ocultar, la imagen no se toma y capturaLimpia lanza", async () => {
  const { limpiador, capturaLimpia } = await montar();

  let capturas = 0;
  await assert.rejects(
    capturaLimpia({
      limpiador,
      ocultar: async () => {
        throw new Error(TRANSPORTE);
      },
      capturar: async () => {
        capturas++;
        return Buffer.from("x");
      },
    }),
    noSeTomo,
  );
  assert.equal(capturas, 0);

  await assert.rejects(
    capturaLimpia({
      limpiador,
      ocultar: async () => {},
      capturar: async () => {
        capturas++;
        throw new Error(`captura con ${ALMACEN}`);
      },
    }),
    (error) => {
      assert.ok(error instanceof Error);
      assert.equal(error.message, "captura con [oculto]");
      sinValores(String(error), "el error");
      sinValores(error.stack, "la traza");
      return true;
    },
  );
  assert.equal(capturas, 1);
});

test("C14 · por CDP la pantalla cambia cada valor por [oculto] antes de la imagen", async () => {
  const { ocultarPorCdp } = await mod();
  const rara = 'comilla"y\\barra';
  const llamadas = [];
  const enviar = async (metodo, parametros) => {
    llamadas.push({ metodo, parametros });
    return { result: {} };
  };

  await ocultarPorCdp(enviar)([TRANSPORTE, rara], "[oculto]");

  assert.equal(llamadas.length, 1);
  assert.equal(llamadas[0].metodo, "Runtime.evaluate");
  const { expression } = llamadas[0].parametros;
  assert.equal(typeof expression, "string");

  const nodos = [{ nodeValue: `clave ${TRANSPORTE}` }, { nodeValue: "sin secretos" }, { nodeValue: `otra ${rara}` }];
  const campos = [{ value: TRANSPORTE }];
  const body = {};
  const document = {
    body,
    createTreeWalker(raiz, que) {
      assert.equal(raiz, body);
      assert.equal(que, 4);
      let i = 0;
      return { nextNode: () => nodos[i++] ?? null };
    },
    querySelectorAll(selector) {
      assert.equal(selector, "input, textarea");
      return campos;
    },
  };
  vm.runInNewContext(expression, { document, NodeFilter: { SHOW_TEXT: 4 } });

  assert.deepStrictEqual(
    nodos.map((n) => n.nodeValue),
    ["clave [oculto]", "sin secretos", "otra [oculto]"],
  );
  assert.equal(campos[0].value, "[oculto]");
});

test("C15 · si el navegador no confirma que ocultó, no hay imagen", async () => {
  const { limpiador, capturaLimpia, ocultarPorCdp } = await montar();
  const sinConfirmar = [
    async () => {
      throw new Error("sin sesión");
    },
    async () => ({ result: {}, exceptionDetails: { text: "Uncaught" } }),
  ];
  for (const enviar of sinConfirmar) {
    const ocultar = ocultarPorCdp(enviar);
    await assert.rejects(ocultar(["x-y"], "[oculto]"));
    let capturas = 0;
    await assert.rejects(
      capturaLimpia({
        limpiador,
        ocultar,
        capturar: async () => {
          capturas++;
          return Buffer.from("x");
        },
      }),
      noSeTomo,
    );
    assert.equal(capturas, 0);
  }
});

// ── Conexión al runner ─────────────────────────────────────────────────────────────────────

test("C16 · importar el runner no instala el limpiador", async () => {
  const antes = {
    log: console.log,
    stdout: process.stdout.write,
    stderr: process.stderr.write,
    fetch: globalThis.fetch,
    excepciones: process.listenerCount("uncaughtException"),
    rechazos: process.listenerCount("unhandledRejection"),
  };
  await import("./runner.mjs");
  assert.equal(console.log, antes.log);
  assert.equal(process.stdout.write, antes.stdout);
  assert.equal(process.stderr.write, antes.stderr);
  assert.equal(globalThis.fetch, antes.fetch);
  assert.equal(process.listenerCount("uncaughtException"), antes.excepciones);
  assert.equal(process.listenerCount("unhandledRejection"), antes.rechazos);
  // Presencia: el limpiador que el runner podría instalar existe.
  assert.equal(typeof (await mod()).protegerConsola, "function");
});

test("C17 · principal protege la consola y la red de la corrida", async () => {
  const { principal } = await import("./runner.mjs");
  const { consola, proceso, todo } = salidasSimuladas();
  const llamadas = [];
  const fetchPrevio = globalThis.fetch;
  const codigoPrevio = process.exitCode;
  globalThis.fetch = async (url, opciones) => {
    llamadas.push({ url: String(url), opciones });
    return new Response("{}");
  };
  try {
    await principal({
      argv: ["--caso", "diagnostico-califica-agenda", "--etapa", "todo", "--ambiente", "dev"],
      env: { N8N_HMAC_SECRET: TRANSPORTE },
      consola,
      proceso,
      salir: () => {},
      correrImpl: async () => {
        await globalThis.fetch("https://pruebas.ejemplo.test/rest/v1/replica_corridas", {
          method: "POST",
          body: JSON.stringify({ causa: TRANSPORTE }),
        });
        return { resultado: "ETAPA LISTA", codigo: 0, resumen: `RESULTADO: ETAPA LISTA — ${TRANSPORTE}` };
      },
    });

    assert.equal(llamadas.length, 1);
    assert.equal(llamadas[0].url, "https://pruebas.ejemplo.test/rest/v1/replica_corridas");
    assert.equal(llamadas[0].opciones.method, "POST");
    assert.equal(llamadas[0].opciones.body, '{"causa":"[oculto]"}');
    assert.ok(todo().includes("RESULTADO: ETAPA LISTA — [oculto]"), todo());
    assert.ok(!todo().includes(TRANSPORTE), todo());
    assert.equal(proceso.exitCode, 0, "el código sale por el proceso inyectado");
    assert.equal(proceso.listenerCount("uncaughtException"), 1);
    assert.equal(proceso.listenerCount("unhandledRejection"), 1);
  } finally {
    globalThis.fetch = fetchPrevio;
    process.exitCode = codigoPrevio;
  }
});

test("C18 · el runner nombra lo que recibió sin mostrar un secreto", () => {
  const hijo = spawnSync(
    process.execPath,
    ["replica/runner.mjs", "--caso", TRANSPORTE, "--etapa", "todo", "--ambiente", TRANSPORTE],
    { cwd: RAIZ, env: { PATH: process.env.PATH, N8N_HMAC_SECRET: TRANSPORTE }, encoding: "utf8", timeout: 30000 },
  );
  assert.equal(hijo.status, 1, hijo.stderr);
  assert.ok(hijo.stdout.split("\n")[0].startsWith("RESULTADO: NO CORRIÓ"), hijo.stdout || hijo.stderr);
  sinValores(hijo.stdout + hijo.stderr, "la línea de comandos");
  assert.ok((hijo.stdout + hijo.stderr).includes("[oculto]"), hijo.stdout + hijo.stderr);
});
