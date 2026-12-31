import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// RN-20 · C17 · la función que lee los datos de correo de un lead se prueba por su texto (no se aplica en ninguna base).
const RAIZ = new URL("../../", import.meta.url);
const RUTA = "supabase/migrations/20261221120000_lead_correo_por_email.sql";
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

describe("migración lead_correo_por_email", () => {
  it("RN-20 · C17 · la función solo lee leads y queda en el registro", () => {
    for (const trozo of [
      "create or replace function public.lead_correo_por_email(p_email text)",
      "set search_path = ''",
      "lower(",
      "revoke execute on function public.lead_correo_por_email(text) from public, anon, authenticated",
      "grant execute on function public.lead_correo_por_email(text) to service_role",
    ]) {
      expect(sql, trozo).toContain(trozo);
    }
    for (const prohibido of [
      "security definer",
      "create policy",
      "insert into",
      "update public.",
      "delete from",
      "drop ",
      "alter table",
    ]) {
      expect(sql, prohibido).not.toContain(prohibido);
    }
    const fila = registro.split("\n").find((l) => l.includes(RUTA));
    expect(fila, "fila del registro").toBeDefined();
    // RO-02: `pendiente` mientras no se corre en producción, `aplicada` después.
    expect(fila).toMatch(/\|\s*(pendiente|aplicada)\s*\|/);
  });
});
