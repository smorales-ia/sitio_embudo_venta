// Tarea 162 · bloque 5 · RF-82 (Spec §7.4): kit del caso, caso vigente y perfiles de ambiente.
// Sin red; los kits de prueba viven en carpetas temporales. Se corre con: node --test replica/kit.test.mjs
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const CARPETA = dirname(fileURLToPath(import.meta.url));
const RAIZ = resolve(CARPETA, "..");
const CASOS = join(CARPETA, "casos");
const PRIMERO = "diagnostico-califica-agenda";

// Import dinámico: cada caso falla por su cuenta mientras el módulo no existe.
const lector = () => import("./kit.mjs");
const runner = () => import("./runner.mjs");

async function raizTemporal(t) {
  const raiz = await mkdtemp(join(tmpdir(), "replica-kit-"));
  t.after(() => rm(raiz, { recursive: true, force: true }));
  return raiz;
}

/** Copia byte a byte el primer kit bajo otro nombre de caso. */
async function copiarKit(raiz, nombre) {
  const destino = join(raiz, nombre, "kit");
  await cp(join(CASOS, PRIMERO, "kit"), destino, { recursive: true });
  return destino;
}

async function cambiarJson(ruta, cambiar) {
  const datos = JSON.parse(await readFile(ruta, "utf8"));
  cambiar(datos);
  await writeFile(ruta, JSON.stringify(datos, null, 2));
}

const texto = (entrada) => (typeof entrada === "string" ? entrada : JSON.stringify(entrada));

/** Falló y una misma entrada de `faltantes` trae todos los trozos. */
function falta(salida, trozos, donde) {
  assert.equal(salida.ok, false, donde);
  assert.ok(Array.isArray(salida.faltantes) && salida.faltantes.length > 0, `${donde}: sin faltantes`);
  assert.ok(
    salida.faltantes.some((e) => trozos.every((trozo) => texto(e).includes(trozo))),
    `${donde}: ninguna entrada trae ${trozos.join(" + ")} en ${JSON.stringify(salida.faltantes)}`,
  );
}

/** El kit recién copiado se acepta (gemelo de presencia de cada mutación). */
async function copiaSana(cargarKit, raiz, nombre) {
  const carpeta = await copiarKit(raiz, nombre);
  const salida = await cargarKit(nombre, { raiz });
  assert.equal(salida.ok, true, JSON.stringify(salida.faltantes));
  return carpeta;
}

async function primerKit() {
  const { cargarKit } = await lector();
  const salida = await cargarKit(PRIMERO);
  assert.equal(salida.ok, true, JSON.stringify(salida.faltantes));
  return salida.kit;
}

test("C1 · el primer kit se carga completo", async () => {
  const { cargarKit } = await lector();
  const salida = await cargarKit(PRIMERO);
  assert.equal(salida.ok, true, JSON.stringify(salida.faltantes));
  assert.equal((salida.faltantes ?? []).length, 0);
  assert.deepStrictEqual(salida.kit.recorrido, {
    oferta: "diagnostico",
    contacto: {
      nombre: "Réplica califica-agenda",
      empresa: "Réplica SpA",
      celular: "+56900000000",
      consentimientoMarketing: false,
    },
    utm: { source: "ig_bio", medium: "social" },
    cookies: "aceptar",
    respuestas: { rol: "dueno", tamano: "11-50", proceso: "documentos", plazo: "este_mes" },
    cita: { inicio_en_horas: 48, reservada_hace_horas: 0, cancelar: false },
    recordatorios: [{ inicio_en_horas: 23, reservada_hace_horas: 4 }, { inicio_en_minutos: 30 }],
    bot: false,
  });
  assert.match(salida.kit.recorrido.contacto.celular, /^\+\d{8,15}$/);
  assert.ok(salida.kit.ficha && typeof salida.kit.ficha === "object");
  assert.equal(typeof salida.kit.readme, "string");
});

test("C2 · sin ficha nombra el archivo", async (t) => {
  const { cargarKit } = await lector();
  const raiz = await raizTemporal(t);
  const carpeta = await copiaSana(cargarKit, raiz, "caso-sin-ficha");
  await rm(join(carpeta, "ficha.json"));

  const salida = await cargarKit("caso-sin-ficha", { raiz });
  falta(salida, ["caso-sin-ficha/kit/ficha.json"], "sin ficha");
  for (const entrada of salida.faltantes) {
    assert.doesNotMatch(texto(entrada), /recorrido\.json|README\.md/);
  }
});

test("C3 · sin ficha termina en NO CORRIÓ nombrando el archivo", async () => {
  const { correr } = await runner();
  const intentar = async (caso) => {
    let abiertas = 0;
    let pedidos = 0;
    const salida = await correr({
      argv: ["--caso", caso, "--etapa", "todo", "--ambiente", "dev"],
      abrirNavegador: async () => {
        abiertas++;
        return Object.freeze({ foto: async () => Buffer.from("png") });
      },
      fetchImpl: async () => {
        pedidos++;
        throw new Error("la prueba no tiene red");
      },
      cargarEtapa: async () => null,
    });
    return { salida, abiertas, pedidos };
  };

  const sinKit = await intentar("caso-que-no-existe");
  assert.equal(sinKit.salida.resultado, "NO CORRIÓ");
  assert.equal(sinKit.salida.codigo, 1);
  assert.ok(sinKit.salida.resumen.split("\n")[0].startsWith("RESULTADO: NO CORRIÓ"), sinKit.salida.resumen);
  assert.ok(sinKit.salida.resumen.includes("caso-que-no-existe/kit/ficha.json"), sinKit.salida.resumen);
  assert.equal(sinKit.abiertas, 0);
  assert.equal(sinKit.pedidos, 0);

  // Gemelo: con el kit completo el navegador sí se abre.
  assert.equal((await intentar(PRIMERO)).abiertas, 1);
});

test("C4 · sin la decisión de cookies nombra el campo", async (t) => {
  const { cargarKit } = await lector();
  const raiz = await raizTemporal(t);
  const carpeta = await copiaSana(cargarKit, raiz, "caso-recorrido");
  const ruta = join(carpeta, "recorrido.json");
  const original = await readFile(ruta, "utf8");
  const campos = ["oferta", "contacto", "utm", "cookies", "respuestas", "cita", "recordatorios", "bot"];
  const intentos = [
    ...campos.map((campo) => [`sin ${campo}`, campo, (r) => delete r[campo]]),
    ...campos.map((campo) => [`${campo} null`, campo, (r) => (r[campo] = null)]),
    ["cookies tal vez", "cookies", (r) => (r.cookies = "tal vez")],
    ["bot no booleano", "bot", (r) => (r.bot = "no")],
  ];

  for (const [donde, campo, cambiar] of intentos) {
    await writeFile(ruta, original);
    await cambiarJson(ruta, cambiar);
    falta(await cargarKit("caso-recorrido", { raiz }), ["recorrido.json", campo], donde);
  }

  await writeFile(ruta, original);
  await cambiarJson(ruta, (r) => (r.cookies = "rechazar"));
  assert.equal((await cargarKit("caso-recorrido", { raiz })).ok, true, "«rechazar» es válido");
});

test("C5 · una sección de la ficha o del README que falta se nombra", async (t) => {
  const { cargarKit } = await lector();
  const raiz = await raizTemporal(t);
  const carpeta = await copiaSana(cargarKit, raiz, "caso-ficha");
  const ficha = join(carpeta, "ficha.json");
  const readme = join(carpeta, "README.md");
  const fichaOriginal = await readFile(ficha, "utf8");
  const readmeOriginal = await readFile(readme, "utf8");

  const secciones = ["pantallas", "supabase", "hubspot", "pixel", "recordatorios", "correos"];
  const intentos = [
    ...secciones.map((s) => [`sin ${s}`, s, (f) => delete f[s]]),
    ["pantallas vacía", "pantallas", (f) => (f.pantallas = [])],
    ["etapa pago en supabase", "pago", (f) => (f.supabase.pago = {})],
    ["etapa pago en hubspot", "pago", (f) => (f.hubspot.pago = {})],
  ];
  for (const [donde, nombre, cambiar] of intentos) {
    await writeFile(ficha, fichaOriginal);
    await cambiarJson(ficha, cambiar);
    falta(await cargarKit("caso-ficha", { raiz }), ["ficha.json", nombre], donde);
  }
  await writeFile(ficha, fichaOriginal);

  for (const encabezado of ["Diferencias esperadas", "Pistas"]) {
    const sin = readmeOriginal.replace(`## ${encabezado}`, "## Otra cosa");
    assert.notEqual(sin, readmeOriginal, `el README del primer kit trae «## ${encabezado}»`);
    await writeFile(readme, sin);
    falta(await cargarKit("caso-ficha", { raiz }), ["README.md", encabezado], `sin ${encabezado}`);
  }

  await rm(readme);
  falta(await cargarKit("caso-ficha", { raiz }), ["README.md"], "sin README");
});

test("C6 · un texto de la ficha sin su clave de src/content se nombra", async (t) => {
  const { cargarKit } = await lector();
  const raiz = await raizTemporal(t);
  const carpeta = await copiaSana(cargarKit, raiz, "caso-clave");
  const ruta = join(carpeta, "ficha.json");
  const original = await readFile(ruta, "utf8");
  const primera = JSON.parse(original).pantallas[0];
  assert.ok(primera.textos.length >= 2, "la primera pantalla trae al menos dos textos");
  assert.ok(primera.botones.length >= 1, "la primera pantalla trae al menos un botón");

  const intentos = [
    ["sin clave", "pantallas[0].textos[1].clave", (f) => delete f.pantallas[0].textos[1].clave],
    [
      "sin src/content/",
      "pantallas[0].textos[1].clave",
      (f) => (f.pantallas[0].textos[1].clave = "landing.pasoContacto.titulo"),
    ],
    ["botón sin clave", "pantallas[0].botones[0].clave", (f) => delete f.pantallas[0].botones[0].clave],
  ];
  for (const [donde, campo, cambiar] of intentos) {
    await writeFile(ruta, original);
    await cambiarJson(ruta, cambiar);
    falta(await cargarKit("caso-clave", { raiz }), ["ficha.json", campo], donde);
  }
});

test("C7 · null no es lo mismo que vacío", async (t) => {
  const { cargarKit } = await lector();
  const raiz = await raizTemporal(t);
  const carpeta = await copiarKit(raiz, "caso-nulos");
  await cambiarJson(join(carpeta, "ficha.json"), (f) => {
    f.supabase.contacto.telefono = null;
    f.supabase.contacto.utm_campaign = "";
    f.hubspot.contacto.phone = null;
    f.hubspot.contacto.iapro_utm_campaign = "";
  });

  const salida = await cargarKit("caso-nulos", { raiz });
  assert.equal(salida.ok, true, JSON.stringify(salida.faltantes));
  const { ficha } = salida.kit;
  assert.strictEqual(ficha.supabase.contacto.telefono, null);
  assert.strictEqual(ficha.supabase.contacto.utm_campaign, "");
  assert.strictEqual(ficha.hubspot.contacto.phone, null);
  assert.strictEqual(ficha.hubspot.contacto.iapro_utm_campaign, "");
  const serializada = JSON.stringify(ficha);
  assert.ok(serializada.includes('"telefono":null'));
  assert.ok(serializada.includes('"utm_campaign":""'));
});

test("C8 · un kit nuevo completo se carga sin ningún cambio de código", async (t) => {
  const { cargarKit } = await lector();
  const raiz = await raizTemporal(t);
  await copiarKit(raiz, "caso-nuevo-prueba");

  const nuevo = await cargarKit("caso-nuevo-prueba", { raiz });
  assert.equal(nuevo.ok, true, JSON.stringify(nuevo.faltantes));
  assert.deepStrictEqual(nuevo.kit, await primerKit());

  const codigo = readdirSync(CARPETA, { recursive: true })
    .map(String)
    .filter((r) => r.endsWith(".mjs") && !r.endsWith(".test.mjs"));
  assert.ok(codigo.includes("kit.mjs") && codigo.includes("runner.mjs"), "revisa el código de la réplica");
  for (const archivo of codigo) {
    assert.equal(readFileSync(join(CARPETA, archivo), "utf8").includes(PRIMERO), false, `${archivo} nombra el caso`);
  }
});

test("C9 · un nombre de caso inválido no lee ningún archivo", async (t) => {
  const { cargarKit } = await lector();
  for (const [nombre, comoSeNombra] of [
    ["../ambientes", "../ambientes"],
    ["Caso Con Espacios", "Caso Con Espacios"],
    ["", "vacío"],
  ]) {
    const salida = await cargarKit(nombre);
    falta(salida, [comoSeNombra], `nombre ${JSON.stringify(nombre)}`);
    assert.equal(Object.hasOwn(salida, "kit"), false);
  }

  // Un kit completo fuera de la raíz no se alcanza subiendo de carpeta.
  const base = await raizTemporal(t);
  await copiarKit(base, "fuera");
  const raiz = join(base, "casos");
  await mkdir(raiz);
  const salida = await cargarKit("../fuera", { raiz });
  falta(salida, ["../fuera"], "fuera de la raíz");
  assert.equal(Object.hasOwn(salida, "kit"), false);
});

test("C10 · un caso vigente sin kit no lanza la corrida y lo dice en el motivo", async (t) => {
  const { leerVigente } = await lector();
  assert.deepStrictEqual(await leerVigente(), { ok: true, caso: PRIMERO });

  const raiz = await raizTemporal(t);
  await writeFile(join(raiz, "vigente.json"), JSON.stringify({ caso: "caso-sin-kit" }));
  const sinKit = await leerVigente({ raiz });
  assert.equal(sinKit.ok, false);
  assert.match(sinKit.motivo, /caso-sin-kit/);
  assert.match(sinKit.motivo, /ficha\.json/);

  const sinVigente = await leerVigente({ raiz: await raizTemporal(t) });
  assert.equal(sinVigente.ok, false);
  assert.match(sinVigente.motivo, /vigente\.json/);
});

test("C11 · la ficha del primer kit trae los valores que fija la Spec", async () => {
  const { ficha } = await primerKit();
  const { supabase, hubspot, pixel, recordatorios, correos } = ficha;

  assert.strictEqual(supabase.contacto.paso_embudo, "contacto");
  assert.strictEqual(supabase.contacto.calificacion, "pendiente");
  assert.strictEqual(supabase.contacto.consentimiento_marketing, false);
  assert.strictEqual(supabase.preguntas.calificacion, "califica");
  assert.strictEqual(hubspot.contacto.iapro_paso_embudo, "contacto");
  assert.strictEqual(hubspot.contacto.lifecyclestage, "lead");

  for (const evento of ["PageView", "Lead", "Schedule"]) {
    const filas = pixel.filter((p) => p.evento === evento);
    assert.ok(filas.length > 0, `falta el evento ${evento}`);
    assert.ok(filas.every((p) => p.intentado === true), `${evento} se intenta con las cookies aceptadas`);
  }

  for (const [campo, horas, extra, tipo] of [
    ["inicio_en_horas", 23, { reservada_hace_horas: 4 }, "24h"],
    ["inicio_en_minutos", 30, {}, "1h"],
  ]) {
    const fila = recordatorios.find((r) => r[campo] === horas);
    assert.ok(fila, `falta el recordatorio con ${campo} = ${horas}`);
    for (const [clave, valor] of Object.entries({ ...extra, tipo })) assert.strictEqual(fila[clave], valor);
    assert.ok(fila.asunto_clave?.startsWith("src/content/recordatorios.ts#"), fila.asunto_clave);
  }

  assert.deepStrictEqual(correos, { segmento: "ninguna", en_cola: false });
});

/** Todos los valores de `clave` y `asunto_clave`, a cualquier profundidad. */
function clavesDe(nodo, halladas = []) {
  if (nodo === null || typeof nodo !== "object") return halladas;
  for (const [nombre, valor] of Object.entries(nodo)) {
    if (nombre === "clave" || nombre === "asunto_clave") halladas.push(valor);
    else clavesDe(valor, halladas);
  }
  return halladas;
}

/** El cuerpo de una sección `## …` del README. */
function seccion(readme, titulo) {
  const partes = `\n${readme}`.split(/\n## /);
  const parte = partes.find((p) => p.split("\n")[0].trim() === titulo);
  assert.ok(parte, `falta «## ${titulo}»`);
  return parte.slice(parte.indexOf("\n") + 1);
}

const comoPalabra = (palabra) => new RegExp(`(?<![A-Za-z0-9_])${palabra}(?![A-Za-z0-9_])`);

test("C12 · cada dato del primer kit cita su fuente", async () => {
  const { ficha, readme } = await primerKit();

  const claves = clavesDe(ficha);
  assert.ok(claves.length > 0);
  for (const clave of claves) {
    const partes = /^(src\/content\/[a-z0-9-]+\.ts)#([A-Za-z_]\w*)(\.[^#]+)?$/.exec(clave);
    assert.ok(partes, `clave mal formada: ${clave}`);
    const archivo = join(RAIZ, partes[1]);
    assert.ok(existsSync(archivo), `no existe ${partes[1]}`);
    assert.match(readFileSync(archivo, "utf8"), new RegExp(`export (const|function) ${partes[2]}\\b`), clave);
  }

  const migraciones = join(RAIZ, "supabase", "migrations");
  const sql = readdirSync(migraciones)
    .filter((n) => n.endsWith(".sql"))
    .map((n) => readFileSync(join(migraciones, n), "utf8"))
    .join("\n");
  const columnas = Object.values(ficha.supabase).flatMap((fila) => Object.keys(fila));
  assert.ok(columnas.length > 0);
  for (const columna of columnas) assert.match(sql, comoPalabra(columna), `columna sin migración: ${columna}`);

  const docs = join(RAIZ, "docs", "_md");
  const nombreSpec = readdirSync(docs).find((n) => /^Embudo_iapro_Especificacion_v.*\.md$/.test(n));
  const spec = readFileSync(join(docs, nombreSpec), "utf8");
  const propiedades = Object.values(ficha.hubspot).flatMap((fila) => Object.keys(fila));
  assert.ok(propiedades.length > 0);
  for (const p of propiedades) assert.match(spec, comoPalabra(p), `propiedad fuera de la Spec: ${p}`);

  const diferencias = seccion(readme, "Diferencias esperadas");
  for (const trozo of ["guardadoEnHubSpot", "hubspot_intento_en", "Calendly", "intentados", "TBD-08", "D10"]) {
    assert.ok(diferencias.includes(trozo), `diferencias esperadas sin ${trozo}`);
  }
  assert.equal(diferencias.includes("TBD-21"), false, "TBD-21 es de /escritura");
  assert.match(seccion(readme, "Pistas"), /^- \S/m);
});

/** Nombres de todas las claves de un JSON, a cualquier profundidad. */
const nombresDe = (nodo) =>
  nodo === null || typeof nodo !== "object"
    ? []
    : Object.entries(nodo).flatMap(([nombre, valor]) => [nombre, ...nombresDe(valor)]);

test("C13 · ambientes.json trae los dos perfiles y ningún secreto", () => {
  const crudo = readFileSync(join(CARPETA, "ambientes.json"), "utf8");
  const ambientes = JSON.parse(crudo);
  assert.deepStrictEqual(Object.keys(ambientes).sort(), ["dev", "production"]);

  const publico = readFileSync(join(RAIZ, "src", "config", "publico.ts"), "utf8");
  const enlace = (nombre) => new RegExp(`^\\s*${nombre}: "([^"]+)"`, "m").exec(publico)[1];

  const { dev, production } = ambientes;
  assert.strictEqual(dev.nombre, "dev");
  assert.strictEqual(dev.direccion, "https://sitioembudoventa-dev.up.railway.app");
  assert.strictEqual(dev.perfil, "escribe");
  assert.deepStrictEqual(dev.centinela, { email: "centinela@replica.invalid", supabase: "ok" });
  assert.strictEqual(dev.marca, "replica.invalid");
  assert.deepStrictEqual(dev.topes, { corridas_por_dia: 6 });
  assert.strictEqual(dev.freno, "REPLICA_PAUSA");
  assert.deepStrictEqual(dev.calendly_url, {
    diagnostico: enlace("calendlyUrl"),
    escritura: enlace("calendlyUrlEscritura"),
  });
  assert.strictEqual(dev.correos, false);

  assert.strictEqual(production.nombre, "production");
  assert.strictEqual(production.direccion, "https://iapro.cl");
  assert.strictEqual(production.perfil, "solo_lectura");

  for (const prohibido of ["supabase.co", "sb_secret_", "sb_publishable_"]) {
    assert.equal(crudo.includes(prohibido), false, prohibido);
  }
  for (const nombre of nombresDe(ambientes)) assert.doesNotMatch(nombre, /_(TOKEN|SECRET|KEY)$/i);
});
