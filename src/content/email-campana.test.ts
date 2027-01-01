import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { empresa as datosEmpresa } from "@/config/empresa";
import {
  CATALOGO_S3,
  TOTAL_CORREOS_S2,
  armarAvisoAsistencia,
  armarCorreoBoletin,
  armarCorreoS2,
  codigoBoletin,
  armarInvitacionS3,
  armarQuincenalS3,
  codigoCorreoS2,
  contenidoS3,
  pantallaAsistencia,
  type CasoS3,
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

describe("RN-27 · textos de S3 y banco de casos", () => {
  const PRUEBA = { asunto: "Asunto de prueba", caso: "Caso de prueba.", idea: "Idea de prueba." };
  const PIE_QUINCENAL =
    "Recibes esto porque pediste ideas y casos de automatización. Te das de baja en un clic abajo.";
  const IDEA_GENERICA =
    "la tarea que más conviene automatizar casi nunca es la más difícil, es la que se repite todos los días sin cambiar.";

  const caso = (id: string, confirmado = true, pilar: 1 | 2 = 1): CasoS3 => ({
    asunto: `Asunto ${id}`,
    caso: `Caso ${id}.`,
    idea: `Idea ${id}.`,
    pilar,
    confirmado,
  });
  const catalogo = (entradas: Partial<Record<Proceso, CasoS3[]>>): Record<Proceso, CasoS3[]> => ({
    atencion: [],
    documentos: [],
    datos: [],
    ventas: [],
    contenido: [],
    otro: [],
    ...entradas,
  });
  const esperado = (id: string) => ({ asunto: `Asunto ${id}`, caso: `Caso ${id}.`, idea: `Idea ${id}.` });

  /** Las posiciones de cada fragmento existen y van en ese orden. */
  function enOrden(texto: string, fragmentos: string[]) {
    let desde = 0;
    for (const fragmento of fragmentos) {
      const en = texto.indexOf(fragmento, desde);
      expect(en, `falta o está fuera de orden: «${fragmento}»`).toBeGreaterThan(-1);
      desde = en + fragmento.length;
    }
  }

  const escapado = (enlace: string) => enlace.replaceAll("&", "&amp;");

  it("RN-27 · C7 · los textos de S3 están tal cual en el diseño §6.4 y §6.5", () => {
    const diseno = disenoNormalizado();
    const invitacion = armarInvitacionS3({ ...DATOS, nombre: "{nombre}", empresa: "{empresa}" });
    const [saludo, ...parrafos] = (invitacion.texto.split("\n\nEquipo iapro\n\n")[0] ?? "")
      .split("\n")
      .map((l) => l.replace(`: ${DATOS.enlaceAgenda}`, "").trim())
      .filter((l) => l !== "");
    expect(saludo).toBe("Hola {nombre}:");
    expect(parrafos).toHaveLength(3); // dos párrafos y el botón

    const quincenal = armarQuincenalS3(PRUEBA, DATOS);
    const cierre = quincenal.texto.split("\n").find((l) => l.startsWith("Recibes esto")) ?? "";

    const delCatalogo = Object.values(CATALOGO_S3).flatMap((entradas) =>
      entradas.flatMap((e) => [e.asunto, e.caso, e.idea]),
    );
    const textos = [
      invitacion.asunto,
      armarInvitacionS3({ ...DATOS, nombre: "" }).asunto,
      invitacion.vistaPrevia,
      quincenal.vistaPrevia,
      ...parrafos,
      cierre,
      ...delCatalogo,
    ];
    for (const texto of textos) {
      expect(texto).not.toBe("");
      expect(diseno).toContain(texto);
    }
  });

  it("RN-27 · C8 · la invitación bimestral de S3", () => {
    const c = armarInvitacionS3(DATOS);
    expect(c.asunto).toBe("Ana, ¿lo vemos juntos en 30 minutos?");
    expect(c.vistaPrevia).toBe("Gratis, por videollamada, sin preparar nada.");
    expect(c.texto.startsWith("Hola Ana:")).toBe(true);
    enOrden(c.texto, [
      "Si quieres verlo aplicado a Empresa Prueba, hacemos un diagnóstico de 30 minutos por videollamada",
      "Es gratis, no tienes que preparar nada y no hay nada que firmar después.",
      `Elegir mi hora: ${DATOS.enlaceAgenda}`,
      "Equipo iapro",
      DATOS.enlaceBaja,
      DATOS.enlacePrivacidad,
      datosEmpresa.razonSocial,
    ]);
    // La invitación no lleva la línea del quincenal (supuesto S5).
    expect(c.texto).not.toContain("Recibes esto porque pediste ideas");
    expect(c.html).toContain(`href="${escapado(DATOS.enlaceAgenda)}"`);

    expect(armarInvitacionS3({ ...DATOS, nombre: "" }).asunto).toBe("¿Lo vemos juntos en 30 minutos?");
    expect(armarInvitacionS3({ ...DATOS, nombre: "" }).texto.startsWith("Hola:")).toBe(true);
    expect(armarInvitacionS3({ ...DATOS, empresa: "" }).texto).toContain("aplicado a tu empresa,");
  });

  it("RN-27 · C9 · el quincenal de S3 no lleva botón de agenda", () => {
    const c = armarQuincenalS3(PRUEBA, DATOS);
    expect(c.asunto).toBe("Asunto de prueba");
    expect(c.vistaPrevia).toBe("Un caso y una idea, en dos minutos de lectura.");
    enOrden(c.texto, [
      "Hola Ana:",
      "Caso de prueba.",
      "Idea de prueba.",
      "Equipo iapro",
      PIE_QUINCENAL,
      DATOS.enlaceBaja,
    ]);
    // El pie legal de §2.6.1 va como en todo correo de marketing.
    expect(c.texto).toContain(DATOS.enlacePrivacidad);
    expect(c.texto).toContain(datosEmpresa.razonSocial);
    // Presencia en el HTML, gemela de las ausencias de abajo.
    for (const texto of ["Caso de prueba.", "Idea de prueba.", PIE_QUINCENAL, DATOS.enlaceBaja]) {
      expect(c.html).toContain(texto);
    }
    for (const contenido of [c.texto, c.html]) {
      expect(contenido).not.toContain(DATOS.enlaceAgenda);
      expect(contenido).not.toContain(escapado(DATOS.enlaceAgenda));
      expect(contenido).not.toContain("/agendar");
      expect(contenido).not.toContain("Elegir");
    }
  });

  it("RN-27 · C10 · el caso sin confirmar no sale y la rotación vuelve a empezar", () => {
    const prueba = catalogo({ atencion: [caso("A1"), caso("A2", false), caso("A3")] });
    for (const [n, id] of ["A1", "A3", "A1", "A3"].entries()) {
      expect(contenidoS3(n, "atencion", prueba), `n = ${n}`).toMatchObject(esperado(id));
    }
    const generico = contenidoS3(0, "ventas", prueba);
    expect(generico.asunto).toBe("Una tarea repetida, resuelta");
    expect(generico.caso).toBe(varianteCorreo2(undefined).bloque);
    const c = armarQuincenalS3(generico, DATOS);
    expect(c.texto).toContain(`Una idea mientras tanto: ${IDEA_GENERICA}`);
    expect(c.html).toContain("<strong>Una idea mientras tanto:</strong>");
    expect(c.html).toContain(IDEA_GENERICA);
  });

  it("RN-27 · C7 · el banco del diseño §6.4 y CATALOGO_S3 son la misma lista", () => {
    const diseno = disenoNormalizado();
    // Las líneas del banco en el diseño: «- <proceso> · <guion> · pilar <n> — «asunto» — «el caso» — «la idea»».
    const delDiseno = [
      ...diseno.matchAll(/- (\S+) · [vb]\d\d · pilar ([12]) — «([^»]+)» — «([^»]+)» — «([^»]+)»/g),
    ].map((m) => ({ rotulo: m[1], pilar: Number(m[2]), asunto: m[3], caso: m[4], idea: m[5] }));
    const delCodigo = PROCESOS.flatMap((proceso) =>
      CATALOGO_S3[proceso].map((e) => ({
        rotulo: ROTULO[proceso],
        pilar: e.pilar as number,
        asunto: e.asunto,
        caso: e.caso,
        idea: e.idea,
      })),
    );
    // En los dos sentidos: falla tanto una entrada del código que no esté escrita en el diseño como una línea del
    // diseño que el código no tenga. Un `toContain` por texto dejaba pasar lo segundo, y también intercambiar dos
    // entradas entre procesos o cambiarle el pilar a una.
    expect(delDiseno).toEqual(delCodigo);
    // Si el catálogo se vacía, la comparación de arriba se cumple sola: este número lo delata.
    expect(delCodigo).toHaveLength(15);
    // Y si una línea del diseño queda mal formada (un id de tres dígitos, un pilar 3, un «—» perdido), la expresión de
    // arriba simplemente no la ve y la prueba pasaría igual. Acá se cuentan todas las que se presentan como entradas
    // del banco y se exige que cada una haya calzado.
    const comoEntrada = diseno.match(/- (?:atención|documentos|datos|ventas|contenido|otro) · [^·]+ · pilar /g) ?? [];
    expect(comoEntrada).toHaveLength(delDiseno.length);
    // Dos entradas con el mismo asunto pasarían la comparación si se copiaran en los dos lados a la vez.
    expect(new Set(delCodigo.map((e) => e.asunto)).size).toBe(15);
    // Ningún proceso se queda sin entrada: los seis reciben contenido del banco, no el bloque genérico.
    for (const proceso of PROCESOS) {
      expect(CATALOGO_S3[proceso].filter((e) => e.confirmado).length, proceso).toBeGreaterThan(0);
    }

    // Toda demostración va como posibilidad: contada en pasado afirma un cliente que no existe (§6.3, pilares.md).
    for (const e of PROCESOS.flatMap((proceso) => CATALOGO_S3[proceso])) {
      if (e.pilar === 1) expect(e.caso, e.asunto).toMatch(/^Un ejemplo de lo que se puede hacer: en vez de /);
    }
    // Hoy ningún caso de cliente está confirmado: v11 espera el «sí» de Sergio. Si alguien lo pone en `true` sin
    // tener esa confirmación, esta prueba falla y obliga a mirarlo.
    expect(
      PROCESOS.flatMap((proceso) => CATALOGO_S3[proceso])
        .filter((e) => e.pilar === 2)
        .map((e) => e.confirmado),
    ).toEqual([false]);
  });

  it("RN-27 · C11 · todo proceso tiene su correo quincenal", () => {
    expect(Object.keys(CATALOGO_S3).sort()).toEqual([...PROCESOS].sort());
    for (const proceso of PROCESOS_Y_NINGUNO) {
      const contenido = contenidoS3(0, proceso);
      for (const texto of [contenido.asunto, contenido.caso, contenido.idea]) {
        expect(texto, proceso ?? "sin proceso").toBeTruthy();
      }
      const c = armarQuincenalS3(contenido, { ...DATOS, proceso });
      expect(c.asunto).toBe(contenido.asunto);
      expect(c.texto).toContain(contenido.caso);
      expect(c.texto).toContain(contenido.idea);
    }
  });

  it("RN-27 · C12 · escape del HTML, sin exclamaciones ni marcadores", () => {
    const hostil = { ...DATOS, nombre: '<img src=x onerror="alert(1)">', empresa: "<b>Hack</b>" };
    const invitacion = armarInvitacionS3(hostil);
    const quincenal = armarQuincenalS3(contenidoS3(0, hostil.proceso), hostil);
    for (const { html } of [invitacion, quincenal]) {
      expect(html).not.toContain("<img src=x");
      expect(html).not.toContain("<b>Hack</b>");
      expect(html).toContain("&lt;img src=x");
    }
    expect(invitacion.html).toContain("&lt;b&gt;Hack&lt;/b&gt;");

    for (const proceso of PROCESOS_Y_NINGUNO) {
      for (const nombre of ["Ana", ""]) {
        for (const empresa of ["Empresa Prueba", ""]) {
          const d = { ...DATOS, proceso, nombre, empresa };
          for (const c of [armarInvitacionS3(d), armarQuincenalS3(contenidoS3(0, proceso), d)]) {
            expect(`${c.asunto}\n${c.vistaPrevia}\n${c.texto}`).not.toMatch(/[!¡{}]|\[DATO REAL|\[Variante/);
          }
        }
      }
    }

    // Lo de arriba arma una entrada por proceso, así que solo mira la primera de cada uno: un `[DATO REAL: …]` o un
    // signo de exclamación escrito en cualquiera de las otras le llegaría a un lead sin que nada lo detenga. Acá pasan
    // las 15, una por una, y también por el armado del correo, no solo como texto suelto.
    for (const proceso of PROCESOS) {
      for (const entrada of CATALOGO_S3[proceso]) {
        const c = armarQuincenalS3({ asunto: entrada.asunto, caso: entrada.caso, idea: entrada.idea }, DATOS);
        expect(`${entrada.asunto}\n${entrada.caso}\n${entrada.idea}`, `${proceso}: ${entrada.asunto}`).not.toMatch(
          /[!¡{}]|\[DATO REAL|\[Variante/,
        );
        expect(`${c.asunto}\n${c.vistaPrevia}\n${c.texto}`, `${proceso}: ${entrada.asunto}`).not.toMatch(
          /[!¡{}]|\[DATO REAL|\[Variante/,
        );
      }
    }
  });

  it("RN-27 · C13 · la rotación general, igual para todos", () => {
    const prueba = catalogo({
      atencion: [caso("A1"), caso("A2", false)],
      documentos: [caso("D1")],
      ventas: [caso("V1")],
    });
    for (const [n, id] of ["A1", "D1", "V1", "A1", "D1"].entries()) {
      const primera = contenidoS3(n, undefined, prueba);
      expect(primera, `n = ${n}`).toMatchObject(esperado(id));
      expect(contenidoS3(n, undefined, prueba)).toEqual(primera);
    }

    const sinConfirmados = catalogo({ atencion: [caso("A1", false)], ventas: [caso("V1", false)] });
    const generico = contenidoS3(0, "ventas", catalogo({}));
    expect(generico.asunto).toBe("Una tarea repetida, resuelta");
    for (const n of [0, 1, 2, 7]) {
      expect(contenidoS3(n, undefined, sinConfirmados), `n = ${n}`).toEqual(generico);
    }

    // Con el catálogo real, sin proceso sale lo mismo que arma C11.
    expect(contenidoS3(0, undefined, CATALOGO_S3)).toEqual(contenidoS3(0, undefined));
  });
});

describe("RF-66 · textos del boletín mensual", () => {
  const VISTA_PREVIA = "Qué se puede automatizar y qué puedes probar esta semana.";
  const LINEA_FINAL = "Recibes esto porque pediste ideas y casos de automatización. Te das de baja en un clic abajo.";
  const COMIENZO_ASUNTO = "Una idea de automatización para tu pyme · ";
  const FEBRERO = new Date("2027-02-01T13:00:00.000Z");

  const caso = (id: string, confirmado = true, pilar: 1 | 2 = 1): CasoS3 => ({
    asunto: `Asunto ${id}`,
    caso: `Caso ${id}.`,
    idea: `Idea ${id}.`,
    pilar,
    confirmado,
  });
  const catalogo = (cambios: Partial<Record<Proceso, CasoS3[]>>) => ({
    atencion: [],
    documentos: [],
    datos: [],
    ventas: [],
    contenido: [],
    otro: [],
    ...cambios,
  });

  it("RF-66 · C13 · los textos del boletín están tal cual en el diseño §6.6", () => {
    const diseno = disenoNormalizado();
    const c = armarCorreoBoletin(FEBRERO, DATOS);
    expect(c.asunto.startsWith(COMIENZO_ASUNTO)).toBe(true);
    expect(c.vistaPrevia).toBe(VISTA_PREVIA);
    expect(c.texto).toContain(LINEA_FINAL);
    for (const texto of [COMIENZO_ASUNTO.trim(), VISTA_PREVIA, LINEA_FINAL]) expect(diseno).toContain(texto);
  });

  it("RF-66 · C14 · el boletín sin botón de agenda ni oferta", () => {
    const prueba = catalogo({
      atencion: [
        { asunto: "Asunto de prueba", caso: "Caso de prueba.", idea: "Idea de prueba.", pilar: 2, confirmado: true },
      ],
    });
    const c = armarCorreoBoletin(FEBRERO, DATOS, prueba);

    expect(c.asunto).toBe("Una idea de automatización para tu pyme · febrero");
    expect(c.vistaPrevia).toBe(VISTA_PREVIA);
    const posiciones = [
      "Hola Ana:",
      "Caso de prueba.",
      "Idea de prueba.",
      "Equipo iapro",
      LINEA_FINAL,
      DATOS.enlaceBaja,
      DATOS.enlacePrivacidad,
    ].map((t) => c.texto.indexOf(t));
    expect(posiciones).not.toContain(-1);
    expect(posiciones).toEqual([...posiciones].sort((a, b) => a - b));
    expect(c.html).toContain("Caso de prueba.");
    expect(c.html).toContain("Idea de prueba.");
    for (const prohibido of [DATOS.enlaceAgenda, "/agendar", "Elegir", "agendar", "Agendar", "Asunto de prueba"]) {
      expect(c.texto, prohibido).not.toContain(prohibido);
      expect(c.html, prohibido).not.toContain(prohibido);
    }
    expect(armarCorreoBoletin(FEBRERO, { ...DATOS, nombre: "" }, prueba).texto.startsWith("Hola:")).toBe(true);
  });

  it("RF-66 · C15 · la rotación general, igual para todos", () => {
    // El boletín usa el MISMO banco que el quincenal, demostraciones incluidas. Hasta el 31-dic-2026 su asunto
    // prometía «Un caso real de IA aplicada a PyMEs», y anunciada así una demostración afirma un cliente que no
    // existe; Sergio decidió cambiar la promesa a «Una idea de automatización para tu pyme» (§6.4 y §6.6), así que
    // ahora una demostración cabe. Lo que no cabe, nunca, es una entrada sin confirmar.
    const prueba = catalogo({
      atencion: [caso("A1"), caso("A2", false)],
      documentos: [caso("D1")],
      ventas: [caso("V1", true, 2)],
    });
    for (const [mes, id] of ["A1", "D1", "V1", "A1"].entries()) {
      const ahora = new Date(Date.UTC(2027, mes, 15, 13));
      const conProceso = armarCorreoBoletin(ahora, DATOS, prueba);
      const sinProceso = armarCorreoBoletin(ahora, { ...DATOS, proceso: undefined }, prueba);
      expect(conProceso.texto, `mes ${mes + 1}`).toContain(`Caso ${id}.`);
      expect(conProceso.texto, `mes ${mes + 1}`).toContain(`Idea ${id}.`);
      expect(conProceso.texto).not.toContain("A2");
      expect(sinProceso.html).toBe(conProceso.html);
    }

    const generico = contenidoS3(0, undefined, catalogo({}));
    const sinConfirmados = catalogo({ atencion: [caso("A1", false)], ventas: [caso("V1", false, 2)] });
    const c = armarCorreoBoletin(FEBRERO, DATOS, sinConfirmados);
    expect(c.texto).toContain(generico.caso);
    expect(c.texto).toContain(generico.idea);
    expect(c.texto).not.toContain("Caso A1.");

    // Con el catálogo de verdad el boletín ya lleva contenido del banco, no el genérico, y promete una idea.
    const real = armarCorreoBoletin(FEBRERO, DATOS);
    expect(real.asunto).toBe("Una idea de automatización para tu pyme · febrero");
    expect(real.texto).not.toContain(generico.caso);
    // v11 es el único caso de cliente y espera el «sí» de Sergio: no sale en ningún mes.
    const v11 = CATALOGO_S3.documentos.find((e) => e.pilar === 2);
    expect(v11?.confirmado).toBe(false);
    for (let mes = 0; mes < 12; mes += 1) {
      const ahora = new Date(Date.UTC(2027, mes, 15, 13));
      expect(armarCorreoBoletin(ahora, DATOS).texto, `mes ${mes + 1}`).not.toContain(v11?.caso ?? "");
    }
  });

  it("RF-66 · C16 · el mes en hora de Chile y el escape", () => {
    expect(codigoBoletin(FEBRERO)).toBe("boletin-2027-02");
    expect(codigoBoletin(new Date("2027-03-01T02:30:00.000Z"))).toBe("boletin-2027-02");
    expect(codigoBoletin(new Date("2027-12-10T13:00:00.000Z"))).toBe("boletin-2027-12");

    const c = armarCorreoBoletin(FEBRERO, {
      ...DATOS,
      nombre: '<img src=x onerror="alert(1)">',
      empresa: "<b>Hack</b>",
    });
    expect(c.html).not.toContain("<img src=x");
    expect(c.html).toContain("&lt;img src=x");
    for (const texto of [c.asunto, c.vistaPrevia, c.texto]) expect(texto).not.toMatch(/[!¡{}[]/);
  });
});

// RF-96 · el aviso al dueño cuando la copia del estado de S1 se rinde. Se importa así porque la constante y la función
// las crea la construcción: la prueba falla por su ausencia y no por los tipos.
interface ModuloAvisoImportacion {
  avisoImportacionS1: unknown;
  armarAvisoImportacionS1: (motivo: string) => { asunto: string; texto: string; html: string };
}
const moduloImportacion = async () =>
  (await import("@/content/email-campana")) as unknown as Partial<ModuloAvisoImportacion>;

/** Tabla «Textos del aviso» de la spec de RF-96, en su orden. */
const TEXTOS_RF96 = {
  asunto: "Los correos de seguimiento del Diagnóstico están detenidos",
  introduccion:
    "La copia del estado de la S1 desde el CRM falló 5 veces seguidas y la cola dejó de intentarla. Mientras no se haga, no sale ningún correo de seguimiento del Diagnóstico, ni el boletín.",
  rotulo: "Motivo del último intento",
  sinMotivo: "sin detalle",
  titulo: "Para reintentarla:",
  paso1: "1. Corrige primero el motivo de arriba.",
  paso2: "2. En Supabase, abre SQL Editor y New query, pega esta línea y aprieta Run:",
  sql: "update public.salidas set estado = 'pendiente', intentos = 0 where clave = 'crm:importar_estado_s1';",
  paso3: "3. La cola vuelve a intentarla en su próxima pasada, dentro de 10 minutos.",
  cierre:
    "Este aviso llega una sola vez. Si después de reintentarla vuelve a fallar, no llega otro: el motivo queda en los logs de Railway.",
};

/** Todos los textos de un valor, sin depender de cómo se llamen sus llaves. */
const cadenasDe = (v: unknown): string[] =>
  typeof v === "string" ? [v] : v && typeof v === "object" ? Object.values(v).flatMap(cadenasDe) : [];

describe("RF-96 · textos del aviso de la importación de S1", () => {
  it("RF-96 · C1 · los textos del aviso de la importación están tal cual en el diseño §6.9", async () => {
    const { avisoImportacionS1 } = await moduloImportacion();
    expect(avisoImportacionS1, "falta avisoImportacionS1 en email-campana.ts").toBeDefined();
    const textos = cadenasDe(avisoImportacionS1);
    expect([...textos].sort()).toEqual(Object.values(TEXTOS_RF96).sort());

    const seccion6 = disenoNormalizado();
    const desde = seccion6.indexOf("### 6.9");
    expect(desde, "falta la sección §6.9 en el diseño").toBeGreaterThan(-1);
    const diseno = seccion6.slice(desde);
    for (const texto of Object.values(TEXTOS_RF96)) {
      expect(texto).not.toBe("");
      expect(diseno).toContain(texto);
    }
  });

  it("RF-96 · C2 · arma el aviso con el motivo escapado y sin baja", async () => {
    const { armarAvisoImportacionS1 } = await moduloImportacion();
    expect(typeof armarAvisoImportacionS1, "falta armarAvisoImportacionS1 en email-campana.ts").toBe("function");
    const armar = armarAvisoImportacionS1!;
    const t = TEXTOS_RF96;
    const a = armar("<b>HubSpot respondió 503</b>");

    expect(a.asunto).toBe(t.asunto);
    let desde = 0;
    for (const fragmento of [
      t.introduccion,
      "Motivo del último intento: <b>HubSpot respondió 503</b>",
      t.titulo,
      t.paso1,
      t.paso2,
      t.sql,
      t.paso3,
      t.cierre,
    ]) {
      const i = a.texto.indexOf(fragmento, desde);
      expect(i, `falta «${fragmento}» (en orden)`).toBeGreaterThanOrEqual(0);
      desde = i + fragmento.length;
    }

    expect(a.html).toContain("&lt;b&gt;HubSpot respondió 503&lt;/b&gt;");
    expect(a.html).not.toContain("<b>HubSpot");
    for (const fragmento of [t.introduccion, t.titulo, t.paso1, t.paso2, "update public.salidas set estado", t.paso3, t.cierre]) {
      expect(a.html).toContain(fragmento);
    }
    for (const contenido of [a.texto, a.html]) expect(contenido).not.toMatch(/baja|unsubscribe/i);

    expect(armar("").texto).toContain("Motivo del último intento: sin detalle");
  });
});
