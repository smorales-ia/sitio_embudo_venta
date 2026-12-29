import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// RF-57 · la tabla de publicaciones, su carga en Supabase y la función de purga se prueban por su texto: la migración
// no se aplica en ninguna base.
const RAIZ = new URL("../../", import.meta.url);
const RUTA = "supabase/migrations/20261229120000_publicaciones_carga_y_purga.sql";
const ANTERIORES = [
  "supabase/migrations/20261128200000_leads.sql",
  "supabase/migrations/20261214120000_embudo_escritura.sql",
  "supabase/migrations/20261216120000_lead_por_email.sql",
  "supabase/migrations/20261221120000_crm_negocio_id.sql",
  "supabase/migrations/20261221120000_lead_correo_por_email.sql",
];

function leer(ruta: string): string {
  try {
    return readFileSync(new URL(ruta, RAIZ), "utf8").replace(/\r\n/g, "\n");
  } catch {
    return ""; // aún no existe: cada criterio falla por su aserción, no por un error de lectura
  }
}
const normalizar = (t: string) => t.toLowerCase().replace(/\s+/g, " ");

const documento = leer("docs/embudo-escritura/publicaciones.md");
const diseno = leer("docs/embudo-escritura/01-diseno-construccion.md");
const registro = leer("docs/brain/migraciones-aplicadas.md");
const migracion = leer(RUTA);
const sql = normalizar(migracion);

type Fila = {
  numero: string;
  red: string;
  video: string;
  texto: string;
  utmContent: string;
  enlaces: string[];
};

/** Las filas de la tabla de §1: `| <n> | red | video | texto | utm_source | utm_content | enlace | cuándo |`. */
const filas: Fila[] = documento
  .split("\n")
  .filter((linea) => /^\| \d+ \|/.test(linea))
  .map((linea) => {
    const c = linea
      .split("|")
      .slice(1, -1)
      .map((celda) => celda.trim());
    return {
      numero: c[0] ?? "",
      red: c[1] ?? "",
      video: c[2] ?? "",
      texto: c[3] ?? "",
      utmContent: c[5] ?? "",
      enlaces: [...(c[6] ?? "").matchAll(/`([^`]+)`/g)].map((m) => m[1] ?? ""),
    };
  });

const RED_DE: Record<string, string> = { linkedin: "linkedin", ig_dm: "instagram", fb_dm: "facebook" };
const origen = (enlace: string) =>
  new URLSearchParams(enlace.slice(enlace.indexOf("?") + 1)).get("utm_source") ?? "";

const PARES = [
  "linkedin·e01",
  "instagram·e01",
  "facebook·e01",
  "linkedin·v2",
  "linkedin·e02",
  "instagram·e02",
  "facebook·e02",
  "linkedin·e03",
  "instagram·e03",
  "facebook·e03",
];

const VIDEOS: Record<string, string> = {
  "V1 e01": "v1-publicidad-e01.mp4",
  "V1 e02": "v1-publicidad-e02.mp4",
  "V1 e03": "v1-publicidad-e03.mp4",
  V2: "v2-como-funciona.mp4",
};

describe("publicaciones de la oferta escritura", () => {
  it("RF-57 · C1 · cada enlace de la tabla es completo, en iapro.cl y con sus cuatro UTM", () => {
    expect(filas.map((f) => f.numero)).toEqual(["1", "2", "3", "4", "5", "6", "7", "8"]);
    for (const fila of filas) {
      const donde = `fila ${fila.numero}`;
      expect(fila.enlaces.length, `${donde}: al menos un enlace`).toBeGreaterThan(0);
      for (const enlace of fila.enlaces) {
        expect(enlace.startsWith("https://iapro.cl/escritura?"), `${donde}: ${enlace}`).toBe(true);
        const params = new URL(enlace).searchParams;
        expect([...params.keys()].sort(), `${donde}: parámetros`).toEqual([
          "utm_campaign",
          "utm_content",
          "utm_medium",
          "utm_source",
        ]);
        expect(params.get("utm_medium"), donde).toBe("social");
        expect(params.get("utm_campaign"), donde).toBe("escritura");
        expect(params.get("utm_content"), donde).toBe(fila.utmContent);
      }
    }

    const origenes = (numero: string) =>
      (filas.find((f) => f.numero === numero)?.enlaces ?? []).map(origen).sort();
    for (const numero of ["1", "4", "5", "7"]) {
      expect(filas.find((f) => f.numero === numero)?.red, `fila ${numero}`).toBe("linkedin");
      expect(origenes(numero), `fila ${numero}`).toContain("linkedin");
    }
    expect(origenes("2"), "fila 2").toContain("ig_dm");
    expect(origenes("3"), "fila 3").toContain("fb_dm");
    expect(origenes("6"), "fila 6").toEqual(["fb_dm", "ig_dm"]);
    expect(origenes("8"), "fila 8").toEqual(["fb_dm", "ig_dm"]);
  });

  it("RF-57 · C2 · ningún utm_content se repite en una red", () => {
    const pares = filas.flatMap((fila) =>
      fila.enlaces.map((enlace) => {
        const params = new URLSearchParams(enlace.slice(enlace.indexOf("?") + 1));
        return `${RED_DE[params.get("utm_source") ?? ""]}·${params.get("utm_content")}`;
      }),
    );
    expect([...pares].sort()).toEqual([...PARES].sort());
    expect(new Set(pares).size).toBe(pares.length);
  });

  it("RF-57 · C3 · el dominio es iapro.cl y no queda ningún enlace abreviado", () => {
    expect(documento).not.toContain("railway.app");
    expect(documento).not.toContain("…&utm_");
    const cabecera = documento
      .split("\n")
      .filter((linea) => linea.startsWith(">"))
      .join("\n");
    expect(cabecera).toContain("https://iapro.cl");
  });

  it("RF-57 · C4 · la sección 2 dice que solo se responde al comentario con ESCRITURA", () => {
    const desde = documento.indexOf("## 2. Palabra clave y respuesta");
    const hasta = documento.indexOf("\n## 3.", desde);
    expect(desde, "la sección 2 existe").toBeGreaterThanOrEqual(0);
    expect(hasta, "la sección 3 la cierra").toBeGreaterThan(desde);
    // Los saltos de línea del Markdown no cuentan.
    const seccion = documento.slice(desde, hasta).replace(/\s+/g, " ");
    for (const trozo of [
      "**ESCRITURA**",
      "sin distinguir mayúsculas, tildes ni signos",
      "no recibe nada",
      "`interacciones`",
      "mensajes directos",
      "no llevan palabra clave",
    ]) {
      expect(seccion, trozo).toContain(trozo);
    }
    expect(seccion).not.toContain("cualquier comentario con texto");
  });

  it("RF-57 · C5 · el guion de 12.9 sigue con sus tres variantes", () => {
    const desde = diseno.indexOf("### 12.9 Guion del video de publicidad");
    const hasta = diseno.indexOf("\n## 13.", desde);
    expect(desde, "§12.9 existe").toBeGreaterThanOrEqual(0);
    expect(hasta, "§13 lo cierra").toBeGreaterThan(desde);
    const tramo = diseno.slice(desde, hasta);
    for (const trozo of [
      "45 a 60 s",
      "`e01`",
      "`e02`",
      "`e03`",
      "Comenta ESCRITURA y te mando el enlace.",
    ]) {
      expect(tramo, trozo).toContain(trozo);
    }
    expect(tramo.split("\n").some((l) => l.startsWith("| 0–3 |"))).toBe(true);
  });

  it("RF-57 · C6 · la migración carga las 10 publicaciones como borrador y sin duplicar", () => {
    for (const trozo of [
      "insert into public.publicaciones (red, video, texto, utm_content, enlace)",
      "as v (red, video, texto, utm_content, enlace)",
      "where not exists (select 1 from public.publicaciones p where p.red = v.red and p.utm_content = v.utm_content)",
    ]) {
      expect(sql, trozo).toContain(trozo);
    }
    expect(sql).not.toContain("programada_para");
    expect(sql).not.toContain("'programada'");

    const lineas = migracion.split("\n");
    for (const par of PARES) {
      const [red = "", utmContent = ""] = par.split("·");
      const fila = filas.find(
        (f) => f.utmContent === utmContent && f.red.split(",").some((r) => r.trim() === red),
      );
      expect(fila, `fila de ${par} en la tabla`).toBeDefined();
      const conTexto = fila?.texto === "igual al 2" ? filas.find((f) => f.numero === "2") : fila;
      const texto = /«([^»]+)»/.exec(conTexto?.texto ?? "")?.[1];
      expect(texto, `texto de ${par}`).toBeDefined();
      const enlace = fila?.enlaces.find((e) => RED_DE[origen(e)] === red);
      expect(enlace, `enlace de ${par} en la tabla`).toBeDefined();
      const video = VIDEOS[fila?.video ?? ""];
      expect(video, `video de ${par}`).toBeDefined();

      const tupla = `('${red}', '${video}', '${texto}', '${utmContent}', '${enlace}')`;
      expect(
        lineas.some((l) => l.includes(tupla)),
        `tupla de ${par} en una sola línea: ${tupla}`,
      ).toBe(true);
    }
    expect(lineas.filter((l) => /^\s*\('(instagram|facebook|linkedin)'/.test(l))).toHaveLength(10);
  });

  it("RF-57 · C7 · interacciones_purgar borra lo de más de 90 días y solo la ejecuta service_role", () => {
    for (const trozo of [
      "create or replace function public.interacciones_purgar()",
      "returns integer",
      "set search_path = ''",
      "delete from public.interacciones",
      "creado_en < now() - interval '90 days'",
      "revoke execute on function public.interacciones_purgar() from public, anon, authenticated",
      "grant execute on function public.interacciones_purgar() to service_role",
      "grant delete on public.interacciones to service_role",
    ]) {
      expect(sql, trozo).toContain(trozo);
    }
  });

  it("RF-57 · C8 · la migración no cambia tablas ni migraciones anteriores", () => {
    // Gemelo de presencia de las ausencias: la migración existe y define la función.
    expect(sql).toContain("create or replace function public.interacciones_purgar()");
    for (const prohibido of [
      "security definer",
      "create policy",
      "alter table",
      "drop ",
      "truncate",
      "update public.",
      "disable row level security",
    ]) {
      expect(sql, prohibido).not.toContain(prohibido);
    }
    expect(sql.split("delete from")).toHaveLength(2);

    let cambiadas: string[] | null = null;
    try {
      cambiadas = execFileSync(
        "git",
        ["diff", "--name-only", "origin/dev...HEAD", "--", "supabase/migrations", ":(exclude).fabrica"],
        { cwd: RAIZ, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] },
      )
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean);
    } catch {
      cambiadas = null;
    }
    if (cambiadas !== null) {
      for (const anterior of ANTERIORES) expect(cambiadas).not.toContain(anterior);
      // «Solo esta» vale en la rama que la agrega; una vez en `dev`, una tarea posterior puede sumar otras.
      if (cambiadas.includes(RUTA)) expect(cambiadas).toEqual([RUTA]);
    }
  });

  it("RF-57 · C9 · la migración nueva está en el registro", () => {
    const fila = registro.split("\n").find((l) => l.includes(`\`${RUTA}\``));
    expect(fila, "fila de la migración en el registro").toBeDefined();
    const [ruta, estado, desde] = (fila ?? "")
      .split("|")
      .map((c) => c.trim())
      .filter(Boolean);
    expect(ruta).toBe(`\`${RUTA}\``);
    expect(["pendiente", "aplicada"], "estado del registro").toContain(estado);
    if (estado === "pendiente") expect(desde).toBe("—");
    else expect(desde, "fecha de aplicación").toMatch(/^\d{1,2}-[a-z]{3}-\d{4}$/);

    for (const anterior of ANTERIORES) {
      expect(registro, anterior).toContain(`| \`${anterior}\` | aplicada |`);
    }
  });
});
