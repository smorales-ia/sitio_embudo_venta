import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// RF-93 · C17 a C19 · el SQL de la réplica se prueba por su texto (no se aplica en ninguna base).
const RAIZ = new URL("../../", import.meta.url);
const RUTA = "supabase/replica/20270101120000_replica.sql";

function leer(ruta: string): string {
  try {
    return readFileSync(new URL(ruta, RAIZ), "utf8").replace(/\r\n/g, "\n");
  } catch {
    return ""; // aún no existe: el criterio falla por su aserción, no por un error de lectura
  }
}

const sql = leer(RUTA)
  .replace(/\/\*[\s\S]*?\*\//g, " ")
  .replace(/--.*$/gm, " ")
  .toLowerCase()
  .replace(/\s+/g, " ");

/** El `create table` de una tabla, hasta su punto y coma. */
function tabla(nombre: string): string {
  return new RegExp(`create table if not exists public\\.${nombre} ?\\([^;]*;`).exec(sql)?.[0] ?? "";
}

describe("SQL de la réplica", () => {
  it("C17 · hubspot_espejo guarda cada llamada con RLS activo", () => {
    const espejo = tabla("hubspot_espejo");
    expect(espejo, "create table public.hubspot_espejo").not.toBe("");
    expect(espejo).toMatch(/\bid (bigint|integer|int) generated (always|by default) as identity/);
    expect(espejo).toContain("primary key");
    for (const columna of [
      "recibido_en timestamptz not null default now()",
      "metodo text not null",
      "ruta text not null",
      "cuerpo jsonb",
    ]) {
      expect(espejo, columna).toContain(columna);
    }
    expect(sql).toContain("alter table public.hubspot_espejo enable row level security");
    expect(sql).toContain("grant select, insert, delete on public.hubspot_espejo to service_role");
  });

  it("C18 · las tablas de la réplica existen con RLS activo", () => {
    const columnas: Record<string, string[]> = {
      replica_corridas: [
        "creado_en timestamptz not null default now()",
        "commit text",
        "caso text",
        "estado text",
        "etapas jsonb",
        "hallazgos jsonb",
        "excepciones jsonb",
      ],
      replica_configuracion: [
        "verificado_en timestamptz not null default now()",
        "paso text not null",
        "resultado text not null",
        "check (resultado in ('en_orden', 'falla', 'no_verificable'))",
        "causa text",
      ],
    };
    const concedidas = [...sql.matchAll(/grant select, insert, update, delete on ([^;]*?) to service_role/g)]
      .map((m) => m[1])
      .join(", ");

    for (const [nombre, esperadas] of Object.entries(columnas)) {
      const definicion = tabla(nombre);
      expect(definicion, `create table public.${nombre}`).not.toBe("");
      expect(definicion, `${nombre}.id`).toMatch(/[(,] ?id /);
      for (const columna of esperadas) expect(definicion, `${nombre}: ${columna}`).toContain(columna);
      expect(sql).toContain(`alter table public.${nombre} enable row level security`);
      expect(concedidas, `grant de ${nombre}`).toContain(`public.${nombre}`);
    }
  });

  it("C19 · el bucket replica es privado y nada queda abierto", () => {
    expect(sql).toContain(
      "insert into storage.buckets (id, name, public) values ('replica', 'replica', false) on conflict (id) do nothing",
    );
    expect(sql).toContain("to service_role");
    expect(sql).not.toContain("create policy");
    expect(sql).not.toMatch(/grant [^;]* to [^;]*\b(anon|authenticated)\b/);

    const migraciones = readdirSync(new URL("supabase/migrations/", RAIZ));
    expect(migraciones.length).toBeGreaterThan(0);
    expect(migraciones.filter((archivo) => archivo.includes("replica"))).toEqual([]);
  });
});
