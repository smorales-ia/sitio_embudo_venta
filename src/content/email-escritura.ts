/**
 * Textos de los correos de la oferta `escritura` (docs/embudo-escritura/01-diseno-construccion.md §12.6 y §12.7):
 * - los de la cita (Spec RF-48): correos de servicio, no miran la casilla de marketing (RN-08) ni llevan enlace de baja;
 * - los cinco de la secuencia SE (Spec RF-53): solo para quien marcó la casilla de marketing, con el pie legal de la S1.
 * Las horas llegan ya en hora de Chile. n8n los recibe armados por la cola de salida: no cambia ni decide nada del texto.
 * Posicionamiento fijo (Spec §6.1): la IA solo lee, la plantilla es del estudio, nada sale sin la firma del abogado;
 * nunca «IA que redacta», nunca un proveedor de IA, nunca una cifra sin validar.
 */
import {
  ESTILO_P,
  FIRMA,
  bloqueHtml,
  bloqueTexto,
  escapar,
  pieHtml,
  pieTexto,
  saludo,
  type Bloque,
  type DatosCorreo,
} from "@/content/email-s1";
import {
  lineaTareasRepetitivas,
  recordatorio1h,
  recordatorio24h,
  type CorreoRecordatorio,
  type DatosRecordatorio,
} from "@/content/recordatorios";

/** Aviso a la persona al reservar (diseño §12.6, «Al prospecto»). */
export const avisoProspecto = {
  asunto: "Tu demo de Escritura en un clic quedó agendada",
  saludo: "Hola {nombre}.",
  cita: "Nos vemos el {fecha} a las {hora} (hora de Chile).",
  operacion:
    "Para que la demo sea con tu caso, ten a mano una operación: la ODE, la hoja resumen y la resolución del subsidio.",
  matriz: "Si quieres ver tu propia matriz funcionando, tenla en Word.",
  enlace: "Enlace de la videollamada: {enlace}.",
  reprogramar: "Si necesitas mover la hora: {reprogramar}.",
} as const;

/** Aviso al dueño al reservar (diseño §12.6, «A Sergio»; rótulos de la fuente visual v0 de los correos). */
export const avisoDueno = {
  asunto: "Demo agendada · {estudio} · {fecha} {hora}",
  campos: {
    nombre: "Nombre",
    estudio: "Estudio",
    email: "Email",
    celular: "Celular",
    rol: "Rol",
    operaciones: "Operaciones al mes",
    mutuarias: "Mutuarias",
    plazo: "Plazo",
    origen: "Origen",
    videollamada: "Videollamada",
    contactoCrm: "Contacto en el CRM",
  },
} as const;

/** Aviso al dueño al cancelar (diseño §12.6, «A Sergio, al cancelar»). */
export const avisoCancelacion = {
  asunto: "Demo cancelada · {estudio}",
  cita: "La demo del {fecha} a las {hora} (hora de Chile) quedó cancelada.",
} as const;

/** Línea propia de los recordatorios de la demo (diseño §12.6, «Recordatorios 24 h y 1 h»). */
export const recordatorioOperacion = "Ten a mano una operación tuya";

/** Nombre de la oferta en los recordatorios, en vez del «de automatización con IA» del Diagnóstico. */
export const recordatorioOferta = { del: "de automatización con IA", a: "de Escritura en un clic" } as const;

// ---------------------------------------------------------------------------------------------
// Armado en texto y en HTML (párrafos y enlaces; los datos de la persona van escapados)
// ---------------------------------------------------------------------------------------------

export interface CorreoAviso {
  asunto: string;
  texto: string;
  html: string;
}

export interface DatosAvisoProspecto {
  nombre: string;
  /** Día en hora de Chile, p. ej. «miércoles 2 de diciembre». */
  fecha: string;
  /** Hora en hora de Chile, p. ej. «09:00». */
  hora: string;
  /** Enlace de la videollamada; vacío = se omite la línea. */
  enlace: string;
  /** Enlace para mover la hora; vacío = se omite la línea. */
  reprogramar: string;
}

export type CampoDueno = keyof typeof avisoDueno.campos;

/** Valores ya listos para mostrar (las respuestas, con su etiqueta); un campo vacío se omite. */
export type DatosDueno = Partial<Record<CampoDueno, string>>;

/** Campos que se muestran como enlace. */
const CAMPOS_ENLACE: ReadonlySet<CampoDueno> = new Set(["videollamada", "contactoCrm"]);

/** Campos del aviso de cancelación (S3 de la spec: los de contacto de la persona). */
const CAMPOS_CANCELACION: readonly CampoDueno[] = ["nombre", "estudio", "email", "celular"];

const MARCADOR = /\{(\w+)\}/;

/** Solo un enlace web se muestra como enlace; cualquier otro valor queda como texto. */
const esEnlaceWeb = (valor: string) => /^https?:\/\//i.test(valor);

const enlaceHtml = (valor: string) =>
  esEnlaceWeb(valor) ? `<a href="${escapar(valor)}">${escapar(valor)}</a>` : escapar(valor);

/** Rellena los marcadores `{x}` de una plantilla. */
function rellenar(plantilla: string, valores: Record<string, string>): string {
  return plantilla
    .split(MARCADOR)
    .map((trozo, i) => (i % 2 === 0 ? trozo : (valores[trozo] ?? "")))
    .join("");
}

/** Igual que `rellenar`, en HTML: el texto fijo y los valores escapados; los de `enlaces`, como enlace. */
function rellenarHtml(plantilla: string, valores: Record<string, string>, enlaces: ReadonlySet<string>): string {
  return plantilla
    .split(MARCADOR)
    .map((trozo, i) => {
      if (i % 2 === 0) return escapar(trozo);
      const valor = valores[trozo] ?? "";
      return enlaces.has(trozo) ? enlaceHtml(valor) : escapar(valor);
    })
    .join("");
}

interface Parrafo {
  plantilla: string;
  valores?: Record<string, string>;
  enlaces?: ReadonlySet<string>;
}

/** Párrafos separados por una línea en blanco en el texto; un `<p>` cada uno en el HTML. */
function armar(asunto: string, parrafos: Parrafo[]): CorreoAviso {
  return {
    asunto,
    texto: parrafos.map((p) => rellenar(p.plantilla, p.valores ?? {})).join("\n\n"),
    html: parrafos
      .map((p) => `<p>${rellenarHtml(p.plantilla, p.valores ?? {}, p.enlaces ?? new Set())}</p>`)
      .join("\n"),
  };
}

/** Correo a la persona que reservó la demo. */
export function avisoReservaProspecto(d: DatosAvisoProspecto): CorreoAviso {
  const t = avisoProspecto;
  const parrafos: Parrafo[] = [
    d.nombre ? { plantilla: t.saludo, valores: { nombre: d.nombre } } : { plantilla: "Hola." },
    { plantilla: t.cita, valores: { fecha: d.fecha, hora: d.hora } },
    { plantilla: `${t.operacion} ${t.matriz}` },
  ];
  if (d.enlace) parrafos.push({ plantilla: t.enlace, valores: { enlace: d.enlace }, enlaces: new Set(["enlace"]) });
  if (d.reprogramar) {
    parrafos.push({
      plantilla: t.reprogramar,
      valores: { reprogramar: d.reprogramar },
      enlaces: new Set(["reprogramar"]),
    });
  }
  return armar(t.asunto, parrafos);
}

/** Lo que va en el asunto como `{estudio}`: el estudio o, si no lo dejó, su nombre o su email. */
const estudioDe = (d: DatosDueno) => d.estudio || d.nombre || d.email || "";

/** Una línea «Rótulo: valor» por campo con valor, en el orden de `avisoDueno.campos`. */
function lineasDueno(d: DatosDueno, campos: readonly CampoDueno[]): Omit<CorreoAviso, "asunto"> {
  const conValor = campos.filter((c) => d[c]);
  return {
    texto: conValor.map((c) => `${avisoDueno.campos[c]}: ${d[c]}`).join("\n"),
    html: conValor
      .map((c) => {
        const valor = d[c] as string;
        return `<p>${escapar(avisoDueno.campos[c])}: ${CAMPOS_ENLACE.has(c) ? enlaceHtml(valor) : escapar(valor)}</p>`;
      })
      .join("\n"),
  };
}

/** Correo al dueño con los datos del lead para preparar la demo. */
export function avisoReservaDueno(d: DatosDueno & { fecha: string; hora: string }): CorreoAviso {
  const cuerpo = lineasDueno(d, Object.keys(avisoDueno.campos) as CampoDueno[]);
  return { ...cuerpo, asunto: rellenar(avisoDueno.asunto, { estudio: estudioDe(d), fecha: d.fecha, hora: d.hora }) };
}

/** Correo al dueño cuando la persona cancela la demo; con la hora de la demo que se cayó, si se sabe. */
export function avisoCancelacionDueno(d: DatosDueno & { fecha?: string; hora?: string }): CorreoAviso {
  const cuerpo = lineasDueno(d, CAMPOS_CANCELACION);
  const cita = d.fecha && d.hora ? rellenar(avisoCancelacion.cita, { fecha: d.fecha, hora: d.hora }) : "";
  return {
    asunto: rellenar(avisoCancelacion.asunto, { estudio: estudioDe(d) }),
    texto: cita ? `${cita}\n\n${cuerpo.texto}` : cuerpo.texto,
    html: cita ? `<p>${escapar(cita)}</p>\n${cuerpo.html}` : cuerpo.html,
  };
}

// ---------------------------------------------------------------------------------------------
// Recordatorios de la demo (diseño §12.6): los de `recordatorios.ts` con «demo» en vez de «diagnóstico», el nombre
// de la oferta en vez de «de automatización con IA», y «Ten a mano una operación tuya.» en reemplazo de la línea de
// las tareas repetitivas (si no está, como en el de 1 h, antes del enlace para reprogramar o de la firma)
// ---------------------------------------------------------------------------------------------

function deLaDemo(correo: CorreoRecordatorio, d: DatosRecordatorio): CorreoRecordatorio {
  const linea = `${recordatorioOperacion}.`;
  const parrafos = correo.cuerpo
    .replaceAll("diagnóstico", "demo")
    .replaceAll(recordatorioOferta.del, recordatorioOferta.a)
    .split("\n\n");
  const repetitivas = parrafos.indexOf(lineaTareasRepetitivas);
  if (repetitivas >= 0) {
    parrafos[repetitivas] = linea;
  } else {
    // Las dos plantillas terminan con [reprogramar (si hay enlace), firma].
    const antesDe = parrafos.length - (d.reprogramar ? 2 : 1);
    parrafos.splice(Math.max(antesDe, 0), 0, linea);
  }
  return { asunto: correo.asunto.replaceAll("diagnóstico", "demo"), cuerpo: parrafos.join("\n\n") };
}

/** Recordatorio de 24 h de la demo (RN-06). */
export function recordatorio24hEscritura(d: DatosRecordatorio): CorreoRecordatorio {
  return deLaDemo(recordatorio24h(d), d);
}

/** Recordatorio de 1 h de la demo (RN-07). */
export function recordatorio1hEscritura(d: DatosRecordatorio): CorreoRecordatorio {
  return deLaDemo(recordatorio1h(d), d);
}

// ---------------------------------------------------------------------------------------------
// Secuencia SE (Spec RF-53, diseño §12.7): cinco correos de marketing para quien calificó, aceptó recibir correos
// y no agendó, más la rama de quien ya tuvo su demo. Asuntos y rótulos de los botones son literales del diseño; el
// cuerpo sigue la «idea del cuerpo» de cada fila, sin ninguna cifra que el diseño no traiga.
// ---------------------------------------------------------------------------------------------

export const TOTAL_CORREOS_SE = 5;

/** Código del correo `n` de la secuencia: etiqueta de la salida y de sus eventos (`se-e1`… `se-e5`). */
export const codigoCorreoSe = (numero: number) => `se-e${numero}`;

export interface DatosCorreoSe {
  /** Primer nombre ya formateado; puede venir vacío. */
  nombre: string;
  /** Etiqueta de «escrituras al mes» del lead («6 a 15»); vacía = la cuenta se escribe sin ese dato. */
  operaciones: string;
  /** Enlace a /agendar con su token y sus UTM. */
  enlaceAgenda: string;
  /** Enlace a /email/baja con su token. */
  enlaceBaja: string;
  /** Enlace a /legal/privacidad. */
  enlacePrivacidad: string;
  /** Enlace a «Crear mi cuenta gratis» del SaaS con sus UTM (sin el `l=` de RF-54, que llega en la Tanda D). */
  enlaceSaas: string;
  /** El caso del estudio de `se-e2` se cuenta solo con el visto bueno del cliente (Spec RF-53). */
  casoConfirmado?: boolean;
}

interface PlantillaSe {
  asunto: string;
  vistaPrevia: string;
  /** Destino del único botón del correo (diseño §12.7: un valor, un botón). */
  boton: "agenda" | "saas";
  cuerpo: (d: DatosCorreoSe) => Bloque[];
}

/** Lo que el lead respondió en «¿Cuántas escrituras hacen al mes?»; sin ese dato, la cuenta va sin número (S10). */
const escriturasAlMes = (d: DatosCorreoSe) =>
  d.operaciones.trim() ? `${d.operaciones} escrituras al mes` : "las escrituras que hacen al mes";

/** Lo que el estudio edita por su cuenta: cierra `se-e2` en sus dos versiones. */
const PARRAFO_MATRIZ =
  "Los párrafos, las mutuarias y los proyectos los edita el propio estudio: un cambio de ley o de criterio de un Conservador se aplica en minutos y rige para las operaciones siguientes.";

const PLANTILLAS_SE: Record<number, PlantillaSe> = {
  1: {
    asunto: "Así sale una escritura en menos de 5 minutos",
    vistaPrevia: "Cómo funciona y la cuenta con tus propios números.",
    boton: "agenda",
    cuerpo: (d) => [
      {
        p: "Respondiste las preguntas de Escritura en un clic y tu estudio calza con lo que hacemos. Solo te faltó elegir la hora de la demo.",
      },
      {
        p: "Así funciona: creas la operación, subes la ODE, la hoja resumen y la resolución del subsidio, y cada dato aparece con la cita de dónde salió. Tú lo confirmas campo a campo con el documento al lado y descargas la escritura en Word, con la matriz de tu estudio.",
      },
      {
        p: `Hazte la cuenta con tus números: ${escriturasAlMes(d)}, multiplicadas por lo que hoy te toma cada una, contra menos de 5 minutos por operación con el sistema. En la demo hacemos esa cuenta contigo, con una operación tuya.`,
      },
      {
        p: "La IA no redacta: solo lee lo que subes. Lo que no está en los documentos queda en blanco, nunca inventado, y nada sale sin tu firma.",
      },
      { boton: "Agendar una demo" },
    ],
  },
  2: {
    asunto: "Lo que cambió en un estudio de Valparaíso",
    vistaPrevia: "Qué ve un estudio en su primera semana.",
    boton: "agenda",
    cuerpo: (d) =>
      d.casoConfirmado
        ? [
            {
              p: "Un estudio de la región de Valparaíso que escritura para mutuarias partió con lo que ya tenía: su propia matriz en Word y una operación real sobre la mesa.",
            },
            {
              p: "Hoy sube la ODE, la hoja resumen y la resolución, confirma cada dato campo a campo y la escritura sale con su formato de siempre. El abogado revisa, que es lo suyo, en vez de tipear.",
            },
            { p: PARRAFO_MATRIZ },
            { boton: "Agendar una demo" },
          ]
        : [
            { p: "Esto es lo que ve un estudio en su primera semana con Escritura en un clic:" },
            {
              lista: [
                "Sube la matriz de su estudio en Word y el sistema la valida.",
                "Carga una operación real y confirma los datos campo a campo, con el documento al lado.",
                "Descarga la escritura en Word, con su formato de siempre, guardada por comprador.",
              ],
              ordenada: true,
            },
            { p: PARRAFO_MATRIZ },
            { boton: "Agendar una demo" },
          ],
  },
  3: {
    asunto: "Pruébalo con tu propia operación, gratis",
    vistaPrevia: "14 días gratis, sin tarjeta y sin instalar nada.",
    boton: "saas",
    cuerpo: () => [
      {
        p: "Si prefieres verlo por tu cuenta, puedes probar Escritura en un clic gratis por 14 días, sin tarjeta y sin instalar nada.",
      },
      {
        p: "Creas tu cuenta, subes la matriz de tu estudio y haces una operación completa: la ODE, la hoja resumen y la resolución, y al final la escritura en Word. Tus datos son del estudio: se exportan completos cuando quieras y nada se usa para entrenar modelos.",
      },
      {
        p: "Con este correo termina la serie. Si prefieres que lo veamos juntos, responde este correo y coordinamos la demo.",
      },
      { boton: "Crear mi cuenta gratis" },
    ],
  },
  4: {
    asunto: "Tu operación, ahora en tu cuenta",
    vistaPrevia: "Lo que viste en la demo, con tu matriz y tus operaciones.",
    boton: "saas",
    cuerpo: () => [
      {
        p: "En la demo viste Escritura en un clic funcionando. El paso siguiente es tenerlo en tu cuenta, con la matriz de tu estudio.",
      },
      {
        p: "La prueba es gratis por 14 días, sin tarjeta: subes tu matriz, cargas tu próxima operación y la escritura sale en Word con tu formato, guardada por comprador.",
      },
      {
        p: "Nada cambia en tu forma de trabajar: la plantilla es tuya, tú confirmas cada dato y nada sale sin tu firma.",
      },
      { boton: "Crear mi cuenta gratis" },
    ],
  },
  5: {
    asunto: "¿Qué te frenó?",
    vistaPrevia: "Las tres dudas que más nos hacen, respondidas.",
    boton: "agenda",
    cuerpo: () => [
      {
        p: "Una pregunta honesta: ¿qué te frenó para seguir con Escritura en un clic? Casi siempre es una de estas tres.",
      },
      {
        pregunta: "El riesgo de que salga algo mal",
        respuesta:
          "La IA no redacta: lee los documentos y propone cada dato con su cita. Los campos de criterio siempre exigen tu confirmación y lo que no está en los documentos queda en blanco.",
      },
      {
        pregunta: "Mis formatos cambian cada tanto",
        respuesta:
          "La matriz es la de tu estudio y la editas tú: los párrafos, las mutuarias y los proyectos se cambian desde el sistema y rigen para las operaciones siguientes.",
      },
      {
        pregunta: "El precio",
        respuesta:
          "El plan se elige por operaciones al mes y se puede cambiar. La prueba es gratis por 14 días, sin tarjeta.",
      },
      { p: "Si la tuya es otra, cuéntanosla en una línea. Son 15 minutos y sirven igual para decidir que no." },
      { boton: "Agendar 15 minutos" },
    ],
  },
};

/**
 * Arma el correo `numero` (1 a 5) de la secuencia SE. Reutiliza el escape, el saludo, los bloques y el pie legal de la
 * S1 (`email-s1.ts`): el único enlace que un bloque de botón conoce es `enlaceAgenda`, así que el correo que lleva al
 * SaaS pasa ahí su propio enlace. El asunto no va en el `<title>`: el título es fijo.
 */
export function armarCorreoSe(numero: number, d: DatosCorreoSe): CorreoAviso {
  const plantilla = PLANTILLAS_SE[numero];
  if (!plantilla) throw new Error(`La secuencia SE no tiene el correo ${numero}`);
  const datos: DatosCorreo = {
    nombre: d.nombre,
    empresa: "",
    enlaceAgenda: plantilla.boton === "saas" ? d.enlaceSaas : d.enlaceAgenda,
    enlaceBaja: d.enlaceBaja,
    enlacePrivacidad: d.enlacePrivacidad,
  };
  const bloques = plantilla.cuerpo(d);

  const texto = [saludo(datos), ...bloques.map((b) => bloqueTexto(b, datos)), FIRMA, "--", ...pieTexto(datos)].join(
    "\n\n",
  );

  const html = [
    '<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">',
    "<title>Escritura en un clic</title></head>",
    '<body style="margin:0;padding:0;background:#f5f7fa">',
    `<div style="display:none;max-height:0;overflow:hidden">${escapar(plantilla.vistaPrevia)}</div>`,
    '<div style="max-width:560px;margin:0 auto;padding:28px 20px;background:#ffffff;font-family:Arial,Helvetica,sans-serif">',
    `<p style="${ESTILO_P}">${escapar(saludo(datos))}</p>`,
    ...bloques.map((b) => bloqueHtml(b, datos)),
    `<p style="${ESTILO_P}">${FIRMA}</p>`,
    '<hr style="border:none;border-top:1px solid #e5e7eb;margin:28px 0 16px">',
    pieHtml(datos),
    "</div></body></html>",
  ].join("");

  return { asunto: plantilla.asunto, texto, html };
}
