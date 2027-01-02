// Tarea 162 · bloque 3 · RF-69 (Spec §7.2, RN-29, RN-32): navegador a 375 px con filtro de red.
// CDP, WebSocket y spawn simulados y datos inventados: nunca lanza un Chromium ni abre la red.
// Se corre con: node --test replica/navegador.test.mjs
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { readFileSync } from "node:fs";
import { PassThrough } from "node:stream";
import { test } from "node:test";

// Import dinámico: cada caso falla por su cuenta mientras el módulo no existe.
const mod = () => import("./navegador.mjs");

const ORIGEN = "https://dev.ejemplo.test";
const EMAIL = "replica-prueba@replica.invalid";
const PATRONES = [{ urlPattern: "*", requestStage: "Request" }];
const OPCIONES = { timeout: 3000 };

/** Deja correr todo lo que quedó encolado, sin gastar tiempo de reloj. */
async function asentar(vueltas = 40) {
  for (let i = 0; i < vueltas; i++) await new Promise((r) => setImmediate(r));
}

/** Falla si la promesa no termina dentro de `ms`. */
function antesDe(ms, promesa) {
  let temporizador;
  const tope = new Promise((_, rechazar) => {
    temporizador = setTimeout(() => rechazar(new assert.AssertionError({ message: `no terminó en ${ms} ms` })), ms);
  });
  return Promise.race([promesa, tope]).finally(() => clearTimeout(temporizador));
}

/**
 * CDP simulado: guarda cada orden en orden, marca cuándo la respondió y deja emitir eventos con su sesión.
 * `fallar(metodo, sessionId)` responde con error; `carga` emite `Page.loadEventFired` tras `Page.navigate`.
 */
function cdpFalso({ fallar = () => false, carga = true, valores = {} } = {}) {
  const ordenes = [];
  const oyentes = new Map();
  const respuestas = {
    "Target.createTarget": { targetId: "T-1" },
    "Target.attachToTarget": { sessionId: "S-pagina" },
    "Page.navigate": { frameId: "F" },
    ...valores,
  };
  const cdp = {
    ordenes,
    on(evento, fn) {
      oyentes.set(evento, [...(oyentes.get(evento) ?? []), fn]);
    },
    emitir(evento, params, sessionId) {
      for (const fn of oyentes.get(evento) ?? []) fn(params, sessionId);
    },
    send(metodo, params, sessionId) {
      const orden = {
        metodo,
        params,
        sessionId,
        respondida: false,
        respondidasAntes: ordenes.filter((o) => o.respondida).map((o) => o.metodo),
      };
      ordenes.push(orden);
      return new Promise((resolver, rechazar) => {
        setImmediate(() => {
          if (fallar(metodo, sessionId)) return rechazar(new Error(`${metodo} falló`));
          orden.respondida = true;
          resolver(respuestas[metodo] ?? {});
          if (metodo === "Page.navigate" && carga) {
            setImmediate(() => cdp.emitir("Page.loadEventFired", {}, sessionId));
          }
        });
      });
    },
  };
  return cdp;
}

const de = (cdp, metodo) => cdp.ordenes.filter((o) => o.metodo === metodo);
const delPedido = (cdp, requestId) => cdp.ordenes.filter((o) => o.params?.requestId === requestId);

async function montar({ cdp = cdpFalso(), ...opciones } = {}) {
  const { crearPestana } = await mod();
  const pestana = await crearPestana({ cdp, origen: ORIGEN, topeMs: 50, ...opciones });
  return { cdp, pestana };
}

/** Emite la petición detenida por el filtro y espera a que quede resuelta. */
async function pausar(cdp, requestId, metodo, url, { sesion = "S-pagina", postData } = {}) {
  const request = { method: metodo, url, headers: {}, ...(postData ? { postData } : {}) };
  cdp.emitir("Fetch.requestPaused", { requestId, request }, sesion);
  await asentar();
}

/** La petición se cortó y nunca siguió. */
function cortada(cdp, requestId, sesion = "S-pagina") {
  assert.deepEqual(
    delPedido(cdp, requestId).map((o) => [o.metodo, o.params, o.sessionId]),
    [["Fetch.failRequest", { requestId, errorReason: "BlockedByClient" }, sesion]],
  );
}

/** La petición siguió y nunca se cortó. */
function siguio(cdp, requestId, sesion = "S-pagina") {
  assert.deepEqual(
    delPedido(cdp, requestId).map((o) => [o.metodo, o.params, o.sessionId]),
    [["Fetch.continueRequest", { requestId }, sesion]],
  );
}

async function decidir(peticiones) {
  const { decidirPeticion } = await mod();
  return peticiones.map((p) => [p, decidirPeticion(p, ORIGEN)]);
}

const comoPeticiones = (textos) =>
  textos.map((t) => {
    const [metodo, url] = t.split(" ");
    return { metodo, url };
  });

async function esperar(textos, permitir, motivo) {
  for (const [peticion, decision] of await decidir(comoPeticiones(textos))) {
    assert.deepEqual(decision, { permitir, motivo }, `${peticion.metodo} ${peticion.url}`);
  }
}

test("C1 · solo escribe en el origen exacto del ambiente", OPCIONES, async () => {
  await esperar(
    [
      `GET ${ORIGEN}/empezar`,
      `POST ${ORIGEN}/api/lead`,
      "GET https://calendly.com/iapro/diagnostico?name=Réplica",
      "GET https://www.youtube.com/embed/x",
    ],
    true,
    null,
  );
  await esperar(
    [
      "POST https://otro.ejemplo.test/api/lead",
      "post https://otro.ejemplo.test/x",
      "PUT https://sub.dev.ejemplo.test/x",
      "PATCH http://dev.ejemplo.test/api/lead",
      "POST https://dev.ejemplo.test:8443/api/lead",
      "DELETE https://dev.ejemplo.test.otro.test/x",
    ],
    false,
    "fuera_del_origen",
  );
});

test("C2 · Meta se bloquea siempre y solo Meta", OPCIONES, async () => {
  await esperar(
    [
      "GET https://connect.facebook.net/en_US/fbevents.js",
      "GET https://www.facebook.com/tr/?id=1&ev=PageView",
      "GET https://facebook.com/",
      "POST https://www.facebook.com/tr/",
    ],
    false,
    "pixel",
  );
  await esperar(["GET https://notfacebook.com/", "GET https://facebook.com.ejemplo.test/"], true, null);
});

test("C3 · todo POST a calendly.com se bloquea", OPCIONES, async () => {
  await esperar(
    ["POST https://calendly.com/api/booking/invitees", "POST https://api.calendly.com/scheduled_events"],
    false,
    "calendly_post",
  );
  await esperar(["GET https://assets.calendly.com/assets/external/widget.js"], true, null);
});

test("C4 · lo que no se puede leer se bloquea", OPCIONES, async () => {
  const casos = [
    { metodo: "POST", url: "no-es-una-url" },
    { metodo: "POST", url: "data:text/plain,hola" },
    { url: `${ORIGEN}/api/lead` },
    { metodo: "GET" },
  ];
  for (const [peticion, decision] of await decidir(casos)) {
    assert.deepEqual(decision, { permitir: false, motivo: "no_reconocida" }, JSON.stringify(peticion));
  }
});

test("C5 · el filtro y los 375 px están puestos antes de navegar", OPCIONES, async () => {
  const { ANCHO_MOVIL } = await mod();
  assert.equal(ANCHO_MOVIL, 375);
  const { cdp, pestana } = await montar();
  await antesDe(1000, pestana.navegar(`${ORIGEN}/empezar`));

  const [navegacion] = de(cdp, "Page.navigate");
  assert.equal(navegacion.sessionId, "S-pagina");
  assert.equal(navegacion.params.url, `${ORIGEN}/empezar`);
  const previas = cdp.ordenes.slice(0, cdp.ordenes.indexOf(navegacion));
  const previa = (metodo) => {
    const orden = previas.find((o) => o.metodo === metodo && o.sessionId === "S-pagina");
    assert.ok(orden, `${metodo} no se envió antes de navegar`);
    assert.ok(navegacion.respondidasAntes.includes(metodo), `${metodo} no se había respondido al navegar`);
    return orden.params;
  };
  assert.deepEqual(previa("Fetch.enable").patterns, PATRONES);
  const pantalla = previa("Emulation.setDeviceMetricsOverride");
  assert.equal(pantalla.width, 375);
  assert.equal(pantalla.mobile, true);
  const adjuntar = previa("Target.setAutoAttach");
  assert.equal(adjuntar.autoAttach, true);
  assert.equal(adjuntar.waitForDebuggerOnStart, true);
  assert.equal(adjuntar.flatten, true);
});

test("C6 · bloquea y anota la escritura fuera del origen", OPCIONES, async () => {
  const { cdp, pestana } = await montar();
  await pausar(cdp, "R-1", "POST", "https://otro.ejemplo.test/api/lead?utm_source=ig_bio", {
    postData: JSON.stringify({ email: EMAIL }),
  });
  await pausar(cdp, "R-2", "POST", `${ORIGEN}/api/lead`);

  cortada(cdp, "R-1");
  siguio(cdp, "R-2");
  assert.deepEqual(pestana.anotaciones(), [
    { motivo: "fuera_del_origen", metodo: "POST", origen: "https://otro.ejemplo.test", ruta: "/api/lead" },
  ]);
  const texto = JSON.stringify(pestana.anotaciones());
  assert.ok(!texto.includes("utm_source"));
  assert.ok(!texto.includes("replica-prueba"));
});

test("C7 · el Pixel queda intentado, nunca enviado", OPCIONES, async () => {
  const { cdp, pestana } = await montar();
  await pausar(cdp, "R-3", "GET", "https://connect.facebook.net/en_US/fbevents.js");
  await pausar(cdp, "R-4", "GET", "https://www.facebook.com/tr/?id=1&ev=PageView");

  cortada(cdp, "R-3");
  cortada(cdp, "R-4");
  assert.deepEqual(pestana.pixel(), [
    { evento: null, estado: "intentado", origen: "https://connect.facebook.net", ruta: "/en_US/fbevents.js" },
    { evento: "PageView", estado: "intentado", origen: "https://www.facebook.com", ruta: "/tr/" },
  ]);
  assert.deepEqual(
    pestana.anotaciones().map((a) => [a.motivo, a.ruta]),
    [
      ["pixel", "/en_US/fbevents.js"],
      ["pixel", "/tr/"],
    ],
  );
  assert.ok(!JSON.stringify(pestana.pixel()).includes("enviado"));
});

test("C8 · ningún POST llega a calendly.com", OPCIONES, async () => {
  for (const type of ["iframe", "worker"]) {
    const { cdp, pestana } = await montar();
    cdp.emitir(
      "Target.attachedToTarget",
      {
        sessionId: "S-iframe",
        targetInfo: { targetId: "T-2", type, url: "https://calendly.com/iapro/diagnostico" },
        waitingForDebugger: true,
      },
      "S-pagina",
    );
    await asentar();
    await pausar(cdp, "R-5", "POST", "https://calendly.com/api/booking/invitees", { sesion: "S-iframe" });
    await pausar(cdp, "R-6", "GET", "https://calendly.com/iapro/diagnostico", { sesion: "S-iframe" });

    const delHijo = cdp.ordenes.filter((o) => o.sessionId === "S-iframe").map((o) => o.metodo);
    const corre = delHijo.indexOf("Runtime.runIfWaitingForDebugger");
    assert.ok(corre >= 0, `${type}: el destino no siguió corriendo`);
    for (const metodo of ["Fetch.enable", "Target.setAutoAttach"]) {
      const i = delHijo.indexOf(metodo);
      assert.ok(i >= 0 && i < corre, `${type}: ${metodo} tiene que enviarse antes de que el destino corra`);
    }
    const filtro = cdp.ordenes.find((o) => o.sessionId === "S-iframe" && o.metodo === "Fetch.enable");
    assert.deepEqual(filtro.params.patterns, PATRONES);
    cortada(cdp, "R-5", "S-iframe");
    siguio(cdp, "R-6", "S-iframe");
    assert.deepEqual(pestana.anotaciones(), [
      { motivo: "calendly_post", metodo: "POST", origen: "https://calendly.com", ruta: "/api/booking/invitees" },
    ]);
  }
});

test("C9 · sin filtro o sin 375 px no navega", OPCIONES, async () => {
  const { crearPestana } = await mod();
  for (const roto of ["Fetch.enable", "Emulation.setDeviceMetricsOverride", "Target.setAutoAttach"]) {
    const cdp = cdpFalso({ fallar: (metodo) => metodo === roto });
    await assert.rejects(antesDe(1000, crearPestana({ cdp, origen: ORIGEN, topeMs: 50 })), Error, roto);
    await asentar();
    assert.equal(de(cdp, roto).length >= 1, true, `${roto} tenía que enviarse`);
    assert.equal(de(cdp, "Page.navigate").length, 0, roto);
  }
  const cdp = cdpFalso();
  await assert.rejects(antesDe(1000, crearPestana({ cdp, origen: "no-es-un-origen", topeMs: 50 })), Error);
  await asentar();
  assert.equal(de(cdp, "Target.createTarget").length, 0);
  assert.equal(de(cdp, "Page.navigate").length, 0);
});

test("C10 · una petición o un destino que no se puede filtrar no corre", OPCIONES, async () => {
  const cdp = cdpFalso({ fallar: (metodo, sesion) => metodo === "Fetch.enable" && sesion === "S-roto" });
  const { pestana } = await montar({ cdp });
  cdp.emitir("Fetch.requestPaused", { requestId: "R-7", request: { method: "GET" } }, "S-pagina");
  await asentar();
  cortada(cdp, "R-7");
  assert.deepEqual(
    pestana.anotaciones().map((a) => a.motivo),
    ["no_reconocida"],
  );

  cdp.emitir(
    "Target.attachedToTarget",
    {
      sessionId: "S-roto",
      targetInfo: { targetId: "T-3", type: "iframe", url: "https://otro.ejemplo.test/" },
      waitingForDebugger: true,
    },
    "S-pagina",
  );
  await asentar();
  assert.equal(
    cdp.ordenes.filter((o) => o.sessionId === "S-roto" && o.metodo === "Runtime.runIfWaitingForDebugger").length,
    0,
  );
  assert.deepEqual(
    de(cdp, "Target.detachFromTarget").map((o) => o.params),
    [{ sessionId: "S-roto" }],
  );
});

test("C11 · más de 375 px queda como hallazgo con la pantalla y el ancho", OPCIONES, async () => {
  const medir = async (value) => {
    const cdp = cdpFalso({ valores: { "Runtime.evaluate": { result: { value } } } });
    const { pestana } = await montar({ cdp });
    const devuelto = await pestana.revisarAncho("/empezar · contacto");
    assert.equal(de(cdp, "Runtime.evaluate")[0]?.sessionId, "S-pagina");
    return { devuelto, hallazgos: pestana.hallazgos() };
  };
  const esperado = { pantalla: "/empezar · contacto", ancho: 412, maximo: 375 };
  assert.deepEqual(await medir(412), { devuelto: esperado, hallazgos: [esperado] });
  assert.deepEqual(await medir(375), { devuelto: null, hallazgos: [] });
  assert.deepEqual(await medir(360), { devuelto: null, hallazgos: [] });
});

test("C12 · una página que no carga corta en su tope", OPCIONES, async () => {
  const cdp = cdpFalso({ carga: false });
  const { pestana } = await montar({ cdp });
  await assert.rejects(antesDe(1000, pestana.navegar(`${ORIGEN}/empezar?utm_source=ig_bio`)), (error) => {
    assert.ok(error instanceof Error);
    assert.notEqual(error.code, "ERR_ASSERTION", "navegar no cortó en 1 segundo");
    assert.ok(error.message.includes("/empezar"), error.message);
    assert.ok(!error.message.includes("utm_source"), error.message);
    return true;
  });
  assert.equal(de(cdp, "Page.navigate").length, 1);
});

test("C13 · la foto es la imagen de la pantalla y cerrar cierra la pestaña", OPCIONES, async () => {
  const data = Buffer.from("png-ficticio").toString("base64");
  const cdp = cdpFalso({ valores: { "Page.captureScreenshot": { data } } });
  const { pestana } = await montar({ cdp });
  assert.equal(pestana.foto.length, 0);
  const imagen = await pestana.foto();
  assert.ok(Buffer.isBuffer(imagen));
  assert.deepEqual(imagen, Buffer.from("png-ficticio"));
  await pestana.cerrar();
  assert.deepEqual(
    de(cdp, "Page.captureScreenshot").map((o) => [o.params.format, o.sessionId]),
    [["png", "S-pagina"]],
  );
  assert.deepEqual(
    de(cdp, "Target.closeTarget").map((o) => o.params),
    [{ targetId: "T-1" }],
  );
});

/** Clase WebSocket simulada: se abre sola, guarda lo enviado y deja emitir mensajes y el cierre. */
function socketFalso() {
  const abiertos = [];
  class SocketFalso {
    static CONNECTING = 0;
    static OPEN = 1;
    static CLOSING = 2;
    static CLOSED = 3;
    constructor(url) {
      this.url = url;
      this.readyState = 0;
      this.enviados = [];
      this.oyentes = new Map();
      abiertos.push(this);
      setImmediate(() => {
        this.readyState = 1;
        this.disparar("open", {});
      });
    }
    addEventListener(tipo, fn) {
      this.oyentes.set(tipo, [...(this.oyentes.get(tipo) ?? []), fn]);
    }
    removeEventListener(tipo, fn) {
      this.oyentes.set(
        tipo,
        (this.oyentes.get(tipo) ?? []).filter((otro) => otro !== fn),
      );
    }
    disparar(tipo, evento) {
      const completo = { type: tipo, ...evento };
      this[`on${tipo}`]?.(completo);
      for (const fn of this.oyentes.get(tipo) ?? []) fn(completo);
    }
    send(texto) {
      this.enviados.push(texto);
    }
    recibir(mensaje) {
      this.disparar("message", { data: JSON.stringify(mensaje) });
    }
    close() {
      this.readyState = 3;
      this.disparar("close", { code: 1006 });
    }
  }
  return { SocketFalso, abiertos };
}

test("C14 · el transporte CDP empareja respuestas, errores y eventos", OPCIONES, async () => {
  const { conectarCdp } = await mod();
  const { SocketFalso, abiertos } = socketFalso();
  const url = "ws://127.0.0.1:9222/devtools/browser/x";
  const cdp = await antesDe(1000, Promise.resolve(conectarCdp({ url, WebSocketImpl: SocketFalso })));
  const [socket] = abiertos;
  assert.equal(socket.url, url);

  const recibidos = [];
  cdp.on("Fetch.requestPaused", (params, sesion) => recibidos.push(["a", params, sesion]));
  cdp.on("Fetch.requestPaused", (params, sesion) => recibidos.push(["b", params, sesion]));

  const params = { url: `${ORIGEN}/` };
  const primero = cdp.send("Page.navigate", params, "S-pagina");
  const segundo = cdp.send("Page.navigate", params, "S-pagina");
  const errorSegundo = assert.rejects(antesDe(1000, segundo), (e) => e.code !== "ERR_ASSERTION");
  await asentar();
  assert.deepEqual(
    socket.enviados.map((t) => JSON.parse(t)),
    [
      { id: 1, method: "Page.navigate", params, sessionId: "S-pagina" },
      { id: 2, method: "Page.navigate", params, sessionId: "S-pagina" },
    ],
  );
  socket.recibir({ id: 1, result: { frameId: "F" } });
  assert.deepEqual(await antesDe(1000, primero), { frameId: "F" });
  socket.recibir({ id: 2, error: { message: "x" } });
  await errorSegundo;

  socket.recibir({ method: "Fetch.requestPaused", params: { requestId: "R-1" }, sessionId: "S-pagina" });
  await asentar();
  assert.deepEqual(recibidos, [
    ["a", { requestId: "R-1" }, "S-pagina"],
    ["b", { requestId: "R-1" }, "S-pagina"],
  ]);

  const pendiente = cdp.send("Page.navigate", params, "S-pagina");
  const errorPendiente = assert.rejects(antesDe(1000, pendiente), (e) => e.code !== "ERR_ASSERTION");
  await asentar();
  socket.close();
  await errorPendiente;
});

/** `spawn` simulado: el proceso tiene `stderr` y `kill` espía; `alLanzar` decide qué le pasa después. */
function spawnFalso(alLanzar = () => {}) {
  const lanzados = [];
  const spawnImpl = (ruta, args) => {
    const proceso = new EventEmitter();
    proceso.stderr = new PassThrough();
    proceso.stdout = new PassThrough();
    proceso.muertes = 0;
    proceso.kill = () => {
      proceso.muertes++;
      setImmediate(() => {
        proceso.emit("exit", null, "SIGTERM");
        proceso.emit("close", null, "SIGTERM");
      });
      return true;
    };
    lanzados.push({ ruta, args, proceso });
    setImmediate(() => alLanzar(proceso));
    return proceso;
  };
  return { spawnImpl, lanzados };
}

test("C15 · lanzar Chromium entrega su dirección o corta en el tope", OPCIONES, async () => {
  const { lanzarChromium } = await mod();
  const ruta = "/ruta/ficticia/chromium";
  const wsUrl = "ws://127.0.0.1:9222/devtools/browser/abc";

  const bien = spawnFalso((p) => p.stderr.write(`DevTools listening on ${wsUrl}\n`));
  const chromium = await antesDe(1000, lanzarChromium({ ruta, topeMs: 50, spawnImpl: bien.spawnImpl }));
  assert.equal(chromium.wsUrl, wsUrl);
  assert.equal(bien.lanzados.length, 1);
  const [{ args, proceso }] = bien.lanzados;
  assert.equal(bien.lanzados[0].ruta, ruta);
  assert.ok(args.includes("--headless=new"));
  assert.ok(args.includes("--remote-debugging-port=0"));
  assert.ok(args.some((a) => a.startsWith("--user-data-dir=")));
  assert.equal(proceso.muertes, 0);
  await antesDe(1000, Promise.resolve(chromium.cerrar()));
  assert.equal(proceso.muertes, 1);

  const muere = spawnFalso((p) => {
    p.exitCode = 1;
    p.emit("exit", 1, null);
    p.emit("close", 1, null);
  });
  await assert.rejects(
    antesDe(1000, lanzarChromium({ ruta, topeMs: 50, spawnImpl: muere.spawnImpl })),
    (e) => e instanceof Error && e.code !== "ERR_ASSERTION",
  );

  const mudo = spawnFalso();
  await assert.rejects(
    antesDe(1000, lanzarChromium({ ruta, topeMs: 50, spawnImpl: mudo.spawnImpl })),
    (e) => e instanceof Error && e.code !== "ERR_ASSERTION",
  );
  assert.equal(mudo.lanzados[0].proceso.muertes, 1);
});

test("C16 · cada escritura que pasa avisa antes de seguir", OPCIONES, async () => {
  const avisos = [];
  let soltar;
  const alEscribir = (aviso) => {
    avisos.push(aviso);
    return new Promise((r) => {
      soltar = r;
    });
  };
  const { cdp } = await montar({ alEscribir });

  await pausar(cdp, "R-8", "POST", `${ORIGEN}/api/lead?utm_source=ig_bio`, {
    postData: JSON.stringify({ email: EMAIL }),
  });
  assert.deepEqual(avisos, [{ metodo: "POST", origen: ORIGEN, ruta: "/api/lead" }]);
  assert.deepEqual(delPedido(cdp, "R-8"), [], "la petición no se resuelve mientras el aviso no termina");
  soltar();
  await asentar();
  siguio(cdp, "R-8");
  const texto = JSON.stringify(avisos);
  assert.ok(!texto.includes("utm_source"));
  assert.ok(!texto.includes("replica-prueba"));

  await pausar(cdp, "R-9", "GET", `${ORIGEN}/empezar`);
  siguio(cdp, "R-9");
  await pausar(cdp, "R-10", "POST", "https://otro.ejemplo.test/api/lead");
  cortada(cdp, "R-10");
  assert.equal(avisos.length, 1);

  let rechazados = 0;
  const otra = await montar({
    alEscribir: async () => {
      rechazados++;
      throw new Error("x");
    },
  });
  await pausar(otra.cdp, "R-11", "POST", `${ORIGEN}/api/lead`);
  assert.equal(rechazados, 1);
  cortada(otra.cdp, "R-11");
  assert.deepEqual(otra.pestana.anotaciones(), [
    { motivo: "no_reconocida", metodo: "POST", origen: ORIGEN, ruta: "/api/lead" },
  ]);
});

test("C17 · navegador.mjs solo usa módulos de Node y no carga nada a mano", OPCIONES, () => {
  const fuente = readFileSync(new URL("./navegador.mjs", import.meta.url), "utf8");
  const cargados = [...fuente.matchAll(/(?:from|^import) +['"]([^'"]+)['"]/gm)].map((m) => m[1]);
  assert.deepEqual(
    cargados.filter((nombre) => !nombre.startsWith("node:")),
    [],
  );
  assert.ok(!/require\(|import\(/.test(fuente));
  assert.ok(fuente.includes("decidirPeticion"));
});
