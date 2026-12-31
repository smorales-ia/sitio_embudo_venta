import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// RF-61 · C1 a C4 · la migración se prueba por su texto (no se aplica en ninguna base).
const RAIZ = new URL("../../", import.meta.url);
const RUTA = "supabase/migrations/20261230120000_campana_segmentos.sql";
const normalizar = (t: string) => t.replace(/\r\n/g, "\n").toLowerCase().replace(/\s+/g, " ");
function leer(ruta: string): string {
  try {
    return readFileSync(new URL(ruta, RAIZ), "utf8").replace(/\r\n/g, "\n");
  } catch {
    return ""; // aún no existe: el criterio falla por su aserción, no por un error de lectura
  }
}
const sql = normalizar(leer(RUTA));
const registro = leer("docs/brain/migraciones-aplicadas.md");

const CONDICIONES_DE_HOY = [
  "nombre",
  "telefono",
  "empresa",
  "paso_embudo",
  "calificacion",
  "consentimiento_marketing",
  "fecha_consentimiento",
  "rol",
  "tamano_empresa",
  "proceso_principal",
  "plazo",
  "operaciones_mes",
  "mutuarias",
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_content",
  "etapa_venta",
];
const CONDICIONES_DE_CORREO = [
  "correo_secuencia",
  "correo_paso",
  "correo_estado",
  "correo_ultimo_envio",
  "correo_ultima_apertura",
  "correo_ultimo_clic",
  "correo_clics",
  "correo_agendo_desde",
  "interes",
];

describe("migración campana_segmentos", () => {
  it("C1 · seis columnas nuevas y nada se borra", () => {
    expect(sql).toContain("alter table public.leads");
    for (const columna of [
      "correo_ultima_apertura timestamptz",
      "asistio boolean",
      "asistio_en timestamptz",
      "asistio_aviso_en timestamptz",
      "correo_pausado_en timestamptz",
      "boletin_ultimo_envio timestamptz",
    ]) {
      expect(sql, columna).toContain(`add column if not exists ${columna}`);
    }
    for (const prohibido of ["drop table", "drop column", "delete from", "truncate", "create policy", "next_public"]) {
      expect(sql, prohibido).not.toContain(prohibido);
    }
  });

  it("C2 · el trigger de copia suma las 9 columnas de correo", () => {
    expect(sql).toContain("drop trigger if exists leads_crm_cambio on public.leads");
    const trigger = /create trigger leads_crm_cambio [^;]*;/.exec(sql)?.[0] ?? "";
    expect(trigger, "create trigger leads_crm_cambio").toContain("after update on public.leads");
    expect(trigger).toContain("execute function public.leads_encolar_crm()");
    for (const columna of [...CONDICIONES_DE_HOY, ...CONDICIONES_DE_CORREO]) {
      expect(trigger, columna).toContain(`old.${columna} is distinct from new.${columna}`);
    }
  });

  it("C3 · la copia es por email y nunca pisa un estado", () => {
    const inicio = sql.indexOf("create or replace function public.importar_estado_s1(p_filas jsonb)");
    expect(inicio, "define la función").toBeGreaterThanOrEqual(0);
    // La función llega hasta el cierre de su cuerpo entre `$$`.
    const funcion = /^.*?\$\$.*?\$\$/.exec(sql.slice(inicio))?.[0] ?? "";
    expect(funcion).toContain("set search_path = ''");
    expect(funcion).toContain("update public.leads");
    expect(funcion).toMatch(/lower\((\w+\.)?email\)/);
    expect(funcion).toMatch(/(\w+\.)?correo_secuencia is null and (\w+\.)?correo_estado is null/);
    expect(funcion).toMatch(/correo_secuencia = 's1'/);
    for (const columna of CONDICIONES_DE_CORREO.filter((c) => c !== "correo_secuencia")) {
      expect(funcion, columna).toMatch(new RegExp(`\\b${columna} =`));
    }
    expect(funcion).toMatch(/\bconsentimiento_marketing =/);
    for (const trozo of ["'baja'", "'queja'", "false"]) expect(funcion, trozo).toContain(trozo);

    expect(sql).toContain(
      "revoke execute on function public.importar_estado_s1(jsonb) from public, anon, authenticated",
    );
    expect(sql).toContain("grant execute on function public.importar_estado_s1(jsonb) to service_role");
  });

  it("C4 · encola una sola importación y queda en el registro", () => {
    const alta = /insert into public\.salidas [^;]*;/.exec(sql)?.[0] ?? "";
    for (const trozo of [
      "destino",
      "tipo",
      "clave",
      "'crm'",
      "'importar_estado_s1'",
      "'crm:importar_estado_s1'",
      "on conflict (clave) do nothing",
    ]) {
      expect(alta, trozo).toContain(trozo);
    }
    const fila = registro.split("\n").find((l) => l.includes(RUTA));
    expect(fila, "fila del registro").toBeDefined();
    // RO-02: `pendiente` con «—» mientras no se corre en producción; `aplicada` con su fecha después.
    expect(fila).toMatch(/\|\s*(pendiente\s*\|\s*—|aplicada\s*\|\s*\d{1,2}-[a-z]{3}-\d{4})\s*\|/);
  });
});
