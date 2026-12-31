import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { empresa as datosEmpresa } from "@/config/empresa";
import {
  TOTAL_CORREOS_S2,
  armarAvisoAsistencia,
  armarCorreoS2,
  codigoCorreoS2,
  pantallaAsistencia,
} from "@/content/email-campana";
import { varianteCorreo2, type DatosCorreo } from "@/content/email-s1";
import { PROCESOS, type Proceso } from "@/lib/lead";

const DATOS: DatosCorreo = {
  nombre: "Ana",
  empresa: "Empresa Prueba",
  proceso: "documentos",
  tamano: "11-50",
  enlaceAgenda: "https://sitio-prueba.cl/agendar?t=1.abc&utm_content=s2-e2",
  enlaceBaja: "https://sitio-prueba.cl/email/baja?t=1.def",
  enlacePrivacidad: "https://sitio-prueba.cl/legal/privacidad",
};

const AVISO = {
  nombre: "Ana",
  empresa: "Empresa Prueba",
  email: "prueba@ejemplo.cl",
  proceso: "documentos" as const,
  tamano: "11-50" as const,
  hora: "lunes 4 de enero, 10:00",
  enlaceAsistio: "https://sitio-prueba.cl/cita/asistencia?t=1.si",
  enlaceNoLlego: "https://sitio-prueba.cl/cita/asistencia?t=1.no",
};

const NUMEROS = [1, 2, 3];
const PROCESOS_Y_NINGUNO: (Proceso | undefined)[] = [...PROCESOS, undefined];

/** Cómo nombra el diseño a cada proceso en sus viñetas de §6.1 y §6.3. */
const ROTULO: Record<Proceso, string> = {
  atencion: "atención",
  documentos: "documentos",
  datos: "datos",
  ventas: "ventas",
  contenido: "contenido",
  otro: "otro",
};

const ULTIMA_LINEA_AVISO = "Si no aprietas nada, no se le manda ningún correo.";

/** Sección §6 del diseño, sin citas, sin negritas, con los enlaces reducidos a su rótulo y en una sola línea. */
function disenoNormalizado(): string {
  const diseno = readFileSync(
    new URL("../../docs/campana-marketing/01-diseno-construccion.md", import.meta.url),
    "utf8",
  ).replace(/\r\n/g, "\n");
  const desde = diseno.indexOf("## 6. Los textos");
  const hasta = diseno.indexOf("## 7.", desde);
  expect(desde).toBeGreaterThan(-1);
  expect(hasta).toBeGreaterThan(desde);
  return diseno
    .slice(desde, hasta)
    .replace(/^[ \t]*>[ \t]?/gm, "")
    .replaceAll("**", "")
    .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/\s*\n\s*/g, " ");
}

/**
 * Párrafos, ítems y rótulos de botón de un correo, sin la firma ni el pie legal. Desde que `s2-e3` lleva un caso
 * propio (diseño §6.3) y no el error que venía de la S1, no se excluye ningún bloque: todo tiene que estar en §6.
 */
function textosDelCorreo(numero: number): string[] {
  const c = armarCorreoS2(numero, { ...DATOS, nombre: "{nombre}", empresa: "{empresa}" });
  const cuerpo = c.texto.split("\n\nEquipo iapro\n\n")[0] ?? "";
  const lineas = cuerpo
    .split("\n")
    .map((l) => l.replace(`: ${DATOS.enlaceAgenda}`, "").trim())
    .filter((l) => l !== "");
  return [c.asunto, c.vistaPrevia, ...lineas];
}

describe("RF-64 · textos de S2, del aviso de asistencia y de /cita/asistencia", () => {
  it("RF-64 · C1 · cada texto de email-campana.ts está tal cual en el diseño §6", () => {
    const diseno = disenoNormalizado();

    const sinNombre = { ...DATOS, nombre: "", empresa: "{empresa}" };
    const aviso = armarAvisoAsistencia({ ...AVISO, nombre: "{nombre}", empresa: "{empresa}" });
    const pantallas = Object.values(pantallaAsistencia).flatMap((caso) => [
      caso.titulo,
      caso.texto,
      ...("botones" in caso ? caso.botones : []),
    ]);
    const textos = [
      ...NUMEROS.flatMap(textosDelCorreo),
      armarCorreoS2(1, sinNombre).asunto,
      armarCorreoS2(2, sinNombre).asunto,
      aviso.asunto,
      ...pantallaAsistencia.antes.botones,
      aviso.texto.trimEnd().split("\n").at(-1) ?? "",
      ...pantallas,
    ];

    expect(pantallas).toHaveLength(12);
    expect(textos).toContain("Elegir otra hora");
    expect(textos).toContain("Elegir una hora");
    expect(textos).toContain("1. La tarea que más horas te quita hoy.");
    expect(textos).toContain(ULTIMA_LINEA_AVISO);
    for (const texto of textos) {
      expect(texto).not.toBe("");
      expect(diseno).toContain(texto);
    }
  });

  it("RF-64 · C2 · s2-e1 asistió: resumen sin botón de agenda", () => {
    const c = armarCorreoS2(1, DATOS);
    expect(c.asunto).toBe("Ana, lo que vimos hoy y por dónde partir");
    expect(c.vistaPrevia).toBe("Tu resumen en tres puntos y el siguiente paso.");
    expect(c.texto.startsWith("Hola Ana:")).toBe(true);
    expect(c.texto).toContain("lo que conversamos sobre Empresa Prueba");
    const puntos = [
      "1. La tarea que más horas te quita hoy.",
      "2. Cómo se puede hacer sin que nadie la repita a mano.",
      "3. Por cuál conviene partir, y por qué esa primero.",
    ];
    const posiciones = puntos.map((p) => c.texto.indexOf(p));
    expect(posiciones.every((p) => p > -1)).toBe(true);
    expect(posiciones).toEqual([...posiciones].sort((a, b) => a - b));
    expect(c.texto).toContain(
      "En tu caso, el primer paso es juntar 10 documentos de los que más repites: con eso ya se puede armar la plantilla.",
    );
    expect(c.texto).toContain("Si quieres avanzar, respóndeme este correo");
    expect(c.texto).toContain("Equipo iapro");
    expect(c.html).toContain("Equipo iapro");
    expect(c.texto).not.toContain(DATOS.enlaceAgenda);
    expect(c.html).not.toContain("sitio-prueba.cl/agendar");
  });

  it("RF-64 · C3 · s2-e1 lleva la frase del primer paso de cada proceso, y ninguna sin proceso", () => {
    const diseno = disenoNormalizado();
    const frases = new Set<string>();
    for (const proceso of PROCESOS) {
      const c = armarCorreoS2(1, { ...DATOS, proceso });
      const frase = c.texto.split("\n").find((l) => l.startsWith("En tu caso, el primer paso"));
      expect(frase, `falta la frase del primer paso de «${proceso}»`).toBeTruthy();
      expect(c.html).toContain("En tu caso, el primer paso");
      // Literal en la viñeta de SU proceso en §6.1: si se intercambiaran dos frases, esto falla.
      expect(diseno).toContain(`- ${ROTULO[proceso]} — «${frase}»`);
      expect(frases.has(frase ?? "")).toBe(false);
      frases.add(frase ?? "");
    }
    expect(frases.size).toBe(PROCESOS.length);

    // Sin proceso no hay dato que poner: la frase entera se borra y el correo sigue bien armado.
    const sinProceso = armarCorreoS2(1, { ...DATOS, proceso: undefined });
    expect(sinProceso.texto).not.toContain("En tu caso, el primer paso");
    expect(sinProceso.html).not.toContain("En tu caso, el primer paso");
    const bloques = sinProceso.texto.split("\n\n");
    const lista = bloques.findIndex((b) => b.includes("3. Por cuál conviene partir, y por qué esa primero."));
    expect(lista).toBeGreaterThan(-1);
    expect(bloques[lista + 1]?.startsWith("Si quieres avanzar, respóndeme")).toBe(true);
  });

  it("RF-64 · C4 · s2-e2 no asistió: reagendar con el botón", () => {
    const c = armarCorreoS2(2, DATOS);
    expect(c.asunto).toBe("Ana, ¿lo dejamos para otro día?");
    expect(c.vistaPrevia).toBe("Tu hora quedó libre. Elegir otra toma un minuto.");
    expect(c.texto).toContain("Te esperamos hoy y no alcanzaste a entrar. Pasa, no hay problema.");
    expect(c.texto).toContain("las 3 tareas de Empresa Prueba que más horas se llevan");
    expect(c.texto).toContain("Una idea mientras tanto: la tarea que más conviene automatizar");
    expect(c.texto).toContain(`Elegir otra hora: ${DATOS.enlaceAgenda}`);
    expect(c.html).toContain("<strong>Una idea mientras tanto:</strong>");
    expect(c.html).toContain('href="https://sitio-prueba.cl/agendar?t=1.abc&amp;utm_content=s2-e2"');
  });

  it("RF-64 · C5 · s2-e3 no asistió: un caso de su proceso, nunca el que ya recibió en la S1, y el último botón", () => {
    const diseno = disenoNormalizado();
    const GENERICO =
      "Un ejemplo de lo que se puede hacer: en vez de que alguien repita la misma tarea cada semana, esa parte queda hecha sola y la persona solo revisa el resultado.";
    // `contenido` y `otro` no tienen caso propio en los pilares 1 y 2; `documentos` es del pilar 2 y espera el
    // «Confirmar» de Sergio (diseño §6.3). Los tres salen con el genérico, igual que un lead sin proceso.
    const CON_GENERICO: (Proceso | undefined)[] = ["contenido", "otro", "documentos", undefined];

    for (const proceso of PROCESOS_Y_NINGUNO) {
      const c = armarCorreoS2(3, { ...DATOS, proceso });
      expect(c.asunto).toBe("Última vez que te escribo por esto");
      expect(c.vistaPrevia).toBe("Dejo tu hora disponible para otra persona.");
      expect(c.texto).toContain("No te escribo más por la reunión.");
      expect(c.texto).toContain("Te voy a seguir escribiendo de vez en cuando");
      expect(c.texto).toContain(`Elegir una hora: ${DATOS.enlaceAgenda}`);
      expect(c.html).toContain('href="https://sitio-prueba.cl/agendar?t=1.abc&amp;utm_content=s2-e2"');

      const caso = c.texto.split("\n").find((l) => l.startsWith("Un ejemplo de lo que se puede hacer:"));
      expect(caso, `falta el caso de «${proceso ?? "sin proceso"}»`).toBeTruthy();
      if (CON_GENERICO.includes(proceso)) expect(caso).toBe(GENERICO);
      else expect(caso).not.toBe(GENERICO);
    }

    // Cada caso está literal en la viñeta de SU proceso en §6.3, con el guion y el pilar que le tocan: si se
    // intercambiaran dos casos, o se cambiara el pilar de uno, esto falla.
    const GUION: Partial<Record<Proceso, string>> = { atencion: "v08", datos: "v03", ventas: "v10" };
    for (const [proceso, guion] of Object.entries(GUION) as [Proceso, string][]) {
      const caso = armarCorreoS2(3, { ...DATOS, proceso })
        .texto.split("\n")
        .find((l) => l.startsWith("Un ejemplo de lo que se puede hacer:"));
      expect(diseno).toContain(`- ${ROTULO[proceso]} (${guion}, pilar 1) — «${caso}»`);
    }
    expect(diseno).toContain(GENERICO); // el genérico también está escrito literal en §6.3

    // El caso del pilar 2 (v16, un cliente real) está en el diseño pero NO sale hasta que Sergio lo confirme.
    expect(diseno).toContain("- documentos (v16, pilar 2, Confirmar) — «Antes, en una notaría");
    expect(armarCorreoS2(3, { ...DATOS, proceso: "documentos" }).texto).not.toContain("en una notaría");

    // Ningún texto de s2-e3 reusa un bloque del correo 2 de la S1, de ningún proceso (el motivo del cambio).
    const bloquesS1 = PROCESOS_Y_NINGUNO.map((p) => varianteCorreo2(p).bloque);
    for (const proceso of PROCESOS_Y_NINGUNO) {
      const c = armarCorreoS2(3, { ...DATOS, proceso });
      for (const bloque of bloquesS1) expect(c.texto).not.toContain(bloque);
    }
  });

  it("RF-64 · C6 · sin nombre ni empresa los textos siguen bien escritos", () => {
    const sin = { ...DATOS, nombre: "", empresa: "" };
    expect(armarCorreoS2(1, sin).asunto).toBe("Lo que vimos hoy y por dónde partir");
    expect(armarCorreoS2(2, sin).asunto).toBe("¿Lo dejamos para otro día?");
    expect(armarCorreoS2(1, sin).texto).toContain("sobre tu empresa,");
    expect(armarCorreoS2(2, sin).texto).toContain("las 3 tareas de tu empresa");
    for (const n of NUMEROS) {
      const c = armarCorreoS2(n, sin);
      expect(c.texto.startsWith("Hola:")).toBe(true);
      expect(c.texto).not.toContain("de  ");
      expect(c.texto).not.toContain("sobre ,");
      expect(c.texto).not.toContain("sobre  ");
    }
  });

  it("RF-64 · C7 · los tres correos llevan el pie legal con la baja", () => {
    for (const n of NUMEROS) {
      const c = armarCorreoS2(n, DATOS);
      expect(c.texto).toContain(DATOS.enlaceBaja);
      expect(c.texto).toContain(DATOS.enlacePrivacidad);
      expect(c.texto).toContain(datosEmpresa.razonSocial);
      expect(c.html).toContain("date de baja con un clic");
    }
  });

  it("RF-64 · C8 · escapa lo que viene del lead en el HTML", () => {
    const hostil = { nombre: '<img src=x onerror="alert(1)">', empresa: "<b>Hack</b>" };
    const correos = NUMEROS.map((n) => armarCorreoS2(n, { ...DATOS, ...hostil }));
    const aviso = armarAvisoAsistencia({ ...AVISO, ...hostil });
    for (const { html } of [...correos, aviso]) {
      expect(html).not.toContain("<img src=x");
      expect(html).not.toContain("<b>Hack</b>");
      // Presencia: el nombre sí llega, escapado (saludo de los correos y datos del aviso).
      expect(html).toContain("&lt;img src=x");
    }
    // s2-e3 no nombra la empresa en el diseño §6.3: la empresa escapada solo se exige donde va escrita.
    for (const { html } of [correos[0]!, correos[1]!, aviso]) {
      expect(html).toContain("&lt;b&gt;Hack&lt;/b&gt;");
    }
  });

  it("RF-64 · C9 · sin exclamaciones ni marcadores, y solo tres correos", () => {
    for (const proceso of PROCESOS_Y_NINGUNO) {
      for (const nombre of ["Ana", ""]) {
        for (const empresa of ["Empresa Prueba", ""]) {
          const armados = [
            ...NUMEROS.map((n) => {
              const c = armarCorreoS2(n, { ...DATOS, proceso, nombre, empresa });
              return `${c.asunto}\n${c.vistaPrevia}\n${c.texto}`;
            }),
            ...[armarAvisoAsistencia({ ...AVISO, proceso, nombre, empresa })].map((a) => `${a.asunto}\n${a.texto}`),
          ];
          for (const todo of armados) {
            expect(todo).not.toMatch(/[!¡{}]|\[DATO REAL|\[Variante/);
          }
        }
      }
    }
    expect(NUMEROS.map((n) => codigoCorreoS2(n))).toEqual(["s2-e1", "s2-e2", "s2-e3"]);
    expect(TOTAL_CORREOS_S2).toBe(3);
    expect(() => armarCorreoS2(4, DATOS)).toThrow();
  });

  it("RF-64 · C10 · el aviso de asistencia lleva los datos, los dos botones y no lleva baja", () => {
    const a = armarAvisoAsistencia(AVISO);
    expect(a.asunto).toBe("¿Asistió Ana de Empresa Prueba?");
    for (const linea of [
      "Nombre: Ana",
      "Empresa: Empresa Prueba",
      "Email: prueba@ejemplo.cl",
      "Proceso principal: Cotizaciones, contratos o documentos",
      "Tamaño: 11 a 50",
      "Hora de la cita: lunes 4 de enero, 10:00",
      `Sí, asistió: ${AVISO.enlaceAsistio}`,
      `No llegó: ${AVISO.enlaceNoLlego}`,
    ]) {
      expect(a.texto).toContain(linea);
    }
    expect(a.texto.trimEnd().split("\n").at(-1)).toBe(ULTIMA_LINEA_AVISO);
    expect(a.html).toContain(`href="${AVISO.enlaceAsistio}"`);
    expect(a.html).toContain(`href="${AVISO.enlaceNoLlego}"`);
    expect(a.html).toContain(ULTIMA_LINEA_AVISO);
    for (const contenido of [a.texto, a.html]) {
      expect(contenido).not.toContain("date de baja");
      expect(contenido).not.toContain("Recibes este correo porque");
      expect(contenido).not.toContain("/email/baja");
    }
    expect(armarAvisoAsistencia({ ...AVISO, empresa: "" }).asunto).toBe("¿Asistió Ana?");
  });

  it("RF-64 · C11 · las pantallas de /cita/asistencia y los botones comparten el texto", () => {
    expect(Object.keys(pantallaAsistencia).sort()).toEqual(["antes", "asistio", "invalido", "noLlego", "yaMarcada"]);
    for (const caso of Object.values(pantallaAsistencia)) {
      expect(caso.titulo.length).toBeGreaterThan(0);
      expect(caso.texto.length).toBeGreaterThan(0);
    }
    expect(pantallaAsistencia.antes.titulo).toBe("¿Asistió a la reunión?");
    expect(pantallaAsistencia.yaMarcada.titulo).toBe("Ya estaba marcada");
    expect(pantallaAsistencia.invalido.titulo).toBe("Este enlace ya no sirve");
    expect(pantallaAsistencia.antes.botones).toEqual(["Sí, asistió", "No llegó"]);

    // Mismo arreglo: si cambia el de la pantalla, cambian los botones del aviso. Se restaura al terminar.
    const botones = pantallaAsistencia.antes.botones as unknown as string[];
    const originales = [...botones];
    try {
      botones[0] = "Botón uno";
      botones[1] = "Botón dos";
      const a = armarAvisoAsistencia(AVISO);
      expect(a.texto).toContain(`Botón uno: ${AVISO.enlaceAsistio}`);
      expect(a.texto).toContain(`Botón dos: ${AVISO.enlaceNoLlego}`);
    } finally {
      botones.splice(0, botones.length, ...originales);
    }
  });
});
