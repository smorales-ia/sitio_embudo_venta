/**
 * Suscripción del webhook de Calendly al arrancar (Spec RF-95). Todo con `fetch` simulado y valores inventados.
 * El módulo `@/lib/calendly-suscripcion` se importa por ruta en tiempo de ejecución: lo crea la tarea 161.
 */
import { inspect } from "node:util";
import { afterEach, describe, expect, it, vi } from "vitest";

type Entorno = Record<string, string | undefined>;
type Registro = Pick<Console, "log" | "error">;
type Resultado = "ok" | "creado" | "sin_token" | "sin_dominio" | "error";

interface ModuloSuscripcion {
  asegurarSuscripcionCalendly(opciones: {
    env: Entorno;
    fetchImpl: typeof fetch;
    logger: Registro;
  }): Promise<Resultado>;
}

const RUTA_MODULO: string = "@/lib/calendly-suscripcion";

async function asegurar(env: Entorno, fetchImpl: typeof fetch, logger: Registro): Promise<Resultado> {
  const modulo = (await import(/* @vite-ignore */ RUTA_MODULO)) as ModuloSuscripcion;
  return modulo.asegurarSuscripcionCalendly({ env, fetchImpl, logger });
}

const TOKEN = "tok-prueba-calendly";
const SECRETO = "sec-prueba-calendly";
const BASE: Entorno = {
  CALENDLY_TOKEN: TOKEN,
  CALENDLY_WEBHOOK_SECRET: SECRETO,
  SITIO_URL: "https://sitio-prueba.cl",
};
const DESTINO = "https://sitio-prueba.cl/api/calendly";
const USR = "https://api.calendly.com/users/USR1";
const ORG = "https://api.calendly.com/organizations/ORG1";
const WH1 = "https://api.calendly.com/webhook_subscriptions/WH1";
const LISTA = "https://api.calendly.com/webhook_subscriptions";
const EVENTOS = ["invitee.created", "invitee.canceled"];

interface Suscripcion {
  uri: string;
  callback_url: string;
  state: string;
  events: string[];
  scope: string;
}

const suscripcion = (cambios: Partial<Suscripcion> = {}): Suscripcion => ({
  uri: WH1,
  callback_url: DESTINO,
  state: "active",
  events: EVENTOS,
  scope: "user",
  ...cambios,
});

const AJENA = suscripcion({
  uri: "https://api.calendly.com/webhook_subscriptions/WH9",
  callback_url: "https://otro-sitio.cl/api/calendly",
});

interface Pedido {
  url: URL;
  metodo: string;
  autorizacion: string | null;
  cuerpo: unknown;
}

const json = (cuerpo: unknown, status = 200) => new Response(JSON.stringify(cuerpo), { status });

const usuario = () => json({ resource: { uri: USR, current_organization: ORG } });
const listado = (collection: Suscripcion[]) => json({ collection, pagination: { next_page: null } });
const creada = () => json({ resource: { uri: WH1 } }, 201);

/** Calendly simulado: anota cada pedido y responde con lo que diga `responder`. */
function calendly(responder: (pedido: Pedido) => Response) {
  const pedidos: Pedido[] = [];
  const fetchImpl = vi.fn<typeof fetch>(async (entrada, init) => {
    const pedido: Pedido = {
      url: new URL(String(entrada)),
      metodo: (init?.method ?? "GET").toUpperCase(),
      autorizacion: new Headers(init?.headers).get("authorization"),
      cuerpo: typeof init?.body === "string" ? JSON.parse(init.body) : undefined,
    };
    pedidos.push(pedido);
    return responder(pedido);
  });
  return { fetchImpl, pedidos };
}

/** Calendly sin sorpresas: `listar(n)` es el listado de la consulta n (desde 1). */
function calendlyCon(listar: (consulta: number) => Suscripcion[], alCrear: () => Response = creada) {
  let consultas = 0;
  return calendly((p) => {
    if (p.url.pathname === "/users/me") return usuario();
    if (p.metodo === "POST") return alCrear();
    consultas += 1;
    return listado(listar(consultas));
  });
}

function registro() {
  return { log: vi.fn(), error: vi.fn() };
}

type Lineas = ReturnType<typeof registro>;

const lineas = (fn: Lineas["log"]) =>
  fn.mock.calls.map((args) => JSON.parse(String(args[0])) as Record<string, unknown>);

const todoLoRegistrado = (logger: Lineas) =>
  [...logger.log.mock.calls, ...logger.error.mock.calls]
    .flat()
    .map((a) => (typeof a === "string" ? a : inspect(a, { depth: 10 })))
    .join("\n");

const posts = (pedidos: Pedido[]) => pedidos.filter((p) => p.metodo === "POST");
const consultasDeLista = (pedidos: Pedido[]) =>
  pedidos.filter((p) => p.metodo === "GET" && p.url.pathname === "/webhook_subscriptions");

function sinBorrarNiEditar(pedidos: Pedido[]) {
  expect(pedidos.filter((p) => p.metodo === "DELETE" || p.metodo === "PATCH")).toEqual([]);
}

describe("suscripción del webhook de Calendly al arrancar (RF-95)", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("C1 · con la suscripción puesta no crea otra y registra calendly_webhook_ok", async () => {
    const { fetchImpl, pedidos } = calendlyCon(() => [suscripcion()]);
    const logger = registro();

    await expect(asegurar(BASE, fetchImpl, logger)).resolves.toBe("ok");

    expect(posts(pedidos)).toEqual([]);
    sinBorrarNiEditar(pedidos);
    for (const p of pedidos) expect(p.autorizacion).toBe(`Bearer ${TOKEN}`);
    const consultas = consultasDeLista(pedidos);
    expect(consultas.length).toBeGreaterThanOrEqual(1);
    expect(consultas[0].url.searchParams.get("organization")).toBe(ORG);
    expect(consultas[0].url.searchParams.get("user")).toBe(USR);
    expect(consultas[0].url.searchParams.get("scope")).toBe("user");
    expect(lineas(logger.log)).toContainEqual(
      expect.objectContaining({ evento: "calendly_webhook_ok", estado: "active" }),
    );
  });

  it("C2 · sin ella y con token la crea una sola vez con el cuerpo del script", async () => {
    const { fetchImpl, pedidos } = calendlyCon(() => [AJENA]);
    const logger = registro();

    await expect(asegurar(BASE, fetchImpl, logger)).resolves.toBe("creado");

    const creaciones = posts(pedidos);
    expect(creaciones).toHaveLength(1);
    expect(creaciones[0].url.href).toBe(LISTA);
    expect(creaciones[0].autorizacion).toBe(`Bearer ${TOKEN}`);
    expect(creaciones[0].cuerpo).toEqual({
      url: DESTINO,
      events: EVENTOS,
      organization: ORG,
      user: USR,
      scope: "user",
      signing_key: SECRETO,
    });
    const antes = pedidos.slice(0, pedidos.indexOf(creaciones[0]));
    expect(consultasDeLista(antes).length).toBeGreaterThanOrEqual(2);
    sinBorrarNiEditar(pedidos);
    expect(lineas(logger.log)).toContainEqual(
      expect.objectContaining({ evento: "calendly_webhook_creado", uri: WH1 }),
    );
  });

  it("C3 · comprueba de nuevo antes de crear", async () => {
    const { fetchImpl, pedidos } = calendlyCon((n) => (n === 1 ? [] : [suscripcion()]));
    const logger = registro();

    await expect(asegurar(BASE, fetchImpl, logger)).resolves.toBe("ok");

    expect(consultasDeLista(pedidos).length).toBeGreaterThanOrEqual(2);
    expect(posts(pedidos)).toEqual([]);
    expect(lineas(logger.log)).toContainEqual(expect.objectContaining({ evento: "calendly_webhook_ok" }));
  });

  it("C4 · sin ella y con token la crea una sola vez aunque arranquen dos", async () => {
    const yaExiste = () => json({ title: "Already Exists", message: "Hook with this url already exists" }, 409);
    const guardadas: Suscripcion[] = [];
    const { fetchImpl, pedidos } = calendly((p) => {
      if (p.url.pathname === "/users/me") return usuario();
      if (p.metodo !== "POST") return listado([...guardadas]);
      const url = (p.cuerpo as { url: string }).url;
      if (guardadas.some((s) => s.callback_url === url)) return yaExiste();
      guardadas.push(suscripcion({ callback_url: url }));
      return creada();
    });
    const logger = registro();

    const aLaVez = await Promise.all([
      asegurar(BASE, fetchImpl, logger),
      asegurar(BASE, fetchImpl, logger),
    ]);
    const postsAntes = posts(pedidos).length;
    const tercera = await asegurar(BASE, fetchImpl, logger);

    for (const resultado of aLaVez) expect(["ok", "creado"]).toContain(resultado);
    expect(tercera).toBe("ok");
    expect(guardadas.filter((s) => s.callback_url === DESTINO)).toHaveLength(1);
    expect(postsAntes).toBeGreaterThanOrEqual(1);
    expect(posts(pedidos)).toHaveLength(postsAntes);
    sinBorrarNiEditar(pedidos);
    const eventos = [...lineas(logger.log), ...lineas(logger.error)].map((l) => l.evento);
    expect(eventos).not.toContain("calendly_webhook_error");

    // El 409 al crear no es error, aunque las dos instancias de arriba no hayan chocado.
    const choque = calendlyCon(() => [], yaExiste);
    const otro = registro();
    const resultado = await asegurar(BASE, choque.fetchImpl, otro);
    expect(["ok", "creado"]).toContain(resultado);
    expect(posts(choque.pedidos)).toHaveLength(1);
    expect([...lineas(otro.log), ...lineas(otro.error)].map((l) => l.evento)).not.toContain(
      "calendly_webhook_error",
    );
  });

  it("C5 · una suscripción desactivada no se toca ni se duplica", async () => {
    const { fetchImpl, pedidos } = calendlyCon(() => [suscripcion({ state: "disabled" })]);
    const logger = registro();

    await expect(asegurar(BASE, fetchImpl, logger)).resolves.toBe("ok");

    expect(consultasDeLista(pedidos).length).toBeGreaterThanOrEqual(1);
    expect(posts(pedidos)).toEqual([]);
    sinBorrarNiEditar(pedidos);
    expect(lineas(logger.log)).toContainEqual(
      expect.objectContaining({ evento: "calendly_webhook_ok", estado: "disabled" }),
    );
  });

  it("C6 · sin token no llama a Calendly", async () => {
    const casos: [Entorno, string[]][] = [
      [{ SITIO_URL: "https://sitio-prueba.cl" }, ["CALENDLY_TOKEN", "CALENDLY_WEBHOOK_SECRET"]],
      [{ ...BASE, CALENDLY_WEBHOOK_SECRET: undefined }, ["CALENDLY_WEBHOOK_SECRET"]],
      [{ ...BASE, CALENDLY_TOKEN: "   " }, ["CALENDLY_TOKEN"]],
    ];
    for (const [env, falta] of casos) {
      const { fetchImpl } = calendlyCon(() => []);
      const logger = registro();

      await expect(asegurar(env, fetchImpl, logger)).resolves.toBe("sin_token");

      expect(fetchImpl).not.toHaveBeenCalled();
      expect(lineas(logger.error)).toContainEqual(
        expect.objectContaining({ evento: "calendly_webhook_sin_token", falta }),
      );
      expect(todoLoRegistrado(logger)).not.toContain(SECRETO);
    }
  });

  it("C7 · la dirección es la del propio dominio y con https", async () => {
    const claves: Entorno = { CALENDLY_TOKEN: TOKEN, CALENDLY_WEBHOOK_SECRET: SECRETO };
    for (const env of [claves, { ...claves, SITIO_URL: "http://sitio-prueba.cl" }]) {
      const { fetchImpl } = calendlyCon(() => []);
      const logger = registro();

      await expect(asegurar(env, fetchImpl, logger)).resolves.toBe("sin_dominio");

      expect(fetchImpl).not.toHaveBeenCalled();
      expect(lineas(logger.error)).toContainEqual(
        expect.objectContaining({ evento: "calendly_webhook_sin_dominio" }),
      );
    }

    const propia = "https://sitio-prueba.up.railway.app/api/calendly";
    const { fetchImpl, pedidos } = calendlyCon(() => [suscripcion({ callback_url: propia })]);
    await expect(
      asegurar(
        { ...claves, RAILWAY_PUBLIC_DOMAIN: "sitio-prueba.up.railway.app" },
        fetchImpl,
        registro(),
      ),
    ).resolves.toBe("ok");
    expect(consultasDeLista(pedidos).length).toBeGreaterThanOrEqual(1);
    expect(posts(pedidos)).toEqual([]);
  });

  it("C8 · un error queda registrado sin el token y no se reintenta", async () => {
    const sinSecretos = (logger: Lineas) => {
      const registrado = todoLoRegistrado(logger);
      expect(registrado).toContain("calendly_webhook_error");
      expect(registrado).not.toContain(TOKEN);
      expect(registrado).not.toContain(SECRETO);
    };
    const errorCon = (status?: number) =>
      expect.objectContaining({
        evento: "calendly_webhook_error",
        paso: expect.any(String),
        ...(status ? { status } : {}),
      });

    // (a) el listado responde 401
    const a = calendly((p) =>
      p.url.pathname === "/users/me" ? usuario() : json({ message: `token ${TOKEN} invalido` }, 401),
    );
    const logA = registro();
    await expect(asegurar(BASE, a.fetchImpl, logA)).resolves.toBe("error");
    expect(lineas(logA.error)).toContainEqual(errorCon(401));
    sinSecretos(logA);
    expect(consultasDeLista(a.pedidos)).toHaveLength(1);
    expect(posts(a.pedidos)).toEqual([]);

    // (b) el POST responde 500
    const b = calendlyCon(
      () => [],
      () => json({ message: `fallo con ${SECRETO}` }, 500),
    );
    const logB = registro();
    await expect(asegurar(BASE, b.fetchImpl, logB)).resolves.toBe("error");
    expect(lineas(logB.error)).toContainEqual(errorCon(500));
    sinSecretos(logB);
    expect(posts(b.pedidos)).toHaveLength(1);

    // (c) la red falla al leer la cuenta
    const fetchC = vi.fn<typeof fetch>(async () => {
      throw new Error("sin red");
    });
    const logC = registro();
    await expect(asegurar(BASE, fetchC, logC)).resolves.toBe("error");
    expect(lineas(logC.error)).toContainEqual(errorCon());
    sinSecretos(logC);
    expect(fetchC).toHaveBeenCalledTimes(1);
  });

  it("C9 · no hay guardia por ambiente", async () => {
    const { fetchImpl, pedidos } = calendlyCon(() => []);
    const env: Entorno = {
      ...BASE,
      RAILWAY_ENVIRONMENT_NAME: "dev",
      RAILWAY_ENVIRONMENT: "dev",
      NODE_ENV: "development",
    };

    await expect(asegurar(env, fetchImpl, registro())).resolves.toBe("creado");

    const creaciones = posts(pedidos);
    expect(creaciones).toHaveLength(1);
    expect(creaciones[0].url.href).toBe(LISTA);
    expect(creaciones[0].cuerpo).toMatchObject({ url: DESTINO });
  });

  it("C10 · solo habla con la API de Calendly y nunca borra", async () => {
    const escenarios = [
      calendlyCon(() => [suscripcion()]),
      calendlyCon(() => [AJENA]),
      calendlyCon((n) => (n === 1 ? [] : [suscripcion()])),
      calendlyCon(() => [suscripcion({ state: "disabled" })]),
      calendlyCon(
        () => [],
        () => json({ message: "Already Exists" }, 409),
      ),
      calendlyCon(
        () => [],
        () => json({ message: "fallo" }, 500),
      ),
      calendly(() => json({ message: "no autorizado" }, 401)),
    ];
    for (const { fetchImpl } of escenarios) await asegurar(BASE, fetchImpl, registro());

    const pedidos = escenarios.flatMap((e) => e.pedidos);
    expect(posts(pedidos).length).toBeGreaterThanOrEqual(1);
    expect([...new Set(pedidos.map((p) => p.url.origin))]).toEqual(["https://api.calendly.com"]);
    sinBorrarNiEditar(pedidos);
  });
});
