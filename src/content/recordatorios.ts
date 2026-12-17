/**
 * Textos de los correos de recordatorio de la cita (Spec §2.4.1).
 * Español de Chile, tuteo, texto plano con enlaces. n8n los recibe ya armados desde
 * GET /api/recordatorios/pendientes: no cambia ni decide nada del texto.
 */

export interface DatosRecordatorio {
  /** Nombre de la persona (`firstname`); puede venir vacío. */
  nombre: string;
  /** Día de la cita en hora de Chile, p. ej. «miércoles 2 de diciembre». */
  dia: string;
  /** Hora de la cita en hora de Chile, p. ej. «09:00». */
  hora: string;
  /** Enlace de la videollamada; puede venir vacío. */
  enlace: string;
  /** Enlace de Calendly para reprogramar o cancelar; puede venir vacío. */
  reprogramar: string;
}

export interface CorreoRecordatorio {
  asunto: string;
  cuerpo: string;
}

const saludo = (nombre: string) => (nombre ? `Hola ${nombre}:` : "Hola:");

const bloqueEnlace = (enlace: string) =>
  enlace
    ? ["Entra a la videollamada aquí:", enlace]
    : ["El enlace de la videollamada está en la invitación de Calendly que te llegó por correo."];

const lineaReprogramar = (reprogramar: string) =>
  reprogramar ? [`¿No puedes? Elige otra hora aquí: ${reprogramar}`] : [];

const firma = ["Equipo iapro"];

/** Línea del recordatorio de 24 h del Diagnóstico; la demo de `escritura` la reemplaza (diseño §12.6). */
export const lineaTareasRepetitivas =
  "Para aprovechar los 30 minutos, piensa en 1 o 2 tareas repetitivas que hoy te quitan tiempo.";

/** Une los bloques con una línea en blanco entre cada uno. */
const unir = (bloques: string[][]) =>
  bloques
    .filter((b) => b.length > 0)
    .map((b) => b.join("\n"))
    .join("\n\n");

/** Recordatorio de 24 h (RN-06). */
export function recordatorio24h(d: DatosRecordatorio): CorreoRecordatorio {
  return {
    asunto: `Mañana es tu diagnóstico con iapro (${d.hora} hrs)`,
    cuerpo: unir([
      [saludo(d.nombre)],
      [
        `Te recordamos tu diagnóstico de automatización con IA: el ${d.dia} a las ${d.hora} hrs (hora de Chile), por videollamada.`,
      ],
      bloqueEnlace(d.enlace),
      [lineaTareasRepetitivas],
      lineaReprogramar(d.reprogramar),
      firma,
    ]),
  };
}

/** Recordatorio de 1 h (RN-07). */
export function recordatorio1h(d: DatosRecordatorio): CorreoRecordatorio {
  return {
    asunto: "En 1 hora: tu diagnóstico con iapro",
    cuerpo: unir([
      [saludo(d.nombre)],
      [`Te esperamos a las ${d.hora} hrs (hora de Chile) para tu diagnóstico de automatización con IA.`],
      bloqueEnlace(d.enlace),
      lineaReprogramar(d.reprogramar),
      firma,
    ]),
  };
}
