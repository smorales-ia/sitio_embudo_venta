import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

/**
 * Guardián del fin de línea (#148): con `core.autocrlf=true` los archivos llegan en CRLF al disco, así que todo test
 * que lee texto tiene que cambiar `\r\n` por `\n` antes de compararlo.
 */

const RAIZ = fileURLToPath(new URL("../../", import.meta.url));

// El nombre va por partes: este archivo también entra al barrido y sus textos inventados no son lecturas reales.
const LECTOR = "readFile" + "Sync";

/** Posición siguiente al paréntesis que cierra la llamada; los paréntesis dentro de comillas no cuentan. */
function finDeLlamada(fuente: string, desde: number): number {
  let abiertos = 1;
  let comilla = "";
  let i = desde;
  for (; i < fuente.length && abiertos > 0; i++) {
    const c = fuente[i];
    if (comilla) {
      if (c === "\\") i++;
      else if (c === comilla) comilla = "";
    } else if (c === '"' || c === "'" || c === "`") comilla = c;
    else if (c === "(") abiertos++;
    else if (c === ")") abiertos--;
  }
  return i;
}

const NORMALIZA = /^\s*\.replace\(\s*\/\\r\\n\/g\s*,\s*"\\n"\s*,?\s*\)/;

/** Lecturas de texto de un archivo fuente: la línea donde empieza cada una y si normaliza el fin de línea. */
function lecturasDeTexto(fuente: string): { linea: number; cumple: boolean }[] {
  return [...fuente.matchAll(new RegExp(`\\b${LECTOR}\\(`, "g"))].flatMap((m) => {
    const fin = finDeLlamada(fuente, m.index + m[0].length);
    if (!fuente.slice(m.index, fin).includes('"utf8"')) return [];
    return [{ linea: fuente.slice(0, m.index).split("\n").length, cumple: NORMALIZA.test(fuente.slice(fin)) }];
  });
}

const leer = (ruta: string) => readFileSync(join(RAIZ, ruta), "utf8").replace(/\r\n/g, "\n");

const barrido = readdirSync(join(RAIZ, "src"), { recursive: true, encoding: "utf8" })
  .map((ruta) => `src/${ruta.replaceAll("\\", "/")}`)
  .filter((ruta) => ruta.endsWith(".test.ts"))
  .sort()
  .flatMap((ruta) => lecturasDeTexto(leer(ruta)).map((l) => ({ lugar: `${ruta}:${l.linea}`, cumple: l.cumple })));

describe("fin de línea en las lecturas de los tests (#148)", () => {
  it("C1 · toda lectura de texto de un test normaliza el fin de línea", () => {
    expect(barrido.filter((l) => !l.cumple).map((l) => l.lugar)).toEqual([]);
  });

  it("C2 · el barrido encuentra las lecturas y el detector distingue", () => {
    expect(barrido.length).toBeGreaterThanOrEqual(30);

    // Las dos lecturas de sitio.test.ts partidas en varias líneas se ubican por su variable, no por un número fijo.
    const sitio = leer("src/lib/sitio.test.ts");
    const lineaDe = (declaracion: string) => {
      const posicion = sitio.indexOf(`${declaracion} = ${LECTOR}(`);
      expect(posicion).toBeGreaterThan(-1);
      return sitio.slice(0, posicion).split("\n").length;
    };
    const cumplen = barrido.filter((l) => l.cumple).map((l) => l.lugar);
    expect(cumplen).toContain("src/lib/conversion.test.ts:13");
    expect(cumplen).toContain(`src/lib/sitio.test.ts:${lineaDe("const doc")}`);
    expect(cumplen).toContain(`src/lib/sitio.test.ts:${lineaDe("const diseno")}`);

    const incumplimientos = (fuente: string) => lecturasDeTexto(fuente).filter((l) => !l.cumple).length;
    const sinNormalizar = `const a = ${LECTOR}(x, "utf8");`;
    const normalizada = `const a = ${LECTOR}(x, "utf8").replace(/\\r\\n/g, "\\n");`;
    const partida = `const a = ${LECTOR}(x, "utf8")\r\n  .replace(/\\r\\n/g, "\\n");`;
    expect(lecturasDeTexto(sinNormalizar)).toHaveLength(1);
    expect(lecturasDeTexto(normalizada)).toHaveLength(1);
    expect(lecturasDeTexto(partida)).toHaveLength(1);
    expect(incumplimientos(sinNormalizar)).toBe(1);
    expect(incumplimientos(normalizada)).toBe(0);
    expect(incumplimientos(partida)).toBe(0);
  });
});
