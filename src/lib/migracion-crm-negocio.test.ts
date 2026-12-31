import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// RF-51 · la migración que agrega leads.crm_negocio_id se prueba por su texto (no se aplica en ninguna base) y su fila
// del registro de RO-02 por el de docs/brain/migraciones-aplicadas.md.
const RAIZ = new URL("../../", import.meta.url);
const RUTA = "supabase/migrations/20261221120000_crm_negocio_id.sql";
const normalizar = (t: string) => t.replace(/\r\n/g, "\n").toLowerCase().replace(/\s+/g, " ");

function leer(ruta: string): string {
  try {
    return readFileSync(new URL(ruta, RAIZ), "utf8").replace(/\r\n/g, "\n");
  } catch {
    return ""; // aún no existe: cada criterio falla por su aserción, no por un error de lectura
  }
}

describe("migración crm_negocio_id", () => {
  it("RF-51 · C1 · la migración solo agrega crm_negocio_id y no cambia las anteriores", () => {
    const sql = normalizar(leer(RUTA));
    expect(sql, "la migración existe y no está vacía").not.toBe("");
    expect(sql).toMatch(/alter table public\.leads\b[^;]*add column if not exists crm_negocio_id text\b/);
    for (const prohibido of ["drop table", "drop column", "alter column", "truncate", "delete from"]) {
      expect(sql, prohibido).not.toContain(prohibido);
    }

    // Las migraciones anteriores no se tocan: ninguna conoce la columna nueva.
    for (const anterior of [
      "supabase/migrations/20261128200000_leads.sql",
      "supabase/migrations/20261214120000_embudo_escritura.sql",
    ]) {
      expect(leer(anterior), anterior).not.toContain("crm_negocio_id");
    }

    // Y el diff de la rama no las nombra (solo si el repo tiene la rama de integración a mano).
    let cambiados: string[] | null = null;
    try {
      cambiados = execFileSync(
        "git",
        ["diff", "--name-only", "origin/dev...HEAD", "--", "supabase/migrations", ":(exclude).fabrica"],
        { cwd: RAIZ, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] },
      )
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean);
    } catch {
      cambiados = null;
    }
    if (cambiados !== null) {
      expect(cambiados).not.toContain("supabase/migrations/20261214120000_embudo_escritura.sql");
      expect(cambiados).not.toContain("supabase/migrations/20261128200000_leads.sql");
    }
  });

  it("RF-51 · C2 · la migración está en el registro con un estado válido", () => {
    const registro = leer("docs/brain/migraciones-aplicadas.md").replace(/\r\n/g, "\n");
    const fila = registro.split("\n").find((l) => l.includes(`\`${RUTA}\``));
    expect(fila, "fila de la migración en el registro").toBeDefined();
    const celdas = fila!
      .split("|")
      .map((c) => c.trim())
      .filter(Boolean);
    const [ruta, estado, desde] = celdas;
    expect(ruta).toBe(`\`${RUTA}\``);
    // RO-02: nace `pendiente` con «—» y pasa a `aplicada` con su fecha cuando se corre en producción.
    expect(["pendiente", "aplicada"], "estado del registro").toContain(estado);
    if (estado === "pendiente") expect(desde).toBe("—");
    else expect(desde, "fecha de aplicación").toMatch(/^\d{1,2}-[a-z]{3}-\d{4}$/);

    // gemelo de presencia: el registro sí trae las filas de las migraciones aplicadas
    expect(registro).toContain("`supabase/migrations/20261216120000_lead_por_email.sql` | aplicada");
  });
});
