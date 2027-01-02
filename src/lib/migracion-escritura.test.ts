import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// RF-42 y RF-50 · la migración de la oferta escritura se prueba por su texto (no se aplica en ninguna base).
const RAIZ = new URL("../../", import.meta.url);
const normalizar = (t: string) => t.replace(/\r\n/g, "\n").toLowerCase().replace(/\s+/g, " ");
function leerMigracion(): string {
  try {
    return readFileSync(new URL("supabase/migrations/20261214120000_embudo_escritura.sql", RAIZ), "utf8").replace(/\r\n/g, "\n");
  } catch {
    return ""; // aún no existe: cada criterio falla por su aserción, no por un error de lectura
  }
}
const sql = normalizar(leerMigracion());

/** Sentencias separadas por `;` fuera de un cuerpo `$$ … $$`. */
function sentencias(texto: string): string[] {
  const res: string[] = [];
  let actual = "";
  let dentro = false;
  for (let i = 0; i < texto.length; i++) {
    if (texto.startsWith("$$", i)) {
      dentro = !dentro;
      actual += "$$";
      i++;
      continue;
    }
    if (texto[i] === ";" && !dentro) {
      res.push(actual.trim());
      actual = "";
    } else actual += texto[i];
  }
  if (actual.trim()) res.push(actual.trim());
  return res;
}
const sents = sentencias(sql);

function bloque(tabla: string): string {
  const ini = sql.indexOf(`create table if not exists public.${tabla} (`);
  if (ini < 0) return "";
  const fin = sql.indexOf(");", ini);
  return fin < 0 ? "" : sql.slice(ini, fin + 2);
}

/** Llave única en `col`: `unique (col)` o la definición de la columna contiene `unique`. */
function tieneUnica(b: string, col: string): boolean {
  if (b.includes(`unique (${col})`)) return true;
  const ini = b.indexOf(` ${col} `);
  if (ini < 0) return false;
  const coma = b.indexOf(",", ini);
  return b.slice(ini, coma < 0 ? undefined : coma).includes("unique");
}

const TABLAS = ["citas", "salidas", "correo_eventos", "publicaciones", "interacciones", "conversiones"];

describe("RF-42 · migración 20261214120000_embudo_escritura", () => {
  it("C8 · leads suma oferta, etapa_venta y las columnas del diseño", () => {
    expect(sql).toContain("alter table public.leads");
    const columnas: Array<[string, string]> = [
      ["oferta", "text not null default 'diagnostico'"],
      ...["etapa_venta", "operaciones_mes", "mutuarias", "correo_secuencia", "correo_estado", "interes", "correo_agendo_desde", "saas_cuenta_id", "saas_plan"].map(
        (c): [string, string] => [c, "text"],
      ),
      ["correo_paso", "int"],
      ["correo_clics", "int"],
      ["correo_ultimo_envio", "timestamptz"],
      ["correo_ultimo_clic", "timestamptz"],
    ];
    for (const [col, tipo] of columnas) {
      expect(sql, col).toContain(`add column if not exists ${col} ${tipo}`);
    }
  });

  it("C9 · etapa_venta solo admite sus siete valores", () => {
    const s = sents.find((x) => x.includes("check") && x.includes("etapa_venta"));
    expect(s).toBeDefined();
    expect(s).toContain("etapa_venta in (");
    for (const v of ["lead", "calificado", "demo_agendada", "demo_hecha", "prueba", "cliente", "perdido"]) {
      expect(s, v).toContain(`'${v}'`);
    }
    expect(sql).not.toContain("etapa_venta text not null");
  });

  it("C10 · las seis tablas del cerebro con sus columnas y llaves", () => {
    const esperado: Record<string, { cols: string[]; extra: string[]; unicas?: string[]; listas: Array<[string, string[]]> }> = {
      citas: {
        cols: ["lead_id", "oferta", "proveedor", "id_externo", "inicio", "estado", "enlace", "reprogramar", "reservada_en"],
        extra: ["references public.leads"],
        unicas: ["id_externo"],
        listas: [["estado", ["agendada", "cancelada", "hecha"]]],
      },
      salidas: {
        cols: ["destino", "tipo", "lead_id", "carga", "clave", "estado", "intentos", "error", "creado_en", "hecha_en"],
        extra: ["references public.leads", "carga jsonb", "clave text not null", "default 'pendiente'", "intentos int not null default 0"],
        unicas: ["clave"],
        listas: [
          ["destino", ["crm", "correo", "social"]],
          ["estado", ["pendiente", "hecha", "fallida"]],
        ],
      },
      correo_eventos: {
        cols: ["lead_id", "codigo", "tipo", "enlace", "en"],
        extra: ["references public.leads"],
        listas: [["tipo", ["enviado", "apertura", "clic", "rebote", "queja", "baja"]]],
      },
      publicaciones: {
        cols: ["red", "video", "texto", "utm_content", "enlace", "programada_para", "estado", "id_externo", "publicada_en"],
        extra: [],
        listas: [
          ["red", ["instagram", "facebook", "linkedin"]],
          ["estado", ["borrador", "programada", "publicada", "fallida", "asistida"]],
        ],
      },
      interacciones: {
        cols: ["red", "tipo", "id_externo", "publicacion_id", "usuario_externo", "nombre_mostrado", "texto", "respuesta", "respondida_en", "creado_en"],
        extra: ["references public.publicaciones"],
        unicas: ["id_externo"],
        listas: [["tipo", ["comentario", "mensaje"]]],
      },
      conversiones: {
        cols: ["saas", "evento", "id_externo", "email", "plan", "recibido_en"],
        extra: ["unique (saas, evento, id_externo)"],
        listas: [["evento", ["cuenta_creada", "plan_contratado", "cuenta_cancelada"]]],
      },
    };
    for (const tabla of TABLAS) {
      const b = bloque(tabla);
      expect(b, `bloque ${tabla}`).not.toBe("");
      expect(b, tabla).toContain("primary key");
      const e = esperado[tabla];
      for (const c of e.cols) expect(b, `${tabla}.${c}`).toMatch(new RegExp(`(^|[ (,])${c} `));
      for (const x of e.extra) expect(b, `${tabla}: ${x}`).toContain(x);
      for (const u of e.unicas ?? []) expect(tieneUnica(b, u), `${tabla} única ${u}`).toBe(true);
      for (const [col, valores] of e.listas) {
        expect(b, `${tabla} check ${col}`).toContain(`check (${col} in (`);
        for (const v of valores) expect(b, `${tabla}.${col}=${v}`).toContain(`'${v}'`);
      }
    }
    expect(bloque("interacciones")).not.toMatch(/\benlace\b/);
    expect(sql).not.toContain("alter table public.interacciones add column");
  });

  it("C11 · RLS activo sin políticas y solo service_role", () => {
    for (const t of TABLAS) {
      expect(sql, t).toContain(`alter table public.${t} enable row level security`);
      expect(sents.some((s) => s.startsWith("revoke all on") && s.includes(`public.${t}`) && s.includes("from anon, authenticated")), `revoke ${t}`).toBe(true);
      expect(sents.some((s) => s.startsWith("grant") && s.includes(`public.${t}`) && s.includes("to service_role")), `grant ${t}`).toBe(true);
    }
    expect(sql).not.toContain("create policy");
    for (const s of sents.filter((x) => x.startsWith("grant"))) {
      expect(s).not.toMatch(/to (anon|authenticated|public)\b/);
    }
    for (const prohibido of ["sb_secret_", "sb_publishable_", "eyj", "ymoppdobhtffxoojkskt"]) {
      expect(sql).not.toContain(prohibido);
    }
  });

  it("C12 · lead_eventos registra también etapa_venta y oferta", () => {
    const alter = sents.find((s) => s.startsWith("alter table public.lead_eventos"));
    expect(alter).toBeDefined();
    expect(alter).toContain("add column if not exists etapa_venta text");
    expect(alter).toContain("add column if not exists oferta text");

    const fn = sents.find((s) => s.startsWith("create or replace function public.leads_registrar_evento()"));
    expect(fn).toBeDefined();
    const ins = fn!.slice(fn!.indexOf("insert into public.lead_eventos"));
    expect(fn).toContain("insert into public.lead_eventos");
    const cols = ins.slice(0, ins.indexOf("values"));
    for (const c of ["paso_embudo", "calificacion", "etapa_venta", "oferta"]) expect(cols, c).toContain(c);
    const values = ins.slice(ins.indexOf("values"));
    expect(values).toContain("new.etapa_venta");
    expect(values).toContain("new.oferta");

    const trig = sents.find((s) => s.startsWith("create trigger leads_evento_cambio"));
    expect(trig).toBeDefined();
    const when = trig!.slice(trig!.indexOf("when"));
    for (const c of ["paso_embudo", "calificacion", "etapa_venta", "oferta"]) {
      expect(when, c).toContain(`old.${c} is distinct from new.${c}`);
    }
  });

  it("C13 · cada cambio que el CRM debe saber encola una salida crm", () => {
    const fn = sents.find(
      (s) => s.startsWith("create or replace function") && s.includes("insert into public.salidas"),
    );
    expect(fn).toBeDefined();
    expect(fn).toContain("security definer");
    expect(fn).toContain("set search_path = ''");
    for (const x of ["'crm'", "'upsert_contacto'", "new.id", "new.actualizado_en", "on conflict (clave) do nothing"]) {
      expect(fn, x).toContain(x);
    }
    const nombre = /create or replace function (public\.\w+)\(/.exec(fn!)?.[1];
    expect(nombre).toBeDefined();

    const triggers = sents.filter((s) => s.startsWith("create trigger") && s.includes("on public.leads") && s.includes(`${nombre}()`));
    const despuesInsert = triggers.find((s) => s.includes("after insert"));
    const despuesUpdate = triggers.find((s) => s.includes("after update"));
    expect(despuesInsert).toBeDefined();
    expect(despuesUpdate).toBeDefined();
    const when = despuesUpdate!.slice(despuesUpdate!.indexOf("when"));
    for (const c of [
      "nombre", "telefono", "empresa", "paso_embudo", "calificacion", "consentimiento_marketing", "fecha_consentimiento",
      "rol", "tamano_empresa", "proceso_principal", "plazo", "operaciones_mes", "mutuarias",
      "utm_source", "utm_medium", "utm_campaign", "utm_content", "etapa_venta",
    ]) {
      expect(when, c).toContain(`old.${c} is distinct from new.${c}`);
    }
    for (const c of ["hubspot_sincronizado", "hubspot_intento_en", "actualizado_en"]) {
      expect(when, c).not.toContain(c);
    }
    expect(
      sents.some((s) => s.startsWith("revoke execute on function") && s.includes(nombre!) && s.includes("from public, anon, authenticated")),
    ).toBe(true);
  });

  it("C14 · la migración solo agrega", () => {
    for (const prohibido of ["drop table", "drop column", "alter column", "truncate", "delete from"]) {
      expect(sql, prohibido).not.toContain(prohibido);
    }
    const drops = sents.filter((s) => /\bdrop\b/.test(s));
    for (const d of drops) expect(d).toMatch(/^drop trigger if exists/);
  });

  it("C14 · la migración anterior no cambia frente a origin/dev", () => {
    let salida = "";
    try {
      salida = execFileSync(
        "git",
        ["diff", "--name-only", "origin/dev...HEAD", "--", "supabase/migrations/20261128200000_leads.sql"],
        { cwd: new URL(".", RAIZ), encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] },
      );
    } catch {
      return; // sin origin/dev en este árbol: no hay con qué comparar
    }
    expect(salida.trim()).toBe("");
  });

  it("C16 · leads sigue con una fila por email", () => {
    for (const s of sents.filter((x) => x.includes("alter table public.leads"))) {
      expect(s).not.toMatch(/\bunique\b/);
    }
    for (const s of sents.filter((x) => x.includes("create unique index"))) {
      expect(s).not.toContain("on public.leads");
    }
  });
});

describe("RF-50 · vista embudo_metrica", () => {
  const INI = "create or replace view public.embudo_metrica";
  const ini = sql.indexOf(INI);
  const fin = ini < 0 ? -1 : sql.indexOf(";", ini);
  const vista = ini < 0 ? "" : sql.slice(ini, fin + 1);

  it("RF-50 · C1 · la vista se crea después de citas, conversiones y lead_eventos.etapa_venta", () => {
    expect(sql.split(INI).length - 1).toBe(1);
    for (const previo of [
      "create table if not exists public.citas",
      "create table if not exists public.conversiones",
      "alter table public.lead_eventos add column if not exists etapa_venta",
    ]) {
      const p = sql.indexOf(previo);
      expect(p, previo).toBeGreaterThanOrEqual(0);
      expect(ini, previo).toBeGreaterThan(p);
    }
  });

  it("RF-50 · C2 · la vista entrega las 10 columnas de metrica.md", () => {
    expect(vista).not.toBe("");
    for (const a of ["mes", "leads", "calificados", "demos_agendadas", "demos_hechas", "pruebas", "clientes"]) {
      expect(vista, a).toContain(`as ${a}`);
    }
    for (const c of ["oferta", "utm_source", "utm_content"]) expect(vista, c).toContain(c);
  });

  it("RF-50 · C3 · el mes se cuenta en hora de Chile", () => {
    expect(vista).toContain("date_trunc('month'");
    expect(vista).toContain("'america/santiago'");
  });

  it("RF-50 · C4 · cada conteo sale de su tabla y su valor", () => {
    for (const t of ["public.leads", "public.lead_eventos", "public.citas", "public.conversiones", "reservada_en", "recibido_en"]) {
      expect(vista, t).toContain(t);
    }
    for (const v of ["califica", "agendada", "hecha", "demo_hecha", "cuenta_creada", "plan_contratado"]) {
      expect(vista, v).toContain(`'${v}'`);
    }
  });

  it("RF-50 · C5 · ninguna clave pública lee la vista", () => {
    expect(vista).toMatch(/security_invoker\s*=\s*(true|on)/);
    const despues = sents.filter((s) => s.includes("public.embudo_metrica") && !s.startsWith("create or replace view"));
    expect(despues.some((s) => s.startsWith("revoke all on") && s.includes("from anon, authenticated"))).toBe(true);
    expect(despues.some((s) => s.startsWith("grant select on") && s.includes("to service_role"))).toBe(true);
    for (const g of sents.filter((s) => s.startsWith("grant") && s.includes("public.embudo_metrica"))) {
      expect(g.split(" to ")[1] ?? "").not.toMatch(/\b(anon|authenticated|public)\b/);
    }
  });

  it("RF-50 · C6 · la consulta del acta solo usa columnas de la vista", () => {
    const md = readFileSync(new URL("docs/embudo-escritura/metrica.md", RAIZ), "utf8").replace(/\r\n/g, "\n");
    const bloqueSql = /```sql\n([\s\S]*?)```/.exec(md)?.[1] ?? "";
    expect(bloqueSql).not.toBe("");
    const consulta = normalizar(bloqueSql);
    const lista = consulta.slice(consulta.indexOf("select") + 6, consulta.indexOf(" from ")).split(",").map((x) => x.trim());
    expect(lista).toEqual([
      "mes", "oferta", "utm_source", "utm_content", "leads", "calificados",
      "demos_agendadas", "demos_hechas", "pruebas", "clientes",
    ]);
    expect(consulta).toContain("from public.embudo_metrica");
    for (const n of lista) expect(vista, n).toMatch(new RegExp(`\\b${n}\\b`));
  });

  it("RF-50 · C7 · la oferta de cada conteo es la de leads", () => {
    expect(vista).not.toBe("");
    const m = /public\.citas\s+(?:as\s+)?(\w+)/.exec(vista);
    const palabrasNoAlias = ["on", "where", "join", "left", "inner", "group", "using"];
    const aliasCitas = m && !palabrasNoAlias.includes(m[1]) ? m[1] : null;
    const prefijos = [...vista.matchAll(/(\w+)\.oferta\b/g)].map((x) => x[1]);
    expect(prefijos.length).toBeGreaterThan(0);
    for (const p of prefijos) {
      expect(p).not.toBe("citas");
      expect(p).not.toBe("conversiones");
      if (aliasCitas) expect(p).not.toBe(aliasCitas);
    }
  });
});
