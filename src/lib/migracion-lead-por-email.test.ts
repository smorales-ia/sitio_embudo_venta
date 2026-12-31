import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// RF-47 · C19 · la función que busca un lead por email se prueba por su texto (no se aplica en ninguna base).
const RAIZ = new URL("../../", import.meta.url);
const normalizar = (t: string) => t.replace(/\r\n/g, "\n").toLowerCase().replace(/\s+/g, " ");
function leerMigracion(): string {
  try {
    return readFileSync(new URL("supabase/migrations/20261216120000_lead_por_email.sql", RAIZ), "utf8").replace(/\r\n/g, "\n");
  } catch {
    return ""; // aún no existe: cada criterio falla por su aserción, no por un error de lectura
  }
}
const sql = normalizar(leerMigracion());

describe("migración lead_por_email", () => {
  it("RF-47 · C19 · la función solo lee leads y solo la usa el servidor", () => {
    for (const trozo of [
      "create or replace function public.lead_por_email(p_email text)",
      "public.leads",
      "lower(",
      "set search_path = ''",
      "revoke execute on function public.lead_por_email(text) from public, anon, authenticated",
      "grant execute on function public.lead_por_email(text) to service_role",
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
  });
});
