// Tarea 162 · bloque 1 · RF-68 (Spec §7.2): etapas nombradas y encadenadas, con una imagen por paso.
// Pestaña, cargador, marca y red simulados. Se corre con: node --test replica/etapas.test.mjs
import assert from "node:assert/strict";
import { test } from "node:test";

// Import dinámico: cada caso falla por su cuenta mientras el módulo no existe.
const etapasMod = () => import("./etapas.mjs");

const CORRIDA = "corrida-prueba-68";
const CLAVE = "clave-ficticia-68";
const SUPABASE = { url: "https://pruebas.supabase.invalid", clave: CLAVE };
const EMAIL = "replica-68@replica.invalid";
const NOMBRES = ["entrada", "contacto", "preguntas", "cita", "recordatorios", "correos"];
const LEAD = "https://app.ejemplo.test/api/lead";

/** `foto` guarda el rótulo; cualquier otra propiedad que se lea queda en `otros`. */
function pestanaEspia(foto = async () => Buffer.from("png-68")) {
  const rotulos = [];
  const otros = [];
  const base = {
    foto: async (rotulo) => {
      rotulos.push(rotulo);
      return foto(rotulo);
    },
  };
  const pestana = new Proxy(base, {
    get(objeto, clave) {
      if (clave !== "foto" && clave !== "then" && typeof clave === "string") otros.push(clave);
      return objeto[clave];
    },
  });
  return { pestana, rotulos, otros };
}

function marcaEspia() {
  const marca = {
    llamadas: 0,
    encender() {
      marca.llamadas++;
    },
  };
  return marca;
}

function fetchEspia(responder = () => new Response(JSON.stringify({ Key: "x" }), { status: 200 })) {
  const pedidos = [];
  const fetchImpl = async (url, init = {}) => {
    const pedido = { url: String(url), metodo: init.method, encabezados: new Headers(init.headers), cuerpo: init.body };
    pedidos.push(pedido);
    return responder(pedido);
  };
  return { pedidos, fetchImpl };
}

/** Módulo simulado: sin `correr` propio, corre todos sus pasos y termina. */
function modulo(pasos = ["revisar"], correr) {
  return Object.freeze({
    pasos,
    correr:
      correr ??
      (async (contexto) => {
        for (const paso of pasos) await contexto.paso(paso, async () => {});
        return { resultado: "ETAPA LISTA" };
      }),
  });
}

/** Cargador de prueba: un módulo para cada etapa, salvo los que el caso cambia (o pone en null). */
function cargador(cambios = {}) {
  const llamadas = [];
  const cargarEtapa = async (nombre) => {
    llamadas.push(nombre);
    return Object.hasOwn(cambios, nombre) ? cambios[nombre] : modulo();
  };
  return { llamadas, cargarEtapa };
}

function montar({ cambios, foto, responder, ...resto } = {}) {
  const tab = pestanaEspia(foto);
  const marca = marcaEspia();
  const red = fetchEspia(responder);
  const carga = cargador(cambios);
  const opciones = {
    etapa: "todo",
    pestana: tab.pestana,
    corrida: CORRIDA,
    supabase: SUPABASE,
    cargarEtapa: carga.cargarEtapa,
    fetchImpl: red.fetchImpl,
    marca,
    ...resto,
  };
  return { tab, marca, red, carga, opciones };
}

async function correr(opciones) {
  const { correrCadena } = await etapasMod();
  return correrCadena(opciones);
}

const nombres = (porEtapa) => porEtapa.map((e) => e.etapa ?? e.nombre);

function incluye(texto, ...partes) {
  for (const parte of partes) assert.ok(String(texto).includes(parte), `«${texto}» no contiene «${parte}»`);
}

const lineaCon = (notas, ...partes) => notas.some((n) => partes.every((p) => String(n).includes(p)));

test("C1 · las seis etapas con nombre, orden y cota", async () => {
  const { ETAPAS } = await etapasMod();
  assert.deepEqual(
    ETAPAS.map((e) => ({ ...e })),
    [
      { nombre: "entrada", cota: 1 },
      { nombre: "contacto", cota: 2 },
      { nombre: "preguntas", cota: 2 },
      { nombre: "cita", cota: 2 },
      { nombre: "recordatorios", cota: 2 },
      { nombre: "correos", cota: 3 },
    ],
  );
  assert.equal(Object.isFrozen(ETAPAS), true);
  for (const etapa of ETAPAS) assert.equal(Object.isFrozen(etapa), true, etapa.nombre);
});

test("C2 · todo da las seis y un nombre da solo esa", async () => {
  const { ETAPAS, resolverEtapas } = await etapasMod();
  assert.deepEqual(resolverEtapas("todo").map((e) => e.nombre), NOMBRES);
  assert.deepEqual(resolverEtapas("contacto").map((e) => e.nombre), ["contacto"]);
  assert.equal(resolverEtapas("pagos"), null);
  assert.deepEqual(
    resolverEtapas("extra", [...ETAPAS, { nombre: "extra", cota: 1 }]).map((e) => e.nombre),
    ["extra"],
  );
});

test("C3 · una etapa que no existe termina en NO CORRIÓ nombrándola", async () => {
  const m = montar({ etapa: "pagos" });
  const r = await correr(m.opciones);
  assert.equal(r.resultado, "NO CORRIÓ");
  incluye(r.causa, "pagos");
  assert.equal(m.carga.llamadas.length, 0);
  assert.deepEqual(m.tab.rotulos, []);
  assert.deepEqual(m.tab.otros, []);
  assert.equal(m.marca.llamadas, 0);
  assert.equal(m.red.pedidos.length, 0);
});

test("C4 · todo corre las seis seguidas con la misma pestaña", async () => {
  const vistos = [];
  const cambios = Object.fromEntries(
    NOMBRES.map((nombre) => [
      nombre,
      modulo(["revisar"], async (contexto) => {
        vistos.push({ etapa: contexto.etapa, pestana: contexto.pestana, corrida: contexto.corrida });
        await contexto.paso("revisar", async () => {});
        return { resultado: "ETAPA LISTA" };
      }),
    ]),
  );
  const m = montar({ cambios });
  const r = await correr(m.opciones);
  assert.deepEqual(vistos.map((v) => v.etapa), NOMBRES);
  for (const v of vistos) {
    assert.equal(v.pestana, m.tab.pestana);
    assert.equal(v.corrida, CORRIDA);
  }
  assert.equal(m.tab.rotulos.length, 6);
  assert.deepEqual(m.tab.otros, []);
  assert.equal(r.resultado, "ETAPA LISTA");
  assert.deepEqual(nombres(r.porEtapa), NOMBRES);
});

test("C5 · si preguntas se detiene, cita no se ejecuta", async () => {
  const ejecutadas = [];
  const anotar = (nombre) =>
    modulo(["revisar"], async () => {
      ejecutadas.push(nombre);
      return { resultado: "ETAPA LISTA" };
    });
  const m = montar({
    cambios: {
      contacto: modulo(["revisar"], async (contexto) => {
        await contexto.antesDeEscribir({ metodo: "POST", url: LEAD, desde: "pantalla" });
        return { resultado: "ETAPA LISTA" };
      }),
      preguntas: modulo(["revisar"], async () => ({
        resultado: "DETENIDO",
        paso: "responder-3",
        causa: "falta el botón",
      })),
      cita: anotar("cita"),
      recordatorios: anotar("recordatorios"),
      correos: anotar("correos"),
    },
  });
  const r = await correr(m.opciones);
  assert.deepEqual(ejecutadas, []);
  assert.equal(r.resultado, "DETENIDO");
  assert.equal(r.etapa, "preguntas");
  assert.equal(r.paso, "responder-3");
  incluye(r.causa, "preguntas", "responder-3");
});

test("C6 · un error después de avisar la escritura deja DETENIDO", async () => {
  let aviso;
  let preguntas = 0;
  const m = montar({
    cambios: {
      contacto: modulo(["llenar", "enviar"], async (contexto) => {
        await contexto.paso("llenar", async () => {});
        aviso = await contexto.antesDeEscribir({ metodo: "POST", url: LEAD, desde: "pantalla" });
        await contexto.paso("enviar", async () => {
          throw new Error("sin red");
        });
        return { resultado: "ETAPA LISTA" };
      }),
      preguntas: modulo(["revisar"], async () => {
        preguntas++;
        return { resultado: "ETAPA LISTA" };
      }),
    },
  });
  const r = await correr(m.opciones);
  assert.deepEqual(aviso, { ok: true });
  assert.equal(m.marca.llamadas, 1);
  assert.equal(r.resultado, "DETENIDO");
  assert.equal(r.etapa, "contacto");
  assert.equal(r.paso, "enviar");
  incluye(r.causa, "contacto", "enviar", "sin red");
  assert.equal(preguntas, 0);
  assert.deepEqual(m.tab.rotulos, ["01-entrada-revisar", "02-contacto-llenar", "03-contacto-enviar"]);
});

test("C7 · sin escritura avisada es NO CORRIÓ y al retomar es DETENIDO", async () => {
  for (const [email, resultado] of [
    [undefined, "NO CORRIÓ"],
    [EMAIL, "DETENIDO"],
  ]) {
    let emailVisto = "no corrió";
    const m = montar({
      email,
      cambios: {
        entrada: modulo(["abrir"], async (contexto) => {
          emailVisto = contexto.email;
          return { resultado: "NO CORRIÓ", paso: "abrir" };
        }),
      },
    });
    const r = await correr(m.opciones);
    assert.equal(r.resultado, resultado);
    assert.equal(r.etapa, "entrada");
    assert.equal(r.paso, "abrir");
    assert.equal(emailVisto, email);
    assert.deepEqual(nombres(r.porEtapa), ["entrada"]);
    assert.equal(m.marca.llamadas, 0);
  }
});

test("C8 · solo una escritura que no es del Supabase de pruebas cuenta como escrita", async () => {
  const variantes = [
    [
      "a",
      [
        {
          metodo: "POST",
          url: `${SUPABASE.url}/storage/v1/object/replica/${CORRIDA}/01-contacto-enviar.png`,
          desde: "supabase",
        },
      ],
      "NO CORRIÓ",
      0,
    ],
    ["b", [], "DETENIDO", 1],
    ["c", [{ metodo: "POST", url: LEAD }], "DETENIDO", 1],
    [
      "d",
      [{ metodo: "POST", url: "https://app.ejemplo.test/api/calendly", desde: "fuera_de_pantalla" }],
      "DETENIDO",
      1,
    ],
  ];
  for (const [letra, args, resultado, encendidas] of variantes) {
    const m = montar({
      etapa: "contacto",
      cambios: {
        contacto: modulo(["enviar"], async (contexto) => {
          await contexto.paso("enviar", async () => {
            await contexto.antesDeEscribir(...args);
            throw new Error("sin red");
          });
          return { resultado: "ETAPA LISTA" };
        }),
      },
    });
    const r = await correr(m.opciones);
    assert.equal(r.resultado, resultado, `(${letra}) ${r.causa}`);
    assert.equal(m.marca.llamadas, encendidas, `(${letra}) marca`);
    incluye(r.causa, "sin red");
  }
});

test("C9 · una etapa sin módulo detiene la cadena nombrándola", async () => {
  const escribe = modulo(["revisar"], async (contexto) => {
    await contexto.antesDeEscribir();
    return { resultado: "ETAPA LISTA" };
  });
  const conEscritura = montar({ cambios: { contacto: escribe, cita: null } });
  const r = await correr(conEscritura.opciones);
  assert.equal(r.resultado, "DETENIDO");
  assert.equal(r.etapa, "cita");
  assert.equal(r.paso, "cargar");
  incluye(r.causa, "cita");

  const invalidos = [
    ["sin módulo", null],
    ["sin correr", Object.freeze({ pasos: ["abrir"] })],
    ["pasos vacío", modulo([], async () => ({ resultado: "ETAPA LISTA" }))],
    ["paso mal nombrado", modulo(["Paso 1"], async () => ({ resultado: "ETAPA LISTA" }))],
  ];
  for (const [caso, entrada] of invalidos) {
    const m = montar({ cambios: { entrada } });
    const salida = await correr(m.opciones);
    assert.equal(salida.resultado, "NO CORRIÓ", caso);
    assert.equal(salida.etapa, "entrada", caso);
    assert.equal(salida.paso, "cargar", caso);
    assert.deepEqual(m.tab.rotulos, [], caso);
    assert.deepEqual(m.tab.otros, [], caso);
    assert.equal(m.red.pedidos.length, 0, caso);
  }
});

test("C10 · un paso no declarado detiene la etapa", async () => {
  let ejecutado = false;
  let contacto = 0;
  const m = montar({
    cambios: {
      entrada: modulo(["abrir"], async (contexto) => {
        try {
          await contexto.paso("otro", async () => {
            ejecutado = true;
          });
        } catch {
          // la etapa atrapa el error: igual se tiene que detener
        }
        return { resultado: "ETAPA LISTA" };
      }),
      contacto: modulo(["revisar"], async () => {
        contacto++;
        return { resultado: "ETAPA LISTA" };
      }),
    },
  });
  const r = await correr(m.opciones);
  assert.equal(ejecutado, false);
  assert.equal(m.tab.rotulos.some((x) => x.includes("otro")), false);
  assert.equal(r.resultado, "NO CORRIÓ");
  assert.equal(r.etapa, "entrada");
  assert.equal(r.paso, "otro");
  incluye(r.causa, "entrada", "otro");
  assert.equal(contacto, 0);
});

test("C11 · agregar una etapa no cambia las anteriores", async () => {
  const { ETAPAS } = await etapasMod();
  const conExtra = montar({ etapas: [...ETAPAS, { nombre: "extra", cota: 1 }] });
  const solas = montar();
  const a = await correr(conExtra.opciones);
  const b = await correr(solas.opciones);
  assert.equal(a.resultado, "ETAPA LISTA");
  assert.equal(b.resultado, "ETAPA LISTA");
  assert.equal(b.porEtapa.length, 6);
  assert.equal(b.fotos.length, 6);
  assert.deepStrictEqual(a.porEtapa.slice(0, 6), b.porEtapa);
  assert.deepStrictEqual(a.fotos.slice(0, 6), b.fotos);
  assert.deepEqual(nombres(a.porEtapa), [...NOMBRES, "extra"]);
  assert.deepEqual(a.fotos.slice(6), ["07-extra-revisar"]);
});

test("C12 · una imagen por paso ejecutado, numerada y en orden", async () => {
  const m = montar({
    etapas: [
      { nombre: "entrada", cota: 1 },
      { nombre: "contacto", cota: 2 },
    ],
    cambios: { entrada: modulo(["abrir", "cookies"]), contacto: modulo(["llenar", "enviar"]) },
  });
  const r = await correr(m.opciones);
  const esperados = ["01-entrada-abrir", "02-entrada-cookies", "03-contacto-llenar", "04-contacto-enviar"];
  assert.deepEqual(m.tab.rotulos, esperados);
  assert.deepEqual(
    m.red.pedidos.map((p) => `${p.metodo} ${p.url.split("/").pop()}`),
    esperados.map((x) => `POST ${x}.png`),
  );
  assert.deepEqual(r.fotos, esperados);
});

test("C13 · un paso saltado no deja imagen y la numeración sigue", async () => {
  const m = montar({
    etapa: "entrada",
    cambios: {
      entrada: modulo(["abrir", "cookies", "titulo"], async (contexto) => {
        await contexto.paso("abrir", async () => {});
        await contexto.saltar("cookies", "ya decididas");
        await contexto.paso("titulo", async () => {});
        return { resultado: "ETAPA LISTA" };
      }),
    },
  });
  const r = await correr(m.opciones);
  assert.equal(r.resultado, "ETAPA LISTA");
  assert.deepEqual(m.tab.rotulos, ["01-entrada-abrir", "02-entrada-titulo"]);
  assert.ok(lineaCon(r.notas, "cookies", "ya decididas"), JSON.stringify(r.notas));
});

test("C14 · la imagen va al bucket replica con la clave solo en apikey", async () => {
  const m = montar({ etapa: "contacto", cambios: { contacto: modulo(["llenar", "enviar"]) } });
  await correr(m.opciones);
  assert.equal(m.red.pedidos.length, 2);
  const [primero] = m.red.pedidos;
  assert.equal(primero.metodo, "POST");
  assert.equal(primero.url, `${SUPABASE.url}/storage/v1/object/replica/${CORRIDA}/01-contacto-llenar.png`);
  assert.equal(primero.encabezados.get("apikey"), CLAVE);
  assert.equal(primero.encabezados.get("content-type"), "image/png");
  assert.deepEqual(Buffer.from(await new Response(primero.cuerpo).arrayBuffer()), Buffer.from("png-68"));
  assert.equal(primero.url.includes(CLAVE), false);
  for (const [nombre, valor] of primero.encabezados) {
    if (nombre !== "apikey") assert.equal(valor.includes(CLAVE), false, nombre);
  }
});

test("C15 · si la imagen no se guarda, la cadena sigue y lo anota", async () => {
  const m = montar({
    etapa: "entrada",
    cambios: { entrada: modulo(["abrir", "cookies"]) },
    responder: (pedido) => {
      if (pedido.url.includes("01-entrada-abrir")) return new Response("detalle-interno-68", { status: 500 });
      throw new TypeError("fetch failed");
    },
  });
  const r = await correr(m.opciones);
  assert.equal(r.resultado, "ETAPA LISTA");
  assert.deepEqual(r.fotos, []);
  assert.ok(lineaCon(r.notas, "no se pudo guardar la imagen 01-entrada-abrir"), JSON.stringify(r.notas));
  assert.ok(lineaCon(r.notas, "no se pudo guardar la imagen 02-entrada-cookies"), JSON.stringify(r.notas));
  const todo = JSON.stringify(r);
  assert.equal(todo.includes(CLAVE), false);
  assert.equal(todo.includes("detalle-interno-68"), false);
});

test("C16 · si la foto falla, ese paso no sube imagen y la cadena sigue", async () => {
  const m = montar({
    etapa: "entrada",
    cambios: { entrada: modulo(["abrir", "cookies"]) },
    foto: async (rotulo) => {
      if (rotulo === "01-entrada-abrir") throw new Error("no se pudo ocultar");
      return Buffer.from("png-68");
    },
  });
  const r = await correr(m.opciones);
  assert.equal(r.resultado, "ETAPA LISTA");
  assert.equal(m.red.pedidos.length, 1);
  assert.equal(m.red.pedidos[0].metodo, "POST");
  assert.ok(m.red.pedidos[0].url.endsWith(`/${CORRIDA}/02-entrada-cookies.png`), m.red.pedidos[0].url);
  assert.deepEqual(r.fotos, ["02-entrada-cookies"]);
  assert.ok(lineaCon(r.notas, "01-entrada-abrir", "no se pudo ocultar"), JSON.stringify(r.notas));
});

test("C17 · sin configuración completa no sube nada ni usa el fetch global", async () => {
  const original = globalThis.fetch;
  let globales = 0;
  globalThis.fetch = async () => {
    globales++;
    throw new Error("la prueba no tiene red");
  };
  try {
    const variantes = [
      ["a", { fetchImpl: undefined }],
      ["b", { supabase: { url: SUPABASE.url, clave: "" } }],
      ["c", { corrida: "../otra" }],
    ];
    for (const [letra, cambio] of variantes) {
      const m = montar({ etapa: "entrada", cambios: { entrada: modulo(["abrir"]) }, ...cambio });
      const r = await correr(m.opciones);
      assert.equal(r.resultado, "ETAPA LISTA", letra);
      assert.deepEqual(r.fotos, [], letra);
      assert.ok(lineaCon(r.notas, "no se pudo guardar la imagen 01-entrada-abrir"), `${letra} ${r.notas}`);
      assert.equal(m.red.pedidos.length, 0, letra);
    }
    assert.equal(globales, 0);
  } finally {
    globalThis.fetch = original;
  }
});

test("C18 · el cargador por omisión da null si el módulo no existe", async () => {
  const { cargarEtapa } = await etapasMod();
  assert.equal(await cargarEtapa("sin-modulo-68"), null);
  assert.equal(await cargarEtapa("../runner"), null);
});
