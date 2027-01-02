// Tarea 162 · bloque 2 · RF-74 (Spec §7.2, RN-28, RN-30): las diez barreras antes de cada escritura.
// Datos inventados y fetch simulado: nunca usa la red. Se corre con: node --test replica/barreras.test.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

// Import dinámico: cada caso falla por su cuenta mientras el módulo no existe.
const mod = () => import("./barreras.mjs");

const APP = "https://app-dev.ejemplo.test";
const APP_PRD = "https://app.ejemplo.test";
const BASE = "https://pruebas.ejemplo.test";
const OTRO = "https://otro.ejemplo.test";

const IDS = ["B-01", "B-02", "B-03", "B-04", "B-05", "B-06", "B-07", "B-08", "B-09", "B-10"];
const NOMBRES = [
  "ambiente",
  "origen efectivo",
  "base correcta",
  "perfil del ambiente",
  "marca del lead",
  "red fuera del ambiente",
  "sin correos",
  "estado del lead",
  "secretos del ambiente",
  "nada se borra",
];

// Cada llamada entrega una copia nueva: ningún caso ensucia a otro.
const entrada = (nombre, direccion, perfil) => ({
  nombre,
  direccion,
  perfil,
  marca: "replica.ejemplo.test",
  centinela: { email: "centinela@replica.ejemplo.test" },
});
const DEV = (cambios = {}) => ({ ...entrada("dev", APP, "escribe"), ...cambios });
const PRD = (cambios = {}) => ({ ...entrada("production", APP_PRD, "solo_lectura"), ...cambios });
const PERFILES = () => [DEV(), PRD()];
const ENV_DEV = (cambios = {}) => ({
  SUPABASE_URL: BASE,
  SUPABASE_SECRET_KEY: "valor-ficticio-supabase",
  N8N_HMAC_SECRET: "valor-ficticio-hmac",
  CALENDLY_WEBHOOK_SECRET: "valor-ficticio-calendly",
  ...cambios,
});
const LEAD = () => ({ email: "replica-001@replica.ejemplo.test", nombre: "Réplica Prueba" });

const ETAPA_CONTACTO = () => ({ nombre: "contacto", primera: true, acepta: [null] });
const ETAPA_CITA = (cambios = {}) => ({
  nombre: "cita",
  primera: true,
  acepta: [{ paso_embudo: "agenda", calificacion: "califica" }],
  ...cambios,
});

const ESCRIBE_LEAD = (cambios = {}) => ({
  metodo: "POST",
  url: `${APP}/api/lead`,
  desde: "pantalla",
  urlPagina: `${APP}/empezar`,
  etapa: ETAPA_CONTACTO(),
  estadoLead: null,
  ...cambios,
});
const ESCRIBE_CORRIDA = (cambios = {}) => ({
  metodo: "POST",
  url: `${BASE}/rest/v1/replica_corridas`,
  desde: "supabase",
  ...cambios,
});
const BORRA_CORRIDA = (cambios = {}) => ({
  metodo: "DELETE",
  url: `${BASE}/rest/v1/replica_corridas?id=eq.1`,
  desde: "supabase",
  ...cambios,
});
const FUERA = (ruta, cambios = {}) => ({
  metodo: "POST",
  url: `${APP}${ruta}`,
  desde: "fuera_de_pantalla",
  urlPagina: `${APP}/empezar`,
  etapa: ETAPA_CITA(),
  estadoLead: { paso_embudo: "agenda", calificacion: "califica" },
  ...cambios,
});
const SIN_DESDE = () => {
  const escritura = ESCRIBE_LEAD();
  delete escritura.desde;
  return escritura;
};

const json = (cuerpo, status = 200) => new Response(JSON.stringify(cuerpo), { status });
const SALUD_OK = () => json({ ok: true, supabase: "ok", commit: "0b078a2" });
const LEADS_OK = () => json([{ id: "00000000-0000-0000-0000-000000000001" }]);

/** fetchImpl simulado (`fetchOk` sin argumentos). Anota cada pedido. */
function fetchEspia({ salud = SALUD_OK, leads = LEADS_OK } = {}) {
  const pedidos = [];
  let saludes = 0;
  const fetchImpl = async (url, init = {}) => {
    const pedido = {
      url: String(url),
      metodo: init.method ?? "GET",
      encabezados: new Headers(init.headers),
      cuerpo: init.body,
    };
    pedidos.push(pedido);
    if (pedido.url.endsWith("/api/salud")) return salud(++saludes);
    if (pedido.url.includes("/rest/v1/leads?")) return leads();
    return json({ error: "ruta no prevista" }, 404);
  };
  return { pedidos, fetchImpl };
}

const contexto = (cambios = {}) => ({
  ambiente: "dev",
  perfiles: PERFILES(),
  env: ENV_DEV(),
  lead: LEAD(),
  fetchImpl: fetchEspia().fetchImpl,
  ...cambios,
});

function pasa(resultado, caso) {
  assert.deepEqual(resultado, { ok: true }, caso);
}

function falla(resultado, id, caso) {
  assert.equal(resultado?.ok, false, caso);
  assert.equal(resultado.barrera, id, caso);
  assert.equal(resultado.nombre, NOMBRES[IDS.indexOf(id)], caso);
  assert.equal(typeof resultado.causa, "string", caso);
  assert.notEqual(resultado.causa.trim(), "", caso);
}

function noCorrio(resultado, id, caso) {
  falla(resultado, id, caso);
  assert.equal(resultado.resultado, "NO CORRIÓ", caso);
  assert.equal(resultado.codigo, 1, caso);
}

function detenido(resultado, id, caso) {
  falla(resultado, id, caso);
  assert.equal(resultado.resultado, "DETENIDO", caso);
  assert.equal(resultado.codigo, 3, caso);
}

/** Guardia de dev que ya arrancó bien. */
async function guardiaDev(cambios = {}) {
  const { crearGuardia } = await mod();
  const red = fetchEspia();
  const opciones = { ambiente: "dev", perfiles: PERFILES(), env: ENV_DEV(), fetchImpl: red.fetchImpl, ...cambios };
  const guardia = crearGuardia(opciones);
  pasa(await guardia.arrancar(LEAD()), "arrancar");
  return { guardia, red, opciones };
}

test("C1 · las diez barreras con su nombre", async () => {
  const { BARRERAS, PERFIL_PRODUCTION } = await mod();
  assert.deepEqual(
    BARRERAS.map((b) => b.id),
    IDS,
  );
  assert.deepEqual(
    BARRERAS.map((b) => b.nombre),
    NOMBRES,
  );
  assert.equal(Object.isFrozen(BARRERAS), true);
  assert.equal(PERFIL_PRODUCTION, "solo_lectura");
});

test("C2 · ambiente válido e inválido", async () => {
  const { barreraAmbiente } = await mod();
  for (const ambiente of ["dev", "production"]) pasa(await barreraAmbiente(contexto({ ambiente })), ambiente);

  const malos = {
    staging: { ambiente: "staging" },
    vacio: { ambiente: "" },
    mayuscula: { ambiente: "Dev" },
    "sin entrada de dev": { perfiles: [PRD()] },
    "dos entradas de dev": { perfiles: [DEV(), DEV(), PRD()] },
    http: { perfiles: [DEV({ direccion: "http://app-dev.ejemplo.test" }), PRD()] },
    "barra final": { perfiles: [DEV({ direccion: `${APP}/` }), PRD()] },
    "con ruta": { perfiles: [DEV({ direccion: `${APP}/empezar` }), PRD()] },
  };
  for (const [caso, cambios] of Object.entries(malos)) {
    falla(await barreraAmbiente(contexto(cambios)), "B-01", caso);
  }
});

test("C3 · la dirección no cambia en tiempo de ejecución", async () => {
  const perfiles = PERFILES();
  const env = ENV_DEV();
  const { guardia, red } = await guardiaDev({ perfiles, env });

  perfiles[0].direccion = OTRO;
  env.REPLICA_DIRECCION = OTRO;

  pasa(await guardia.antesDeEscribir(ESCRIBE_LEAD()), "dirección original");
  detenido(
    await guardia.antesDeEscribir(ESCRIBE_LEAD({ url: `${OTRO}/api/lead`, urlPagina: `${OTRO}/empezar` })),
    "B-02",
    "dirección nueva",
  );
  const saludes = red.pedidos.filter((p) => p.url.endsWith("/api/salud"));
  assert.equal(saludes.length, 2);
  for (const pedido of saludes) assert.equal(pedido.url, `${APP}/api/salud`);
});

test("C4 · origen efectivo válido e inválido", async () => {
  const { barreraOrigen } = await mod();
  const juzgar = (escritura) => barreraOrigen(contexto({ escritura }));

  pasa(await juzgar(ESCRIBE_LEAD({ urlPagina: `${APP}/empezar?utm_source=instagram` })), "pantalla con UTM");
  pasa(await juzgar(FUERA("/api/calendly")), "fuera de pantalla");
  pasa(await juzgar(ESCRIBE_CORRIDA()), "supabase");

  for (const urlPagina of [
    "http://app-dev.ejemplo.test/empezar",
    "https://app-dev.ejemplo.test.otro.test/empezar",
    "https://app-dev.ejemplo.test:8443/empezar",
    "about:blank",
    undefined,
  ]) {
    falla(await juzgar(ESCRIBE_LEAD({ urlPagina })), "B-02", `urlPagina ${urlPagina}`);
  }
  falla(await juzgar(FUERA("/api/calendly", { url: `${OTRO}/api/calendly` })), "B-02", "fuera, otro origen");
  falla(await juzgar(SIN_DESDE()), "B-02", "sin desde");
  falla(await juzgar(ESCRIBE_LEAD({ desde: "consola" })), "B-02", "desde desconocido");
  falla(await barreraOrigen(contexto()), "B-02", "sin escritura");
});

test("C5 · base correcta con salud ok y centinela", async () => {
  const { barreraBase } = await mod();
  const red = fetchEspia();
  pasa(await barreraBase(contexto({ fetchImpl: red.fetchImpl })));

  assert.equal(red.pedidos.length, 2);
  for (const pedido of red.pedidos) {
    assert.equal(pedido.metodo, "GET", pedido.url);
    assert.equal(pedido.cuerpo ?? null, null, pedido.url);
  }
  const [salud, leads] = red.pedidos;
  assert.equal(salud.url, `${APP}/api/salud`);
  assert.ok(leads.url.startsWith(`${BASE}/rest/v1/leads?`), leads.url);
  assert.ok(leads.url.includes("email=eq.centinela%40replica.ejemplo.test"), leads.url);
  assert.equal(leads.encabezados.get("apikey"), "valor-ficticio-supabase");
});

test("C6 · base dudosa falla cerrada", async () => {
  const { barreraBase } = await mod();
  const rechaza = () => {
    throw new Error("connect ECONNREFUSED valor-ficticio-supabase");
  };
  const sinUrl = ENV_DEV();
  delete sinUrl.SUPABASE_URL;

  const casos = [
    { caso: "a", red: { salud: () => json({ ok: false, supabase: "error" }, 503) }, llamadas: 1 },
    { caso: "b", red: { salud: () => json({ ok: true, supabase: "sin_configurar" }) }, llamadas: 1 },
    { caso: "c", red: { salud: () => new Response("<html>no es JSON</html>", { status: 200 }) }, llamadas: 1 },
    { caso: "d", red: { leads: () => json([]) } },
    { caso: "e", red: { leads: () => json({ message: "sin permiso" }, 401) } },
    { caso: "f", red: { salud: rechaza, leads: rechaza } },
    { caso: "g", red: {}, env: sinUrl, llamadas: 0 },
  ];
  for (const { caso, red, env = ENV_DEV(), llamadas } of casos) {
    const espia = fetchEspia(red);
    const resultado = await barreraBase(contexto({ env, fetchImpl: espia.fetchImpl }));
    falla(resultado, "B-03", caso);
    if (llamadas !== undefined) assert.equal(espia.pedidos.length, llamadas, caso);
    if (llamadas === 1) assert.equal(espia.pedidos[0].url, `${APP}/api/salud`, caso);
    const texto = JSON.stringify(resultado);
    assert.ok(!texto.includes("ECONNREFUSED"), caso);
    assert.ok(!texto.includes("valor-ficticio-supabase"), caso);
  }
});

test("C7 · perfil del ambiente", async () => {
  const { barreraPerfil } = await mod();
  const lectura = (perfil) => [DEV({ perfil }), PRD()];
  const enPrd = { ambiente: "production", env: {} };

  pasa(await barreraPerfil(contexto({ escritura: ESCRIBE_LEAD() })), "dev escribe");
  pasa(await barreraPerfil(contexto({ perfiles: lectura("solo_lectura") })), "dev solo_lectura sin escritura");
  pasa(await barreraPerfil(contexto(enPrd)), "production sin escritura");

  falla(
    await barreraPerfil(contexto({ perfiles: lectura("solo_lectura"), escritura: ESCRIBE_LEAD() })),
    "B-04",
    "dev solo_lectura con escritura",
  );
  falla(await barreraPerfil(contexto({ perfiles: lectura("lectura") })), "B-04", "perfil desconocido");
  falla(
    await barreraPerfil(contexto({ perfiles: lectura("lectura"), escritura: ESCRIBE_LEAD() })),
    "B-04",
    "perfil desconocido con escritura",
  );
  falla(
    await barreraPerfil(
      contexto({ ...enPrd, escritura: ESCRIBE_LEAD({ url: `${APP_PRD}/api/lead`, urlPagina: `${APP_PRD}/empezar` }) }),
    ),
    "B-04",
    "production con POST",
  );
});

test("C8 · production solo admite el perfil solo_lectura", async () => {
  const { crearGuardia } = await mod();

  const red = fetchEspia();
  const conEscribe = crearGuardia({
    ambiente: "production",
    perfiles: [DEV(), PRD({ perfil: "escribe" })],
    env: { REPLICA_PERFIL: "escribe" },
    fetchImpl: red.fetchImpl,
  });
  noCorrio(await conEscribe.arrancar(), "B-04", "perfil escribe en production");
  assert.equal(red.pedidos.length, 0);

  const soloLectura = crearGuardia({ ambiente: "production", perfiles: PERFILES(), env: {}, fetchImpl: red.fetchImpl });
  pasa(await soloLectura.arrancar(), "solo_lectura arranca");
  assert.equal(red.pedidos.length, 0);
});

test("C8 · con el ambiente production, cualquier POST termina en NO CORRIÓ", async () => {
  const { crearGuardia } = await mod();
  const enPrd = (ruta, cambios = {}) => ({
    metodo: "POST",
    url: `${APP_PRD}${ruta}`,
    desde: "fuera_de_pantalla",
    urlPagina: `${APP_PRD}/empezar`,
    ...cambios,
  });
  const escrituras = [
    enPrd("/api/lead", { desde: "pantalla", etapa: ETAPA_CONTACTO(), estadoLead: null }),
    enPrd("/api/calendly"),
    enPrd("/api/salidas/hecha"),
    enPrd("/api/lead", { metodo: "PATCH", desde: "pantalla" }),
  ];
  for (const escritura of escrituras) {
    const caso = `${escritura.metodo} ${escritura.url}`;
    const red = fetchEspia();
    const guardia = crearGuardia({ ambiente: "production", perfiles: PERFILES(), env: {}, fetchImpl: red.fetchImpl });
    pasa(await guardia.arrancar(), caso);
    noCorrio(await guardia.antesDeEscribir(escritura), "B-04", caso);
    assert.equal(red.pedidos.length, 0, caso);
  }
});

test("C9 · un email de otro dominio termina en NO CORRIÓ antes de abrir el navegador", async () => {
  const { barreraMarca, crearGuardia } = await mod();
  const juzgar = (cambios) => barreraMarca(contexto({ lead: { ...LEAD(), ...cambios } }));

  pasa(await juzgar({}), "LEAD");
  pasa(await juzgar({ email: "Replica-001@REPLICA.EJEMPLO.TEST" }), "dominio en mayúsculas");

  for (const email of [
    "persona@otro.ejemplo.test",
    "x@sub.replica.ejemplo.test",
    "x@replica.ejemplo.test.otro.test",
    "@replica.ejemplo.test",
  ]) {
    falla(await juzgar({ email }), "B-05", email);
  }
  for (const nombre of ["Replica Prueba", "réplica prueba", "Prueba Réplica", undefined]) {
    falla(await juzgar({ nombre }), "B-05", `nombre ${nombre}`);
  }
  falla(await barreraMarca(contexto({ lead: undefined })), "B-05", "sin lead");

  const red = fetchEspia();
  const guardia = crearGuardia({ ambiente: "dev", perfiles: PERFILES(), env: ENV_DEV(), fetchImpl: red.fetchImpl });
  noCorrio(
    await guardia.arrancar({ email: "persona@otro.ejemplo.test", nombre: "Réplica Prueba" }),
    "B-05",
    "arrancar",
  );
  assert.equal(red.pedidos.length, 0);
});

test("C10 · red fuera del ambiente", async () => {
  const { barreraRed } = await mod();
  const juzgar = (escritura) => barreraRed(contexto({ escritura }));
  const enSupabase = (ruta, metodo = "POST") => ESCRIBE_CORRIDA({ metodo, url: `${BASE}${ruta}` });

  const buenas = [
    ESCRIBE_LEAD(),
    ESCRIBE_LEAD({ metodo: "GET", url: "https://calendly.com/iapro/diagnostico" }),
    ESCRIBE_CORRIDA(),
    enSupabase("/storage/v1/object/replica/corrida-1/01-entrada.png"),
  ];
  for (const escritura of buenas) pasa(await juzgar(escritura), `${escritura.metodo} ${escritura.url}`);

  const malas = [
    ESCRIBE_LEAD({ url: `${OTRO}/x` }),
    ESCRIBE_LEAD({ metodo: "GET", url: "https://connect.facebook.net/es_LA/fbevents.js" }),
    ESCRIBE_LEAD({ url: "https://www.facebook.com/tr" }),
    ESCRIBE_LEAD({ url: "https://calendly.com/api/booking" }),
    ESCRIBE_LEAD({ url: "https://api.calendly.com/scheduled_events" }),
    enSupabase("/rest/v1/leads"),
    enSupabase("/rest/v1/salidas?id=eq.1", "PATCH"),
  ];
  for (const escritura of malas) falla(await juzgar(escritura), "B-06", `${escritura.metodo} ${escritura.url}`);
});

test("C11 · sin correos ni rutas no declaradas", async () => {
  const { barreraSinCorreos } = await mod();
  const juzgar = (escritura) => barreraSinCorreos(contexto({ escritura }));

  pasa(await juzgar(ESCRIBE_LEAD()), "POST /api/lead desde la pantalla");
  for (const ruta of [
    "/api/calendly",
    "/api/recordatorios/enviado",
    "/api/salidas/pendientes",
    "/api/salidas/hecha",
  ]) {
    pasa(await juzgar(FUERA(ruta)), ruta);
  }

  for (const ruta of ["/api/lead", "/api/email/baja", "/api/cita/asistencia", "/api/conversion"]) {
    falla(await juzgar(FUERA(ruta)), "B-07", `fuera de pantalla ${ruta}`);
  }
  falla(await juzgar(ESCRIBE_LEAD({ url: `${APP}/api/calendly` })), "B-07", "pantalla /api/calendly");
  falla(await juzgar(FUERA("", { url: "https://api.brevo.com/v3/smtp/email" })), "B-07", "brevo");
});

test("C12 · estado del lead que la etapa acepta", async () => {
  const { barreraEstadoLead } = await mod();
  const juzgar = (escritura) => barreraEstadoLead(contexto({ escritura }));
  const cita = (estadoLead, etapa = ETAPA_CITA()) => FUERA("/api/calendly", { etapa, estadoLead });

  pasa(await juzgar(ESCRIBE_LEAD()), "contacto sin lead");
  pasa(await juzgar(cita({ paso_embudo: "agenda", calificacion: "califica" })), "cita desde agenda");
  pasa(
    await juzgar(cita({ paso_embudo: "agendado", calificacion: "califica" }, ETAPA_CITA({ primera: false }))),
    "cita, no es el primer paso",
  );
  pasa(await juzgar(ESCRIBE_CORRIDA()), "supabase sin etapa");

  falla(
    await juzgar(ESCRIBE_LEAD({ estadoLead: { paso_embudo: "contacto", calificacion: "pendiente" } })),
    "B-08",
    "contacto con lead ya creado",
  );
  for (const estadoLead of [
    { paso_embudo: "preguntas", calificacion: "no_es_para_ti" },
    { paso_embudo: "agenda", calificacion: "pendiente" },
  ]) {
    const resultado = await juzgar(cita(estadoLead));
    falla(resultado, "B-08", JSON.stringify(estadoLead));
    assert.ok(resultado.causa.includes("cita"), resultado.causa);
  }
  falla(await juzgar(ESCRIBE_LEAD({ etapa: undefined })), "B-08", "pantalla sin etapa");
  falla(await juzgar(ESCRIBE_LEAD({ etapa: { ...ETAPA_CONTACTO(), acepta: [] } })), "B-08", "acepta vacío");
});

test("C13 · secretos del ambiente, incluido uno que aparece después del arranque", async () => {
  const { barreraSecretos } = await mod();
  const juzgar = (env, ambiente = "dev") => barreraSecretos(contexto({ env, ambiente }));

  pasa(await juzgar(ENV_DEV()), "dev completo");
  pasa(await juzgar({}, "production"), "production sin secretos");

  const sinHmac = ENV_DEV();
  delete sinHmac.N8N_HMAC_SECRET;
  const resultado = await juzgar(sinHmac);
  falla(resultado, "B-09", "sin N8N_HMAC_SECRET");
  assert.ok(resultado.causa.includes("N8N_HMAC_SECRET"), resultado.causa);

  falla(await juzgar(ENV_DEV({ CALENDLY_WEBHOOK_SECRET: "   " })), "B-09", "secreto en blanco");
  for (const extra of [
    { HUBSPOT_TOKEN: "valor-ficticio-hubspot" },
    { HUBSPOT_TOKEN: "" },
    { BREVO_API_KEY: "valor-ficticio-brevo" },
    { CONVERSION_HMAC_SECRET: "valor-ficticio-conversion" },
    { META_PAGE_TOKEN: "valor-ficticio-meta" },
  ]) {
    falla(await juzgar(ENV_DEV(extra)), "B-09", Object.keys(extra)[0]);
  }
  falla(await juzgar({ HUBSPOT_TOKEN: "valor-ficticio-hubspot" }, "production"), "B-09", "production");

  const env = ENV_DEV();
  const { guardia } = await guardiaDev({ env });
  env.HUBSPOT_TOKEN = "valor-ficticio-hubspot";
  noCorrio(await guardia.antesDeEscribir(ESCRIBE_LEAD()), "B-09", "aparece después del arranque");
});

test("C14 · nada se borra", async () => {
  const { barreraNadaSeBorra } = await mod();
  const juzgar = (escritura) => barreraNadaSeBorra(contexto({ escritura }));

  pasa(await juzgar(ESCRIBE_LEAD()), "POST");
  const malas = [
    ESCRIBE_LEAD({ metodo: "DELETE" }),
    BORRA_CORRIDA({ metodo: "delete" }),
    BORRA_CORRIDA({ url: `${BASE}/storage/v1/object/replica/corrida-1/01-entrada.png` }),
  ];
  for (const escritura of malas) falla(await juzgar(escritura), "B-10", `${escritura.metodo} ${escritura.url}`);
});

test("C15 · una barrera que falla antes del primer POST deja NO CORRIÓ", async () => {
  for (const primera of [ESCRIBE_LEAD({ urlPagina: `${OTRO}/empezar` }), undefined]) {
    const caso = primera ? "otro origen" : "sin argumento";
    const { guardia, red } = await guardiaDev();
    const una = primera ? await guardia.antesDeEscribir(primera) : await guardia.antesDeEscribir();
    noCorrio(una, "B-02", caso);
    const dos = await guardia.antesDeEscribir(ESCRIBE_LEAD());
    noCorrio(dos, "B-02", caso);
    assert.deepEqual(dos, una, caso);
    assert.ok(red.pedidos.length > 0, caso);
    for (const pedido of red.pedidos) assert.equal(pedido.metodo, "GET", `${caso}: ${pedido.url}`);
  }
});

test("C16 · después de escribir el lead, DETENIDO y ninguna escritura más", async () => {
  const uno = await guardiaDev();
  pasa(await uno.guardia.antesDeEscribir(ESCRIBE_LEAD()), "escribe el lead");
  detenido(await uno.guardia.antesDeEscribir(BORRA_CORRIDA()), "B-10", "borrado");
  const pedidosAlFallar = uno.red.pedidos.length;
  detenido(await uno.guardia.antesDeEscribir(FUERA("/api/calendly")), "B-10", "escritura válida posterior");
  assert.equal(uno.red.pedidos.length, pedidosAlFallar, "la falla fija no vuelve a evaluar");

  const dos = await guardiaDev();
  pasa(await dos.guardia.antesDeEscribir(ESCRIBE_CORRIDA()), "solo la memoria");
  noCorrio(await dos.guardia.antesDeEscribir(BORRA_CORRIDA()), "B-10", "la memoria no cuenta");

  const tres = await guardiaDev();
  pasa(await tres.guardia.antesDeEscribir(FUERA("/api/calendly")), "escritura fuera de pantalla");
  detenido(await tres.guardia.antesDeEscribir(BORRA_CORRIDA()), "B-10", "fuera de pantalla cuenta");
});

test("C17 · la base se comprueba antes de cada escritura", async () => {
  const red = fetchEspia({
    salud: (n) => (n === 3 ? json({ ok: false, supabase: "error" }, 503) : SALUD_OK()),
  });
  const { guardia } = await guardiaDev({ fetchImpl: red.fetchImpl });
  pasa(await guardia.antesDeEscribir(ESCRIBE_LEAD()), "primera escritura");
  detenido(await guardia.antesDeEscribir(ESCRIBE_LEAD()), "B-03", "segunda escritura");
  assert.equal(red.pedidos.length, 5);
});

test("C18 · las causas no traen secretos", async () => {
  const m = await mod();
  const rechaza = () => {
    throw new Error("connect ECONNREFUSED valor-ficticio-supabase");
  };
  const casos = [
    ["B-01", m.barreraAmbiente, { ambiente: "staging" }],
    ["B-02", m.barreraOrigen, { escritura: SIN_DESDE() }],
    ["B-03", m.barreraBase, { fetchImpl: fetchEspia({ salud: rechaza, leads: rechaza }).fetchImpl }],
    ["B-04", m.barreraPerfil, { perfiles: [DEV({ perfil: "solo_lectura" }), PRD()], escritura: ESCRIBE_LEAD() }],
    ["B-05", m.barreraMarca, { lead: { email: "persona@otro.ejemplo.test", nombre: "Réplica Prueba" } }],
    ["B-06", m.barreraRed, { escritura: ESCRIBE_LEAD({ url: `${OTRO}/x` }) }],
    ["B-07", m.barreraSinCorreos, { escritura: FUERA("/api/conversion") }],
    ["B-08", m.barreraEstadoLead, { escritura: ESCRIBE_LEAD({ etapa: undefined }) }],
    ["B-09", m.barreraSecretos, { env: ENV_DEV({ HUBSPOT_TOKEN: "valor-ficticio-hubspot" }) }],
    ["B-10", m.barreraNadaSeBorra, { escritura: BORRA_CORRIDA() }],
  ];
  for (const [id, barrera, cambios] of casos) {
    const resultado = await barrera(contexto(cambios));
    falla(resultado, id, id);
    assert.equal(resultado.nombre, m.BARRERAS.find((b) => b.id === id).nombre, id);
    const texto = JSON.stringify(resultado);
    for (const secreto of ["supabase", "hmac", "calendly", "hubspot"]) {
      assert.ok(!texto.includes(`valor-ficticio-${secreto}`), `${id}: ${secreto}`);
    }
    for (const rastro of ["Error", "undefined", "[object", "    at "]) {
      assert.ok(!resultado.causa.includes(rastro), `${id}: la causa trae «${rastro}»`);
    }
  }
});

test("C19 · barreras.mjs solo usa módulos de Node", () => {
  const especificadores = (texto) =>
    [...texto.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*|\brequire\s*\(\s*)["'`]([^"'`]+)["'`]/g)].map((c) => c[1]);
  // El extractor ve las tres formas.
  assert.deepEqual(especificadores('import a from "node:fs";\nimport "../src/x";\nrequire("@/y");'), [
    "node:fs",
    "../src/x",
    "@/y",
  ]);

  const fuente = readFileSync(new URL("./barreras.mjs", import.meta.url), "utf8");
  for (const ruta of especificadores(fuente)) {
    assert.ok(ruta.startsWith("node:"), ruta);
    assert.ok(!ruta.includes("src/") && !ruta.includes("@/"), ruta);
  }
});

test("C20 · qué cuenta como escritura del lead", async () => {
  const { esEscrituraDelLead } = await mod();
  const cuentan = [
    ESCRIBE_LEAD(),
    { metodo: "POST", url: `${APP}/api/calendly`, desde: "fuera_de_pantalla" },
    SIN_DESDE(),
    ESCRIBE_LEAD({ desde: "consola" }),
    {},
    undefined,
  ];
  for (const escritura of cuentan) assert.equal(esEscrituraDelLead(escritura), true, JSON.stringify(escritura));

  const noCuentan = [
    ESCRIBE_CORRIDA(),
    BORRA_CORRIDA(),
    ESCRIBE_CORRIDA({ url: `${BASE}/storage/v1/object/replica/corrida-1/01-entrada.png` }),
  ];
  for (const escritura of noCuentan) assert.equal(esEscrituraDelLead(escritura), false, escritura.url);
});
