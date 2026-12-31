/**
 * Textos de la campaña de correo (Spec §2.7.1), literales de `docs/campana-marketing/01-diseno-construccion.md` §6:
 * - los tres correos de S2 (Spec RF-64): `s2-e1` si asistió, `s2-e2` y `s2-e3` si no llegó (§6.1 a §6.3), con el
 *   saludo, la firma, los bloques, el escape y el pie legal con la baja de la S1 (Spec §2.6.1, `email-s1.ts`);
 * - el aviso de asistencia al dueño (Spec RF-63, diseño §6.7): no es marketing y no lleva baja;
 * - las cinco pantallas de `/cita/asistencia` (diseño §6.8).
 * n8n recibe cada correo ya armado por la cola de salida: no cambia ni decide nada del texto. Cuándo sale cada uno lo
 * decide la app en otro archivo; aquí solo están los textos y su armado.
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
  type CorreoArmado,
  type DatosCorreo,
} from "@/content/email-s1";
import { preguntas } from "@/content/landing";
import type { Proceso, Tamano } from "@/lib/lead";

// ---------------------------------------------------------------------------------------------
// Pantallas de /cita/asistencia (diseño §6.8, literal). Los dos botones del aviso salen de `antes.botones`.
// ---------------------------------------------------------------------------------------------

export const pantallaAsistencia = {
  antes: {
    titulo: "¿Asistió a la reunión?",
    texto: "Marca lo que pasó y le mandamos el correo que corresponde. Si no marcas nada, no se le escribe.",
    botones: ["Sí, asistió", "No llegó"],
  },
  asistio: {
    titulo: "Listo, quedó como asistió",
    texto: "En un par de horas le llega el resumen con los próximos pasos.",
  },
  noLlego: {
    titulo: "Listo, quedó como no llegó",
    texto: "Le vamos a escribir dos veces para que elija otra hora, y después lo dejamos tranquilo.",
  },
  yaMarcada: {
    titulo: "Ya estaba marcada",
    texto: "Esta reunión ya tenía respuesta. No se manda nada dos veces.",
  },
  invalido: {
    titulo: "Este enlace ya no sirve",
    texto: "Puede que esté incompleto o que sea de otra reunión. Escríbenos a contacto@iapro.cl.",
  },
} as const;

// ---------------------------------------------------------------------------------------------
// Secuencia S2 (diseño §6.1 a §6.3)
// ---------------------------------------------------------------------------------------------

export const TOTAL_CORREOS_S2 = 3;

/** Código del correo `n` de S2: su `utm_content` y la etiqueta de la salida (`s2-e1`… `s2-e3`). */
export const codigoCorreoS2 = (numero: number) => `s2-e${numero}`;

/**
 * Frase con el primer paso concreto de cada proceso (`s2-e1`, diseño §6.1), literal del diseño. Sin proceso el correo
 * va sin esa frase (diseño §6: sin dato se borra la frase entera). Una frase nueva entra primero al diseño.
 */
const PRIMER_PASO: Record<Proceso, string> = {
  atencion:
    "En tu caso, el primer paso es anotar las 10 preguntas que más te hacen los clientes: con eso ya se puede ver cuáles se pueden responder automáticamente y cuáles necesitan a una persona.",
  documentos:
    "En tu caso, el primer paso es juntar 10 documentos de los que más repites: con eso ya se puede armar la plantilla.",
  datos:
    "En tu caso, el primer paso es guardar 10 ejemplos de donde sacas los datos, sean correos, facturas o mensajes, y la planilla donde los anotas: con eso ya se puede ver qué dato va a qué columna.",
  ventas:
    "En tu caso, el primer paso es anotar las últimas 10 personas que te preguntaron por lo que vendes, en qué quedó cada una y cuándo hablaste con ella por última vez: con eso ya se puede ver dónde se corta el seguimiento.",
  contenido:
    "En tu caso, el primer paso es elegir 3 publicaciones tuyas que te representan y anotar qué te gusta de cada una: con eso ya se puede armar el calendario y el tono.",
  otro: "En tu caso, el primer paso es escribir paso a paso cómo haces hoy la tarea que más horas te quita: con eso ya se puede ver qué parte deja de hacerse a mano.",
};

/**
 * Caso de `s2-e3` por proceso (diseño §6.3), de los pilares 1 y 2 de `docs/contenido/guiones.md`: nunca el que ese
 * proceso ya recibió en el correo 2 de la S1. `contenido` y `otro` no tienen caso propio en el banco y van siempre con
 * el genérico. La forma dice de qué se habla (`docs/contenido/pilares.md`): el pilar 2 son los cuatro clientes reales
 * de iapro y se cuentan con el antes y el después; el pilar 1 son demostraciones de lo que se puede hacer y se cuentan
 * como posibilidad, nunca en pasado. Igual que `varianteCorreo2()` de la S1, un caso del pilar 2 describe a un cliente
 * real y solo sale una vez que Sergio lo confirma; mientras tanto sale el genérico.
 */
const CASOS_S2E3: Partial<Record<Proceso, { bloque: string; confirmado: boolean }>> = {
  atencion: {
    bloque:
      "Un ejemplo de lo que se puede hacer: en vez de que alguien lea todo el correo de contacto para repartirlo, cada mensaje se ordena solo y le llega a la persona que corresponde.",
    confirmado: true,
  },
  documentos: {
    bloque:
      "Antes, en una notaría revisaban a ojo que cada RUT y cada monto calzara en todo el documento. Hoy lo que no coincide va marcado y el abogado parte por ahí.",
    confirmado: false,
  },
  datos: {
    bloque:
      "Un ejemplo de lo que se puede hacer: en vez de copiar a mano a una planilla el nombre, el monto y la fecha de cada correo, la planilla se llena sola y tú revisas solo lo que no calza.",
    confirmado: true,
  },
  ventas: {
    bloque:
      "Un ejemplo de lo que se puede hacer: en vez de pedir un informe para saber cuánto vendiste, el lunes temprano te llega solo un resumen con las ventas, las cotizaciones y los clientes nuevos.",
    confirmado: true,
  },
};

/** Bloque genérico de `s2-e3` (diseño §6.3): `contenido`, `otro`, sin proceso y todo caso sin confirmar. */
const GENERICO_S2E3 =
  "Un ejemplo de lo que se puede hacer: en vez de que alguien repita la misma tarea cada semana, esa parte queda hecha sola y la persona solo revisa el resultado.";

/** El caso que le toca a un lead en `s2-e3`, o el genérico. */
const casoS2E3 = (proceso: Proceso | undefined): string => {
  const caso = proceso ? CASOS_S2E3[proceso] : undefined;
  return caso?.confirmado ? caso.bloque : GENERICO_S2E3;
};

interface PlantillaS2 {
  asunto: (d: DatosCorreo) => string;
  vistaPrevia: string;
  cuerpo: (d: DatosCorreo) => Bloque[];
}

/** Sin empresa, «{empresa}» se cambia por «tu empresa», como en la S1. */
const conEmpresa = (d: DatosCorreo, con: string, sin: string) => (d.empresa.trim() ? con : sin);

const PLANTILLAS_S2: Record<number, PlantillaS2> = {
  1: {
    asunto: (d) => (d.nombre ? `${d.nombre}, lo que vimos hoy y por dónde partir` : "Lo que vimos hoy y por dónde partir"),
    vistaPrevia: "Tu resumen en tres puntos y el siguiente paso.",
    cuerpo: (d) => {
      const primerPaso = d.proceso ? PRIMER_PASO[d.proceso] : undefined;
      return [
        {
          p: conEmpresa(
            d,
            "Gracias por los 30 minutos. Este es el resumen de lo que conversamos sobre {empresa}, para que no se pierda:",
            "Gracias por los 30 minutos. Este es el resumen de lo que conversamos sobre tu empresa, para que no se pierda:",
          ),
        },
        {
          lista: [
            "La tarea que más horas te quita hoy.",
            "Cómo se puede hacer sin que nadie la repita a mano.",
            "Por cuál conviene partir, y por qué esa primero.",
          ],
          ordenada: true,
        },
        ...(primerPaso ? [{ p: primerPaso }] : []),
        {
          p: "Si quieres avanzar, respóndeme este correo con una línea y te mando la propuesta. Si prefieres esperar, también está bien: te seguiré escribiendo una idea o un caso cada tanto.",
        },
      ];
    },
  },
  2: {
    asunto: (d) => (d.nombre ? `${d.nombre}, ¿lo dejamos para otro día?` : "¿Lo dejamos para otro día?"),
    vistaPrevia: "Tu hora quedó libre. Elegir otra toma un minuto.",
    cuerpo: (d) => [
      { p: "Te esperamos hoy y no alcanzaste a entrar. Pasa, no hay problema." },
      {
        p: conEmpresa(
          d,
          "La reunión son 30 minutos y sales con las 3 tareas de {empresa} que más horas se llevan y por cuál conviene partir. No tienes que preparar nada.",
          "La reunión son 30 minutos y sales con las 3 tareas de tu empresa que más horas se llevan y por cuál conviene partir. No tienes que preparar nada.",
        ),
      },
      {
        negrita: "Una idea mientras tanto:",
        p: "la tarea que más conviene automatizar casi nunca es la más difícil, es la que se repite todos los días sin cambiar.",
      },
      { boton: "Elegir otra hora" },
    ],
  },
  3: {
    asunto: () => "Última vez que te escribo por esto",
    vistaPrevia: "Dejo tu hora disponible para otra persona.",
    cuerpo: (d) => [
      {
        p: "No te escribo más por la reunión. Si en algún momento te sirve, el enlace queda abajo y lo puedes usar cuando quieras.",
      },
      // El caso de su proceso, con el antes y el después (diseño §6.3); sin caso propio o sin confirmar, el genérico.
      { p: casoS2E3(d.proceso) },
      {
        p: "Te voy a seguir escribiendo de vez en cuando una idea o un caso de automatización, que es lo que pediste. Si ya no te sirven, te das de baja abajo en un clic.",
      },
      { boton: "Elegir una hora" },
    ],
  },
};

const ABRE_HTML =
  '<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">';
const CUERPO_HTML =
  '<div style="max-width:560px;margin:0 auto;padding:28px 20px;background:#ffffff;font-family:Arial,Helvetica,sans-serif">';

/** Arma el correo `numero` (1 a 3) de la secuencia S2, con el saludo, la firma y el pie legal de la S1. */
export function armarCorreoS2(numero: number, d: DatosCorreo): CorreoArmado {
  const plantilla = PLANTILLAS_S2[numero];
  if (!plantilla) throw new Error(`La secuencia S2 no tiene el correo ${numero}`);
  const bloques = plantilla.cuerpo(d);
  const asunto = plantilla.asunto(d);

  const texto = [saludo(d), ...bloques.map((b) => bloqueTexto(b, d)), FIRMA, "--", ...pieTexto(d)].join("\n\n");

  const html = [
    ABRE_HTML,
    `<title>${escapar(asunto)}</title></head>`,
    '<body style="margin:0;padding:0;background:#f5f7fa">',
    `<div style="display:none;max-height:0;overflow:hidden">${escapar(plantilla.vistaPrevia)}</div>`,
    CUERPO_HTML,
    `<p style="${ESTILO_P}">${escapar(saludo(d))}</p>`,
    ...bloques.map((b) => bloqueHtml(b, d)),
    `<p style="${ESTILO_P}">${FIRMA}</p>`,
    '<hr style="border:none;border-top:1px solid #e5e7eb;margin:28px 0 16px">',
    pieHtml(d),
    "</div></body></html>",
  ].join("");

  return { asunto, vistaPrevia: plantilla.vistaPrevia, texto, html };
}

// ---------------------------------------------------------------------------------------------
// Aviso de asistencia al dueño (diseño §6.7). No es marketing: va a EMAIL_AVISOS_DUENO, sin pie ni baja.
// ---------------------------------------------------------------------------------------------

/** Asunto, rótulos de los datos y línea final del aviso. Los botones son los de `pantallaAsistencia.antes`. */
export const avisoAsistencia = {
  asunto: "¿Asistió {nombre} de {empresa}?",
  campos: {
    nombre: "Nombre",
    empresa: "Empresa",
    email: "Email",
    proceso: "Proceso principal",
    tamano: "Tamaño",
    hora: "Hora de la cita",
  },
  cierre: "Si no aprietas nada, no se le manda ningún correo.",
} as const;

export interface DatosAvisoAsistencia {
  /** Primer nombre ya formateado; puede venir vacío. */
  nombre: string;
  /** Nombre de la empresa; puede venir vacío. */
  empresa: string;
  email: string;
  proceso?: Proceso;
  tamano?: Tamano;
  /** Día y hora de la cita, ya escritos en hora de Chile (p. ej. «lunes 4 de enero, 10:00»). */
  hora: string;
  /** Enlace a /cita/asistencia con el token de «asistió». */
  enlaceAsistio: string;
  /** Enlace a /cita/asistencia con el token de «no llegó». */
  enlaceNoLlego: string;
}

export type AvisoArmado = Omit<CorreoArmado, "vistaPrevia">;

type CampoAviso = keyof typeof avisoAsistencia.campos;

/** Etiqueta de la respuesta, la misma que la persona vio en el formulario (`preguntas` de `landing.ts`). */
const etiquetaProceso = (p?: Proceso) => preguntas.proceso.opciones.find((o) => o.value === p)?.label ?? "";
const etiquetaTamano = (t?: Tamano) => preguntas.tamano.opciones.find((o) => o.value === t)?.label ?? "";

/** Botón con el mismo estilo que el de los correos de la S1. */
const botonHtml = (rotulo: string, enlace: string) =>
  bloqueHtml({ boton: rotulo }, { nombre: "", empresa: "", enlaceAgenda: enlace, enlaceBaja: "", enlacePrivacidad: "" });

/** Arma el aviso al dueño para que marque si la persona llegó a la reunión. */
export function armarAvisoAsistencia(d: DatosAvisoAsistencia): AvisoArmado {
  const t = avisoAsistencia;
  // Se leen al armar: si cambian los botones de la pantalla, cambian los del aviso.
  const [botonAsistio, botonNoLlego] = pantallaAsistencia.antes.botones;

  // Sin empresa se quita « de {empresa}»; sin nombre se usa el email, para que Sergio sepa de quién se trata.
  const valores: Record<string, string> = { nombre: d.nombre.trim() || d.email.trim(), empresa: d.empresa.trim() };
  const plantilla = valores.empresa ? t.asunto : t.asunto.replace(" de {empresa}", "");
  const asunto = plantilla.replace(/\{(nombre|empresa)\}/g, (_, clave: string) => valores[clave] ?? "");

  const datos: Record<CampoAviso, string> = {
    nombre: d.nombre.trim(),
    empresa: d.empresa.trim(),
    email: d.email.trim(),
    proceso: etiquetaProceso(d.proceso),
    tamano: etiquetaTamano(d.tamano),
    hora: d.hora.trim(),
  };
  const conValor = (Object.keys(t.campos) as CampoAviso[]).filter((c) => datos[c]);
  const botones = [
    { rotulo: botonAsistio, enlace: d.enlaceAsistio },
    { rotulo: botonNoLlego, enlace: d.enlaceNoLlego },
  ];

  const texto = [
    conValor.map((c) => `${t.campos[c]}: ${datos[c]}`).join("\n"),
    botones.map((b) => `${b.rotulo}: ${b.enlace}`).join("\n"),
    t.cierre,
  ].join("\n\n");

  const html = [
    ABRE_HTML,
    `<title>${escapar(asunto)}</title></head>`,
    '<body style="margin:0;padding:0;background:#f5f7fa">',
    CUERPO_HTML,
    ...conValor.map((c) => `<p style="${ESTILO_P}">${escapar(t.campos[c])}: ${escapar(datos[c])}</p>`),
    ...botones.map((b) => botonHtml(b.rotulo, b.enlace)),
    `<p style="${ESTILO_P}">${escapar(t.cierre)}</p>`,
    "</div></body></html>",
  ].join("");

  return { asunto, texto, html };
}
