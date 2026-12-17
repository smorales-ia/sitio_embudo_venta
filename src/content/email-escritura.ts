/**
 * Textos de los correos de la cita de la oferta `escritura` (Spec RF-48, docs/embudo-escritura/01-diseno-construccion.md
 * §12.6). Son correos de servicio: no miran la casilla de marketing (RN-08) y no llevan enlace de baja.
 * Las horas llegan ya en hora de Chile. n8n los recibe armados por la cola de salida: no cambia ni decide nada del texto.
 */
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

function escapar(texto: string): string {
  return texto
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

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
