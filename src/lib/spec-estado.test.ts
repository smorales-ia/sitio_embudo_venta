import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { afterEach, describe, expect, it } from "vitest";

// Todo lo que se escribe va a carpetas de os.tmpdir(); la Spec del repo solo se lee (C15).

type Marcado = {
  texto: string;
  movidos: string[];
  sinMover: { id: string; motivo: string }[];
};

type Modulo = {
  filasConEstado(texto: string): { id: string }[];
  marcarConstruidos(texto: string, opciones: { leer: (ruta: string) => string | null; fecha: string }): Marcado;
  verificarCambio(entrada: { antes: string; despues: string; archivos?: string[] }): {
    ok: boolean;
    cambios: unknown[];
    errores: string[];
  };
  fechaChile(fecha: Date): string;
  shaSpec(contenido: Buffer): string;
};

const REPO = fileURLToPath(new URL("../../", import.meta.url));
const SCRIPT = join(REPO, "scripts", "brain", "spec-estado.mjs");
const SCRIPT_MAPA = join(REPO, "scripts", "brain", "spec-mapa.mjs");
const SPEC = "docs/_md/Embudo_iapro_Especificacion_v0_4_0.md";
const MAPA = "docs/brain/spec-mapa.md";
const FECHA = "31-dic-2026";
const HECHO = `construido (${FECHA})`;

const cargar = async (): Promise<Modulo> => (await import(/* @vite-ignore */ pathToFileURL(SCRIPT).href)) as Modulo;

const carpetas: string[] = [];
afterEach(() => {
  for (const carpeta of carpetas.splice(0)) rmSync(carpeta, { recursive: true, force: true });
});

function temporal(): string {
  const carpeta = mkdtempSync(join(tmpdir(), "spec-estado-"));
  carpetas.push(carpeta);
  return carpeta;
}

function escribir(raiz: string, ruta: string, contenido: string) {
  mkdirSync(dirname(join(raiz, ruta)), { recursive: true });
  writeFileSync(join(raiz, ruta), contenido, "utf8");
}

const fila = (id: string, estado: string, criterio: string, requisito = "Algo") =>
  `| ${id} | ${requisito} | ${estado} | ${criterio} |`;

/** Spec inventada: cabecera de versión, una sección y una tabla de requisitos con las filas dadas. */
const spec = (...filas: string[]) =>
  [
    "# Especificación inventada",
    "",
    "**v0.4.0**",
    "",
    "# 1. App",
    "",
    "| ID | Requisito | Estado | Criterio verificable |",
    "|---|---|---|---|",
    ...filas,
    "",
    "Texto de cierre.",
    "",
  ].join("\n");

const lineaDe = (texto: string, id: string) => texto.split("\n").findIndex((l) => l.startsWith(`| ${id} |`)) + 1;

const arbol = (archivos: Record<string, string>) => (ruta: string) => archivos[ruta] ?? null;

const CITA_A = "`src/lib/a.test.ts` («caso uno»)";
const ARCHIVO_A = 'it("caso uno", () => {});\n';
const FILA_90 = fila("RF-90", "pendiente", CITA_A);

const nodo = (args: string[], cwd: string) => spawnSync(process.execPath, args, { cwd, encoding: "utf8" });

/** Carpeta temporal con la forma de un repo: configuración, Spec, prueba citada y docs/brain. */
function repoInventado(textoSpec: string): string {
  const raiz = temporal();
  copyFileSync(join(REPO, "factory.config.json"), join(raiz, "factory.config.json"));
  escribir(raiz, SPEC, textoSpec);
  escribir(raiz, "src/lib/a.test.ts", ARCHIVO_A);
  mkdirSync(join(raiz, "docs", "brain"), { recursive: true });
  return raiz;
}

describe("marcarConstruidos", () => {
  it("C1 · mueve a construido la pendiente con su prueba en el árbol", async () => {
    const { marcarConstruidos } = await cargar();
    const texto = spec(FILA_90);

    const r = marcarConstruidos(texto, { leer: arbol({ "src/lib/a.test.ts": ARCHIVO_A }), fecha: FECHA });

    expect(r.movidos).toEqual(["RF-90"]);
    expect(r.texto).toBe(spec(fila("RF-90", HECHO, CITA_A)));
    expect(r.texto.split("\n")).toHaveLength(texto.split("\n").length);
  });

  it("C2 · sin el archivo de prueba la fila sigue pendiente", async () => {
    const { marcarConstruidos } = await cargar();
    const f91 = fila("RF-91", "pendiente", "`src/lib/no-existe.test.ts`");

    const r = marcarConstruidos(spec(FILA_90, f91), {
      leer: arbol({ "src/lib/a.test.ts": ARCHIVO_A }),
      fecha: FECHA,
    });

    expect(r.movidos).toEqual(["RF-90"]);
    expect(r.texto).toBe(spec(fila("RF-90", HECHO, CITA_A), f91));
    expect(r.sinMover).toHaveLength(1);
    expect(r.sinMover[0].id).toBe("RF-91");
    expect(r.sinMover[0].motivo).toContain("src/lib/no-existe.test.ts");
  });

  it("C3 · un nombre de prueba que falta deja la fila pendiente", async () => {
    const { marcarConstruidos } = await cargar();
    const f92 = fila("RF-92", "pendiente", "`src/lib/a.test.ts` («caso uno», «caso dos»)");

    const r = marcarConstruidos(spec(FILA_90, f92), {
      leer: arbol({ "src/lib/a.test.ts": ARCHIVO_A }),
      fecha: FECHA,
    });

    expect(r.movidos).toEqual(["RF-90"]);
    expect(r.texto).toBe(spec(fila("RF-90", HECHO, CITA_A), f92));
    expect(r.sinMover.map((s) => s.id)).toEqual(["RF-92"]);
    expect(r.sinMover[0].motivo).toContain("caso dos");
  });

  it("C4 · archivo citado sin nombres: mueve solo si el archivo nombra el ID", async () => {
    const { marcarConstruidos } = await cargar();
    const cita = "`src/lib/b.test.ts`";
    const texto = spec(fila("RN-90", "pendiente", cita));

    const conId = marcarConstruidos(texto, {
      leer: arbol({ "src/lib/b.test.ts": 'describe("RN-90 · regla", () => {});\n' }),
      fecha: FECHA,
    });
    expect(conId.movidos).toEqual(["RN-90"]);
    expect(conId.texto).toBe(spec(fila("RN-90", HECHO, cita)));

    const conOtro = marcarConstruidos(texto, {
      leer: arbol({ "src/lib/b.test.ts": 'describe("RN-901 · otra regla", () => {});\n' }),
      fecha: FECHA,
    });
    expect(conOtro.movidos).toEqual([]);
    expect(conOtro.texto).toBe(texto);
    expect(conOtro.sinMover.map((s) => s.id)).toEqual(["RN-90"]);
  });

  it("C5 · un criterio sin prueba citada no se mueve", async () => {
    const { marcarConstruidos } = await cargar();
    const f93 = fila("RF-93", "pendiente", "Con el enlace vacío no carga el widget");

    const r = marcarConstruidos(spec(FILA_90, f93), {
      leer: arbol({ "src/lib/a.test.ts": ARCHIVO_A }),
      fecha: FECHA,
    });

    expect(r.movidos).toEqual(["RF-90"]);
    expect(r.texto).toBe(spec(fila("RF-90", HECHO, CITA_A), f93));
    expect(r.sinMover.map((s) => s.id)).toEqual(["RF-93"]);
    expect(r.sinMover[0].motivo).toContain("sin prueba citada");
  });

  it("C6 · no toca construidas, retiradas ni la tabla de TBD", async () => {
    const { marcarConstruidos } = await cargar();
    const cita = "`src/lib/c.test.ts`";
    const leer = arbol({ "src/lib/c.test.ts": "RF-94 RF-95 TBD-90\n" });
    const tbd = [
      "| ID | Pendiente | Estado | Criterio de cierre |",
      "|---|---|---|---|",
      `| TBD-90 | Algo por decidir | pendiente | ${cita} |`,
      "",
    ].join("\n");
    const conEstado94 = (estado: string) =>
      spec(fila("RF-94", estado, cita), fila("RF-95", "retirada (26-nov-2026)", cita)) + tbd;
    const texto = conEstado94("construido");

    const r = marcarConstruidos(texto, { leer, fecha: FECHA });

    expect(r.texto).toBe(texto);
    expect(r.movidos).toEqual([]);

    // Gemelo de presencia: la misma Spec con RF-94 pendiente sí se mueve, y solo ella.
    const gemelo = marcarConstruidos(conEstado94("pendiente"), { leer, fecha: FECHA });
    expect(gemelo.movidos).toEqual(["RF-94"]);
    expect(gemelo.texto).toBe(conEstado94(HECHO));
  });
});

describe("verificarCambio", () => {
  const F94 = fila("RF-94", "construido", "`src/lib/c.test.ts`");
  const ANTES = spec(FILA_90, F94);
  const VALIDO = spec(fila("RF-90", HECHO, CITA_A), F94);
  const OTRA_COLUMNA = spec(fila("RF-90", HECHO, CITA_A, "Otra cosa"), F94);

  it("C7 · solo la columna Estado: pasa", async () => {
    const { verificarCambio } = await cargar();

    const r = verificarCambio({ antes: ANTES, despues: VALIDO });

    expect(r.errores).toEqual([]);
    expect(r.ok).toBe(true);
    expect(r.cambios).toHaveLength(1);
    expect(JSON.stringify(r.cambios)).toContain("RF-90");
  });

  it("C8 · otra columna de la fila: falla y dice cuál", async () => {
    const { verificarCambio } = await cargar();
    const n = lineaDe(ANTES, "RF-90");

    const r = verificarCambio({ antes: ANTES, despues: OTRA_COLUMNA });

    expect(r.ok).toBe(false);
    const error = r.errores.find((e) => e.includes("«Requisito»"));
    expect(error).toMatch(new RegExp(`línea ${n}\\b`));
    expect(error).toContain("RF-90");
  });

  it("C9 · fuera de la tabla, líneas de más o un estado al revés: falla", async () => {
    const { verificarCambio } = await cargar();

    // (a) cambia el título
    const titulo = verificarCambio({
      antes: ANTES,
      despues: VALIDO.replace("# Especificación inventada", "# Especificación cambiada"),
    });
    expect(titulo.ok).toBe(false);
    const errorTitulo = titulo.errores.find((e) => e.includes("fuera de la columna «Estado»"));
    expect(errorTitulo).toMatch(/línea 1\b/);

    // (b) agrega líneas (sin fin de línea final, para que el recuento no sea ambiguo)
    const antes = ANTES.trimEnd();
    const despues = `${antes}\nLínea agregada.\nOtra más.\nY otra.`;
    const deMas = verificarCambio({ antes, despues });
    expect(deMas.ok).toBe(false);
    const nAntes = antes.split("\n").length;
    const nDespues = despues.split("\n").length;
    expect(
      deMas.errores.some(
        (e) => new RegExp(`\\b${nAntes}\\b`).test(e) && new RegExp(`\\b${nDespues}\\b`).test(e),
      ),
    ).toBe(true);

    // (c) construido vuelve a pendiente
    const alReves = verificarCambio({
      antes: ANTES,
      despues: spec(FILA_90, fila("RF-94", "pendiente", "`src/lib/c.test.ts`")),
    });
    expect(alReves.ok).toBe(false);
    expect(
      alReves.errores.some((e) => e.includes("RF-94") && e.includes("construido") && e.includes("pendiente")),
    ).toBe(true);
  });

  it("C10 · el paso solo puede tocar la Spec y su mapa", async () => {
    const { verificarCambio } = await cargar();

    const conOtro = verificarCambio({ antes: ANTES, despues: VALIDO, archivos: [SPEC, MAPA, "src/lib/x.ts"] });
    expect(conOtro.ok).toBe(false);
    expect(conOtro.errores.some((e) => e.includes("src/lib/x.ts"))).toBe(true);

    const soloDos = verificarCambio({ antes: ANTES, despues: VALIDO, archivos: [SPEC, MAPA] });
    expect(soloDos.errores).toEqual([]);
    expect(soloDos.ok).toBe(true);
  });

  it("C10 · con --base, la Spec de antes y los archivos cambiados salen de git", () => {
    const raiz = repoInventado(ANTES);
    escribir(raiz, "src/lib/x.ts", "export const x = 1;\n");
    const git = (...args: string[]) =>
      execFileSync(
        "git",
        ["-c", "user.name=prueba", "-c", "user.email=prueba@example.com", "-c", "commit.gpgsign=false", ...args],
        { cwd: raiz, stdio: "pipe" },
      );
    git("init", "-q");
    git("add", "-A");
    git("commit", "-q", "--no-verify", "-m", "base");
    escribir(raiz, SPEC, VALIDO);

    const bien = nodo([SCRIPT, "verificar", "--base", "HEAD"], raiz);
    expect(bien.stderr).toBe("");
    expect(bien.status).toBe(0);

    escribir(raiz, "src/lib/x.ts", "export const x = 2;\n");
    const mal = nodo([SCRIPT, "verificar", "--base", "HEAD"], raiz);
    expect(mal.stderr).toContain("src/lib/x.ts");
    expect(mal.status).toBe(1);
  });

  it("C11 · verificar por línea de comandos: 1 con el mensaje, 0 si solo cambia Estado", () => {
    const raiz = temporal();
    escribir(raiz, "antes.md", ANTES);
    escribir(raiz, "mal.md", OTRA_COLUMNA);
    escribir(raiz, "bien.md", VALIDO);
    const verificar = (despues: string) =>
      nodo([SCRIPT, "verificar", "--antes", join(raiz, "antes.md"), "--despues", join(raiz, despues)], REPO);

    const mal = verificar("mal.md");
    expect(mal.stderr).toContain("RF-90");
    expect(mal.stderr).toContain("«Requisito»");
    expect(mal.status).toBe(1);

    const bien = verificar("bien.md");
    expect(bien.stderr).toBe("");
    expect(bien.status).toBe(0);
  });
});

describe("marcar y el mapa de la Spec", () => {
  it("C12 · marcar y regenerar el mapa deja spec:check en verde", () => {
    const f91 = fila("RF-91", "pendiente", "`src/lib/no-existe.test.ts`");
    const raiz = repoInventado(spec(FILA_90, f91));

    const marcar = nodo([SCRIPT, "marcar", "--root", raiz, "--fecha", FECHA], REPO);
    expect(marcar.stderr).toBe("");
    expect(marcar.status).toBe(0);
    expect(marcar.stdout).toContain("RF-90");
    expect(marcar.stdout).toContain("RF-91");
    expect(marcar.stdout).toContain("src/lib/no-existe.test.ts");
    expect(readFileSync(join(raiz, SPEC), "utf8")).toBe(spec(fila("RF-90", HECHO, CITA_A), f91));

    const mapa = nodo([SCRIPT_MAPA, "--root", raiz], REPO);
    expect(mapa.status).toBe(0);
    const check = nodo([SCRIPT_MAPA, "--root", raiz, "--check"], REPO);
    expect(check.stderr).toBe("");
    expect(check.status).toBe(0);
  });

  it("C13 · el sha del mapa no depende del fin de línea", async () => {
    const lf = spec(FILA_90);
    const crlf = lf.replace(/\n/g, "\r\n");
    const lineaSha = (texto: string) => {
      const raiz = repoInventado(texto);
      const r = nodo([SCRIPT_MAPA, "--root", raiz], REPO);
      expect(r.status).toBe(0);
      return readFileSync(join(raiz, MAPA), "utf8")
        .split("\n")
        .find((l) => l.startsWith("- **sha256:**"));
    };
    const shaLf = createHash("sha256").update(lf, "utf8").digest("hex");
    const esperada = `- **sha256:** \`${shaLf.slice(0, 16)}\``;

    expect(lineaSha(lf)).toBe(esperada);
    expect(lineaSha(crlf)).toBe(esperada);

    const { shaSpec } = await cargar();
    expect(shaSpec(Buffer.from(crlf, "utf8"))).toBe(shaSpec(Buffer.from(lf, "utf8")));
    expect(shaSpec(Buffer.from(lf, "utf8"))).toBe(shaLf);
  });

  it("C14 · la fecha va en hora de Chile y con el formato de la Spec", async () => {
    const { fechaChile } = await cargar();

    expect(fechaChile(new Date("2027-01-01T02:30:00Z"))).toBe("31-dic-2026");
    expect(fechaChile(new Date("2026-07-15T12:00:00Z"))).toBe("15-jul-2026");
    expect(fechaChile(new Date("2026-09-05T12:00:00Z"))).toBe("05-sep-2026");

    // Sin --fecha, la celda lleva la fecha del momento (dos lecturas por si cambia el día en medio).
    const raiz = repoInventado(spec(FILA_90));
    const antes = fechaChile(new Date());
    const r = nodo([SCRIPT, "marcar", "--root", raiz], REPO);
    const despues = fechaChile(new Date());
    expect(r.status).toBe(0);
    const escrita = readFileSync(join(raiz, SPEC), "utf8");
    expect([antes, despues].map((f) => spec(fila("RF-90", `construido (${f})`, CITA_A)))).toContain(escrita);
  });

  it("C15 · sobre la Spec real el resultado pasa verificar", async () => {
    const { filasConEstado, marcarConstruidos, verificarCambio } = await cargar();
    const original = readFileSync(join(REPO, SPEC), "utf8");
    const leer = (ruta: string) => {
      try {
        return readFileSync(join(REPO, ruta), "utf8");
      } catch {
        return null;
      }
    };

    const ids = filasConEstado(original).map((f) => f.id);
    expect(ids.length).toBeGreaterThan(100);
    expect(ids).toContain("RF-01");
    expect(ids).toContain("RN-01");
    expect(ids.filter((id) => id.startsWith("TBD-"))).toEqual([]);

    const { texto } = marcarConstruidos(original, { leer, fecha: FECHA });
    const r = verificarCambio({ antes: original, despues: texto });
    expect(r.errores).toEqual([]);
    expect(r.ok).toBe(true);
    expect(readFileSync(join(REPO, SPEC), "utf8")).toBe(original);
  });
});
