import { describe, expect, it, vi } from "vitest";
import { leadDelContacto } from "@/lib/embudo";
import { leadSchema, type Lead } from "@/lib/lead";
import {
  cabecerasSupabase,
  estadoSalud,
  leerConfigSupabase,
  supabaseResponde,
  toLeadRow,
  upsertLeadRow,
  urlUpsertLeads,
} from "@/lib/supabase";

const config = { url: "https://abcdefghijklmnopqrst.supabase.co", key: "sb_secret_x" };
const ahora = new Date("2026-11-28T20:00:00.000Z");

const respuesta = (status: number, body = "") => new Response(body || null, { status });

function fetchSimulado(...respuestas: Array<Response | Error>) {
  const fn = vi.fn<typeof fetch>();
  for (const r of respuestas) {
    if (r instanceof Error) fn.mockRejectedValueOnce(r);
    else fn.mockResolvedValueOnce(r);
  }
  return fn;
}

const sinEspera = vi.fn(async () => {});

describe("leerConfigSupabase", () => {
  it("lee la URL sin barra final y la clave secreta", () => {
    expect(
      leerConfigSupabase({ SUPABASE_URL: " https://x.supabase.co/ ", SUPABASE_SECRET_KEY: " sb_secret_1 " }),
    ).toEqual({ url: "https://x.supabase.co", key: "sb_secret_1" });
  });

  it("devuelve null si falta algo o la URL no es https", () => {
    expect(leerConfigSupabase({})).toBeNull();
    expect(leerConfigSupabase({ SUPABASE_URL: "https://x.supabase.co" })).toBeNull();
    expect(leerConfigSupabase({ SUPABASE_SECRET_KEY: "sb_secret_1" })).toBeNull();
    expect(leerConfigSupabase({ SUPABASE_URL: "http://x.supabase.co", SUPABASE_SECRET_KEY: "k" })).toBeNull();
  });
});

describe("toLeadRow", () => {
  it("mapea el paso de contacto con la hora de aceptación de la privacidad", () => {
    const lead: Lead = {
      email: "ana@empresa.cl",
      paso: "contacto",
      nombre: "Ana",
      telefono: "+56912345678",
      empresa: "Empresa",
      aceptaPrivacidad: true,
      consentimientoMarketing: false,
      fechaConsentimiento: "2026-11-28T19:59:00.000Z",
      calificacion: "pendiente",
      utm: { source: "ig_bio", medium: "social" },
    };
    expect(toLeadRow(lead, ahora)).toEqual({
      email: "ana@empresa.cl",
      nombre: "Ana",
      telefono: "+56912345678",
      empresa: "Empresa",
      paso_embudo: "contacto",
      calificacion: "pendiente",
      consentimiento_marketing: false,
      fecha_consentimiento: "2026-11-28T19:59:00.000Z",
      privacidad_aceptada_en: "2026-11-28T20:00:00.000Z",
      utm_source: "ig_bio",
      utm_medium: "social",
    });
  });

  it("solo envía las columnas que vienen (paso de preguntas)", () => {
    const lead: Lead = {
      email: "ana@empresa.cl",
      paso: "preguntas",
      calificacion: "no_es_momento",
      respuestas: { rol: "dueno", tamano: "1", proceso: "ventas", plazo: "explorando" },
    };
    expect(toLeadRow(lead, ahora)).toEqual({
      email: "ana@empresa.cl",
      paso_embudo: "preguntas",
      calificacion: "no_es_momento",
      rol: "dueno",
      tamano_empresa: "1",
      proceso_principal: "ventas",
      plazo: "explorando",
    });
  });
});

describe("cabecerasSupabase", () => {
  it("la clave nueva va solo en apikey", () => {
    expect(cabecerasSupabase("sb_secret_1")).toEqual({ apikey: "sb_secret_1" });
  });

  it("la service_role antigua (JWT) va también como Bearer", () => {
    expect(cabecerasSupabase("eyJabc")).toEqual({ apikey: "eyJabc", Authorization: "Bearer eyJabc" });
  });
});

describe("upsertLeadRow", () => {
  const fila = { email: "ana@empresa.cl", paso_embudo: "contacto" };

  it("hace el upsert por email con merge-duplicates y la clave en apikey", async () => {
    const fetchImpl = fetchSimulado(respuesta(201));
    const r = await upsertLeadRow(fila, config, { fetchImpl, sleep: sinEspera });

    expect(r).toEqual({ ok: true, status: 201, attempts: 1 });
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe(urlUpsertLeads(config));
    expect(url).toBe("https://abcdefghijklmnopqrst.supabase.co/rest/v1/leads?on_conflict=email");
    expect(init?.method).toBe("POST");
    const cabeceras = init?.headers as Record<string, string>;
    expect(cabeceras.apikey).toBe("sb_secret_x");
    expect(cabeceras.Prefer).toBe("resolution=merge-duplicates,return=minimal");
    expect(JSON.parse(init?.body as string)).toEqual(fila);
  });

  it("nunca pone el email en la URL", async () => {
    const fetchImpl = fetchSimulado(respuesta(201));
    await upsertLeadRow(fila, config, { fetchImpl, sleep: sinEspera });
    expect(String(fetchImpl.mock.calls[0][0])).not.toContain("ana@empresa.cl");
  });

  it("reintenta una vez en 5xx y en error de red", async () => {
    const fetchImpl = fetchSimulado(respuesta(503), respuesta(201));
    expect(await upsertLeadRow(fila, config, { fetchImpl, sleep: sinEspera })).toEqual({
      ok: true,
      status: 201,
      attempts: 2,
    });

    const conCaida = fetchSimulado(new Error("ECONNRESET"), new Error("ECONNRESET"));
    const r = await upsertLeadRow(fila, config, { fetchImpl: conCaida, sleep: sinEspera });
    expect(r.ok).toBe(false);
    expect(r.attempts).toBe(2);
  });

  it("no reintenta otros 4xx", async () => {
    const fetchImpl = fetchSimulado(respuesta(400, '{"message":"column no existe"}'));
    const r = await upsertLeadRow(fila, config, { fetchImpl, sleep: sinEspera });
    expect(r).toMatchObject({ ok: false, status: 400, attempts: 1 });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });
});

describe("supabaseResponde", () => {
  it("true si el proyecto responde 200; false si falla o no hay red", async () => {
    expect(await supabaseResponde(config, fetchSimulado(respuesta(200, "[]")))).toBe(true);
    expect(await supabaseResponde(config, fetchSimulado(respuesta(503)))).toBe(false);
    expect(await supabaseResponde(config, fetchSimulado(new Error("sin red")))).toBe(false);
  });
});

describe("estadoSalud (tarea 119)", () => {
  const env = { SUPABASE_URL: config.url, SUPABASE_SECRET_KEY: config.key };

  it("C1 · sin configuración responde 503 sin llamar a Supabase", async () => {
    const fetchImpl = fetchSimulado();
    expect(await estadoSalud({}, fetchImpl)).toStrictEqual({
      status: 503,
      cuerpo: { ok: true, supabase: "sin_configurar", commit: "desconocido" },
    });
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it("C2 · Supabase responde: 200 ok", async () => {
    const fetchImpl = fetchSimulado(respuesta(200, "[]"));
    expect(await estadoSalud(env, fetchImpl)).toStrictEqual({
      status: 200,
      cuerpo: { ok: true, supabase: "ok", commit: "desconocido" },
    });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    const [url, init] = fetchImpl.mock.calls[0];
    expect(url).toBe("https://abcdefghijklmnopqrst.supabase.co/rest/v1/leads?select=id&limit=1");
    expect(init?.method).toBe("GET");
  });

  it("C3 · Supabase no responde o sin red: 503 error", async () => {
    for (const fallo of [respuesta(503), new Error("sin red")]) {
      const fetchImpl = fetchSimulado(fallo);
      expect(await estadoSalud(env, fetchImpl)).toStrictEqual({
        status: 503,
        cuerpo: { ok: false, supabase: "error", commit: "desconocido" },
      });
      expect(fetchImpl).toHaveBeenCalledTimes(1);
    }
  });
});

describe("estadoSalud · commit (RF-92)", () => {
  const env = { SUPABASE_URL: config.url, SUPABASE_SECRET_KEY: config.key };
  const sha = "0b078a2c4d5e6f708192a3b4c5d6e7f809112233";

  it("C1 · salud trae el commit cuando la variable está", async () => {
    const fetchImpl = fetchSimulado(respuesta(200, "[]"));
    expect(await estadoSalud({ ...env, RAILWAY_GIT_COMMIT_SHA: sha }, fetchImpl)).toStrictEqual({
      status: 200,
      cuerpo: { ok: true, supabase: "ok", commit: sha },
    });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
  });

  it("C2 · sin la variable dice desconocido y el resto no cambia", async () => {
    const sinConfig = fetchSimulado();
    expect(await estadoSalud({}, sinConfig)).toStrictEqual({
      status: 503,
      cuerpo: { ok: true, supabase: "sin_configurar", commit: "desconocido" },
    });
    expect(sinConfig).not.toHaveBeenCalled();

    expect(await estadoSalud(env, fetchSimulado(respuesta(200, "[]")))).toStrictEqual({
      status: 200,
      cuerpo: { ok: true, supabase: "ok", commit: "desconocido" },
    });

    expect(await estadoSalud(env, fetchSimulado(respuesta(503)))).toStrictEqual({
      status: 503,
      cuerpo: { ok: false, supabase: "error", commit: "desconocido" },
    });
  });

  it("C3 · con el commit, todo lo que no es ok sigue en 503", async () => {
    const sinConfig = fetchSimulado();
    expect(await estadoSalud({ RAILWAY_GIT_COMMIT_SHA: sha }, sinConfig)).toStrictEqual({
      status: 503,
      cuerpo: { ok: true, supabase: "sin_configurar", commit: sha },
    });
    expect(sinConfig).not.toHaveBeenCalled();

    const sinRed = fetchSimulado(new Error("sin red"));
    expect(await estadoSalud({ ...env, RAILWAY_GIT_COMMIT_SHA: sha }, sinRed)).toStrictEqual({
      status: 503,
      cuerpo: { ok: false, supabase: "error", commit: sha },
    });
    expect(sinRed).toHaveBeenCalledTimes(1);
  });

  it("C4 · una variable vacía dice desconocido", async () => {
    for (const vacio of ["", "   "]) {
      const fetchImpl = fetchSimulado(respuesta(200, "[]"));
      expect(await estadoSalud({ ...env, RAILWAY_GIT_COMMIT_SHA: vacio }, fetchImpl)).toStrictEqual({
        status: 200,
        cuerpo: { ok: true, supabase: "ok", commit: "desconocido" },
      });
    }
  });

  it("C5 · el cuerpo solo trae ok, supabase y commit", async () => {
    const fetchImpl = fetchSimulado(respuesta(200, "[]"));
    const { cuerpo } = await estadoSalud(
      {
        ...env,
        RAILWAY_GIT_COMMIT_SHA: sha,
        HUBSPOT_TOKEN: "valor-ficticio-hubspot",
        N8N_HMAC_SECRET: "valor-ficticio-hmac",
      },
      fetchImpl,
    );
    expect(Object.keys(cuerpo).sort()).toEqual(["commit", "ok", "supabase"]);
    const texto = JSON.stringify(cuerpo);
    expect(texto).toContain(sha);
    for (const ajeno of [config.key, "abcdefghijklmnopqrst", "valor-ficticio-hubspot", "valor-ficticio-hmac"]) {
      expect(texto).not.toContain(ajeno);
    }
  });
});

describe("toLeadRow con oferta (RF-42)", () => {
  it("C5 · toLeadRow con oferta escritura", () => {
    const lead: Lead = {
      email: "cliente.prueba@estudio-prueba.cl",
      paso: "preguntas",
      oferta: "escritura",
      calificacion: "califica",
      respuestasEscritura: { rol: "titular", operaciones: "6-15", mutuarias: "si", plazo: "este_mes" },
    };
    expect(toLeadRow(lead, ahora)).toEqual({
      email: "cliente.prueba@estudio-prueba.cl",
      paso_embudo: "preguntas",
      calificacion: "califica",
      oferta: "escritura",
      rol: "titular",
      operaciones_mes: "6-15",
      mutuarias: "si",
      plazo: "este_mes",
    });
  });

  it("C6 · sin oferta sigue siendo diagnostico", () => {
    const contacto: Lead = { email: "ana@empresa.cl", paso: "contacto", nombre: "Ana", aceptaPrivacidad: true };
    const preguntas: Lead = {
      email: "ana@empresa.cl",
      paso: "preguntas",
      respuestas: { rol: "dueno", tamano: "1", proceso: "ventas", plazo: "explorando" },
    };
    expect("oferta" in toLeadRow(contacto, ahora)).toBe(false);
    expect("oferta" in toLeadRow(preguntas, ahora)).toBe(false);
    expect("operaciones_mes" in toLeadRow(preguntas, ahora)).toBe(false);
    expect("mutuarias" in toLeadRow(preguntas, ahora)).toBe(false);

    const explicito: Lead = { email: "ana@empresa.cl", paso: "agendado", oferta: "diagnostico" };
    expect(toLeadRow(explicito, ahora)).toEqual({
      email: "ana@empresa.cl",
      paso_embudo: "agendado",
      oferta: "diagnostico",
    });
  });
});

describe("RF-66 · la fila del alta del boletín", () => {
  const F = "2027-02-01T12:59:00.000Z";
  const A = new Date("2027-02-01T13:00:00.000Z");

  it("RF-66 · C2 · la fila del alta del boletín", () => {
    const lead = leadSchema.parse({
      email: "pedro@ejemplo.cl",
      paso: "contacto",
      aceptaPrivacidad: true,
      consentimientoMarketing: true,
      fechaConsentimiento: F,
      calificacion: "no_es_para_ti",
      correoSecuencia: "s4",
    });
    expect(toLeadRow(lead, A)).toStrictEqual({
      email: "pedro@ejemplo.cl",
      paso_embudo: "contacto",
      calificacion: "no_es_para_ti",
      consentimiento_marketing: true,
      fecha_consentimiento: F,
      privacidad_aceptada_en: "2027-02-01T13:00:00.000Z",
      correo_secuencia: "s4",
    });

    const delEmbudo = leadSchema.parse(
      leadDelContacto(
        {
          nombre: "Pedro Prueba",
          email: "pedro@ejemplo.cl",
          empresa: "Empresa Prueba",
          consentimientoMarketing: true,
        },
        F,
        null,
      ),
    );
    expect(toLeadRow(delEmbudo, A)).not.toHaveProperty("correo_secuencia");
  });
});
