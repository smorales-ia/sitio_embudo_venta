/**
 * Textos de la campaña de correo (Spec §2.7.1), literales de `docs/campana-marketing/01-diseno-construccion.md` §6:
 * - los tres correos de S2 (Spec RF-64): `s2-e1` si asistió, `s2-e2` y `s2-e3` si no llegó (§6.1 a §6.3), con el
 *   saludo, la firma, los bloques, el escape y el pie legal con la baja de la S1 (Spec §2.6.1, `email-s1.ts`);
 * - el aviso de asistencia al dueño (Spec RF-63, diseño §6.7): no es marketing y no lleva baja;
 * - las cinco pantallas de `/cita/asistencia` (diseño §6.8);
 * - S3 (Spec RF-65 · RN-27): la plantilla quincenal (§6.4, sin botón de agenda) y la invitación bimestral, que también va como `s3-e<n>`
 *   (§6.5), con el banco de casos que rotan S3 y el boletín (Respuesta RF-66 · P4);
 * - el boletín mensual de S4 y del pie del sitio (Spec RF-66, diseño §6.6), sin botón de agenda ni oferta;
 * - el aviso al dueño cuando la copia del estado de S1 se rinde (Spec RF-96, diseño §6.9): tampoco es marketing.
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
  varianteCorreo2,
  type Bloque,
  type CorreoArmado,
  type DatosCorreo,
} from "@/content/email-s1";
import { preguntas } from "@/content/landing";
import { PROCESOS, type Proceso, type Tamano } from "@/lib/lead";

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

interface PlantillaCorreo {
  asunto: (d: DatosCorreo) => string;
  vistaPrevia: string;
  cuerpo: (d: DatosCorreo) => Bloque[];
}

/** Sin empresa, «{empresa}» se cambia por «tu empresa», como en la S1. */
const conEmpresa = (d: DatosCorreo, con: string, sin: string) => (d.empresa.trim() ? con : sin);

/** La idea de `s2-e2` (diseño §6.2); también es la idea del bloque genérico de S3 (supuesto S3 de RN-27). */
const IDEA_MIENTRAS_TANTO = {
  negrita: "Una idea mientras tanto:",
  p: "la tarea que más conviene automatizar casi nunca es la más difícil, es la que se repite todos los días sin cambiar.",
} as const;

const PLANTILLAS_S2: Record<number, PlantillaCorreo> = {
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
      { ...IDEA_MIENTRAS_TANTO },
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

/**
 * Arma un correo de marketing de la campaña: saludo, bloques, firma, una línea de cierre si la plantilla la trae
 * (el quincenal de S3) y el pie legal con la baja de la S1 (Spec §2.6.1), con el mismo escape del HTML.
 */
function armarMarketing(
  asunto: string,
  vistaPrevia: string,
  bloques: Bloque[],
  d: DatosCorreo,
  cierre?: string,
): CorreoArmado {
  const conCierre = cierre ? [cierre] : [];
  const texto = [saludo(d), ...bloques.map((b) => bloqueTexto(b, d)), FIRMA, ...conCierre, "--", ...pieTexto(d)].join(
    "\n\n",
  );

  const html = [
    ABRE_HTML,
    `<title>${escapar(asunto)}</title></head>`,
    '<body style="margin:0;padding:0;background:#f5f7fa">',
    `<div style="display:none;max-height:0;overflow:hidden">${escapar(vistaPrevia)}</div>`,
    CUERPO_HTML,
    `<p style="${ESTILO_P}">${escapar(saludo(d))}</p>`,
    ...bloques.map((b) => bloqueHtml(b, d)),
    `<p style="${ESTILO_P}">${FIRMA}</p>`,
    ...conCierre.map((c) => `<p style="${ESTILO_P}"><em>${escapar(c)}</em></p>`),
    '<hr style="border:none;border-top:1px solid #e5e7eb;margin:28px 0 16px">',
    pieHtml(d),
    "</div></body></html>",
  ].join("");

  return { asunto, vistaPrevia, texto, html };
}

/** Arma el correo `numero` (1 a 3) de la secuencia S2, con el saludo, la firma y el pie legal de la S1. */
export function armarCorreoS2(numero: number, d: DatosCorreo): CorreoArmado {
  const plantilla = PLANTILLAS_S2[numero];
  if (!plantilla) throw new Error(`La secuencia S2 no tiene el correo ${numero}`);
  return armarMarketing(plantilla.asunto(d), plantilla.vistaPrevia, plantilla.cuerpo(d), d);
}

// ---------------------------------------------------------------------------------------------
// Secuencia S3 (diseño §6.4 y §6.5). Cuándo sale cada correo, qué contenido `n` le toca a cada lead y sus códigos los
// decide la app en otro archivo (Spec RF-65); aquí solo están los textos, el banco de casos y su armado.
// ---------------------------------------------------------------------------------------------

/** Un caso del banco: asunto, el caso y la idea. Solo sale con `confirmado: true` (diseño §6, «Confirmar»). */
export interface CasoS3 {
  asunto: string;
  caso: string;
  idea: string;
  /** 1 = demostración (va como posibilidad); 2 = caso de un cliente real, que no sale hasta que Sergio lo confirma. */
  pilar: 1 | 2;
  confirmado: boolean;
}

/** Lo que lleva un correo quincenal de S3 o el boletín. `negrita` va delante de la idea (el bloque genérico). */
export interface ContenidoS3 {
  asunto: string;
  caso: string;
  idea: string;
  negrita?: string;
}

/** El banco de casos por proceso principal. */
export type CatalogoS3 = Readonly<Record<Proceso, readonly CasoS3[]>>;

/**
 * El banco único que rotan S3 y el boletín (Respuesta RF-66 · P4). Una entrada entra solo con su texto ya escrito en
 * el diseño §6.4 (prueba «tal cual»), en la línea de su proceso. Un guion del pilar 1 es una demostración y entra
 * `confirmado: true`: va escrito como posibilidad, así que no hay cliente real que proteger. Un guion del pilar 2
 * describe a un cliente real y entra `confirmado: false` hasta que Sergio lo confirme (hoy, v11). Los seis procesos
 * tienen entrada: el bloque genérico solo sale si el banco de un proceso queda sin ninguna confirmada. Hay dos series
 * de id: `vNN` sale de un guion de `guiones.md` y `bNN` se escribió para este banco, sin Reel (diseño §6.4).
 */
export const CATALOGO_S3: CatalogoS3 = {
  atencion: [
    {
      // v01 · pilar 1
      asunto:
        "Lo que tus clientes preguntan fuera de horario",
      caso:
        "Un ejemplo de lo que se puede hacer: en vez de que un mensaje de las once de la noche espere hasta la mañana, un asistente responde al tiro el precio, las horas libres y dónde estás. Lo que no sabe, lo deja anotado para que alguien de tu equipo conteste al otro día.",
      idea:
        "Esta semana anota las cinco preguntas que más te llegan fuera de horario. Esa lista es un buen punto de partida.",
      pilar: 1,
      confirmado: true,
    },
    {
      // v07 · pilar 1
      asunto:
        "Las horas que quedan vacías porque nadie alcanzó a confirmar",
      caso:
        "Un ejemplo de lo que se puede hacer: en vez de que alguien pase la mañana llamando para confirmar, el día antes cada cliente recibe su hora con dos opciones, confirmar o cambiar. Tu equipo llama solo a los que no contestaron.",
      idea:
        "Esta semana cuenta cuántas horas se perdieron porque alguien no llegó ni avisó. Con ese número sabes si vale la pena automatizar la confirmación.",
      pilar: 1,
      confirmado: true,
    },
  ],
  documentos: [
    {
      // v02 · pilar 1
      asunto:
        "¿Cuánto tarda en salir una cotización tuya?",
      caso:
        "Un ejemplo de lo que se puede hacer: en vez de abrir la planilla de precios y copiar los datos a un documento en cada pedido, el pedido entra por un formulario y la cotización se arma sola con tus precios y tus condiciones. Alguien de tu equipo la revisa y la aprueba con un clic.",
      idea:
        "Esta semana mide cuánto pasa entre que llega un pedido y sale la cotización. Ese es el número que vas a querer comparar después.",
      pilar: 1,
      confirmado: true,
    },
    {
      // v06 · pilar 1
      asunto:
        "El dato del cliente anterior que se puede quedar sin cambiar",
      caso:
        "Un ejemplo de lo que se puede hacer: en vez de abrir el contrato anterior y cambiar a mano el nombre, el RUT, la dirección y los montos, los datos se ingresan una sola vez en un formulario. El contrato se arma solo desde tu plantilla aprobada y queda listo para que una persona lo revise y lo firme.",
      idea:
        "Esta semana elige la plantilla que más usas y deja escrito qué datos cambian siempre. Con eso basta para partir.",
      pilar: 1,
      confirmado: true,
    },
    {
      // v11 · pilar 2
      asunto:
        "Tasaciones: el informe que se armaba copiando a mano",
      caso:
        "Antes, en una empresa de tasaciones el tasador volvía de la propiedad y pasaba los datos, las fotos y los antecedentes a un documento, uno por uno. Hoy ingresa los datos una sola vez, el informe se arma solo con el formato de la empresa, y él revisa, ajusta su opinión profesional y firma.",
      idea:
        "Esta semana junta tres informes ya entregados y marca qué partes son siempre iguales. Eso es lo que se puede armar solo.",
      pilar: 2,
      confirmado: false,
    },
  ],
  datos: [
    {
      // v05 · pilar 1
      asunto:
        "Cuando nadie anota lo que se acordó en la reunión",
      caso:
        "Un ejemplo de lo que se puede hacer: en vez de salir de una reunión sin que nadie anote lo acordado, la videollamada se transcribe y al terminar llega un resumen corto con qué se habló, qué se acordó y quién hace cada tarea, con fecha.",
      idea:
        "Esta semana, al terminar cada reunión, anota en tres líneas qué se acordó, quién hace qué y para cuándo, y mándaselo a quienes estuvieron. Si después quieres grabar para que el resumen salga solo, avisa antes para qué es y pide permiso a todos.",
      pilar: 1,
      confirmado: true,
    },
    {
      // v09 · pilar 1
      asunto:
        "Los pedidos que alguien vuelve a escribir en otra parte",
      caso:
        "Un ejemplo de lo que se puede hacer: en vez de copiar a la planilla cada pedido de WhatsApp, el pedido se ordena solo por producto y cantidad, y el cliente recibe un resumen para confirmar antes del despacho. Lo que no se entiende, lo ve una persona.",
      idea:
        "Esta semana junta diez pedidos tal como llegaron, sin corregir lo que escribió el cliente. Borra nombres, teléfonos y direcciones antes de mostrárselos a alguien de afuera.",
      pilar: 1,
      confirmado: true,
    },
  ],
  ventas: [
    {
      // v04 · pilar 1
      asunto:
        "Cuando nadie vuelve a seguir una cotización",
      caso:
        "Un ejemplo de lo que se puede hacer: en vez de que el seguimiento quede para después y no llegue nunca, al mandar una cotización queda anotada la fecha. Si a los tres días no hay respuesta sale un mensaje corto con tu firma, y si el cliente responde la conversación llega a tu vendedor con todo el historial.",
      idea:
        "Esta semana cuenta las cotizaciones del último mes que quedaron sin respuesta y nadie volvió a tocar. Ese es tu punto de partida.",
      pilar: 1,
      confirmado: true,
    },
    {
      // b01 · pilar 1
      asunto:
        "Cuando no sabes a cuántos clientes les debes una respuesta",
      caso:
        "Un ejemplo de lo que se puede hacer: en vez de revisar Instagram, el correo y WhatsApp para saber quién quedó esperando, cada consulta se anota sola en una misma lista, con la fecha, por dónde llegó y en qué quedó. Tu vendedor la abre en la mañana y sabe a quién responder.",
      idea:
        "Esta semana revisa tus chats de WhatsApp de los últimos quince días y busca los que terminan con una pregunta del cliente sin respuesta. Contéstalos y cuenta cuántos eran.",
      pilar: 1,
      confirmado: true,
    },
    {
      // b02 · pilar 1
      asunto:
        "Clientes que hace meses no te compran",
      caso:
        "Un ejemplo de lo que se puede hacer: en vez de acordarte de un cliente antiguo cuando aparece por casualidad, cada mes llega una lista con los que llevan meses sin comprar y nadie ha vuelto a contactar. Tu vendedor elige a cuáles llamar y queda anotado qué respondió cada uno.",
      idea:
        "Esta semana revisa tus ventas del último año y anota quiénes no compran hace más de seis meses. Parte llamando a los tres que más te habían comprado.",
      pilar: 1,
      confirmado: true,
    },
  ],
  contenido: [
    {
      // b03 · pilar 1
      asunto:
        "Tus clientes ya te dieron los temas",
      caso:
        "Un ejemplo de lo que se puede hacer: en vez de que las preguntas de tus clientes se respondan una y otra vez y se pierdan en el chat, cada semana te llega la lista de las que más se repitieron. Eliges una y ya tienes de qué hablar en tus redes.",
      idea:
        "Esta semana anota las diez preguntas que más te hicieron los clientes, con sus palabras y sin nombres ni datos de nadie. Cada una es un tema para publicar.",
      pilar: 1,
      confirmado: true,
    },
    {
      // b04 · pilar 1
      asunto:
        "Publicar tres días seguidos y después desaparecer un mes",
      caso:
        "Un ejemplo de lo que se puede hacer: en vez de buscar un rato libre cada día para publicar, una vez al mes revisas y apruebas las publicaciones del mes completo, y cada una sale sola el día y la hora que le toca. Lo que no apruebas, no se publica.",
      idea:
        "Esta semana elige un día fijo y deja listas cuatro publicaciones de una vez. Si tienes cuenta de empresa en Instagram o página en Facebook, puedes dejarlas programadas ahí mismo, sin pagar nada.",
      pilar: 1,
      confirmado: true,
    },
    {
      // b05 · pilar 1
      asunto:
        "El trabajo que quedó bien y nadie vio",
      caso:
        "Un ejemplo de lo que se puede hacer: en vez de que las fotos de un trabajo terminado queden guardadas donde nadie más las ve, al cerrar el trabajo se arma un borrador de publicación con esas fotos y un texto corto de lo que se hizo. Tú lo revisas y decides si se publica.",
      idea:
        "Esta semana elige un trabajo que te haya quedado bien y escribe en tres líneas qué pedía el cliente, qué hiciste y cómo quedó. Antes de publicarlo, pídele permiso y tapa en las fotos nombres, direcciones, patentes y caras de personas.",
      pilar: 1,
      confirmado: true,
    },
  ],
  otro: [
    {
      // b06 · pilar 1
      asunto:
        "Los clientes que llaman para preguntar en qué va lo suyo",
      caso:
        "Un ejemplo de lo que se puede hacer: en vez de que el cliente tenga que llamar para saber cómo va su pedido o su trámite, cada vez que avanza de etapa le llega un mensaje corto que dice en cuál está y qué sigue. Si igual quiere hablar con una persona, puede.",
      idea:
        "Esta semana escribe las etapas de un trabajo tuyo, de principio a fin, con las palabras que usarías con un cliente. La próxima vez que uno avance, avísale por WhatsApp.",
      pilar: 1,
      confirmado: true,
    },
    {
      // b07 · pilar 1
      asunto:
        "Los papeles que el cliente siempre queda debiendo",
      caso:
        "Un ejemplo de lo que se puede hacer: en vez de pedir por WhatsApp un papel a la vez y perder días esperando, al cliente le llega la lista completa de lo que tiene que mandar y, si falta algo, recibe recordatorios automáticos hasta que esté todo. Tu equipo empieza cuando ya no falta nada.",
      idea:
        "Esta semana escribe todo lo que necesitas de un cliente para empezar y mándaselo al próximo en un solo mensaje. Después cuenta cuántas veces tuviste que volver a pedirle algo.",
      pilar: 1,
      confirmado: true,
    },
  ],
};

/**
 * El bloque genérico mientras no hay casos confirmados (Spec §2.7.1): asunto y caso del genérico del correo 2 de la
 * S1 y la idea de `s2-e2` (supuesto S3 de RN-27).
 */
function genericoS3(): ContenidoS3 {
  const generico = varianteCorreo2(undefined);
  return {
    asunto: generico.asunto,
    caso: generico.bloque,
    negrita: IDEA_MIENTRAS_TANTO.negrita,
    idea: IDEA_MIENTRAS_TANTO.p,
  };
}

/** El elemento `n` (desde 0) de la lista, volviendo a empezar por el primero al terminar. */
function enRonda<T>(lista: readonly T[], n: number): T | undefined {
  if (lista.length === 0) return undefined;
  const entero = Number.isFinite(n) ? Math.trunc(n) : 0;
  return lista[((entero % lista.length) + lista.length) % lista.length];
}

/**
 * El contenido número `n` (desde 0) de S3 o del boletín. Con proceso, el `n`-ésimo entre los confirmados de ese
 * proceso; sin proceso, la rotación general: el `n`-ésimo entre todos los confirmados, en el orden de `PROCESOS` y,
 * dentro de cada proceso, en el del catálogo, igual para todos. Sin ninguno confirmado, el bloque genérico.
 */
export function contenidoS3(n: number, proceso: Proceso | undefined, catalogo: CatalogoS3 = CATALOGO_S3): ContenidoS3 {
  const entradas = proceso ? catalogo[proceso] : PROCESOS.flatMap((p) => catalogo[p]);
  const elegido = enRonda(
    entradas.filter((e) => e.confirmado),
    n,
  );
  if (!elegido) return genericoS3();
  return { asunto: elegido.asunto, caso: elegido.caso, idea: elegido.idea };
}

/** Vista previa fija y línea final del quincenal (diseño §6.4). */
const VISTA_PREVIA_QUINCENAL_S3 = "Un caso y una idea, en dos minutos de lectura.";
const CIERRE_QUINCENAL_S3 =
  "Recibes esto porque pediste ideas y casos de automatización. Te das de baja en un clic abajo.";

/** Arma el correo quincenal de S3 con su contenido (diseño §6.4). Sin botón de agenda: la venta va en la invitación. */
export function armarQuincenalS3(contenido: ContenidoS3, d: DatosCorreo): CorreoArmado {
  const idea: Bloque = contenido.negrita ? { negrita: contenido.negrita, p: contenido.idea } : { p: contenido.idea };
  return armarMarketing(contenido.asunto, VISTA_PREVIA_QUINCENAL_S3, [{ p: contenido.caso }, idea], d, CIERRE_QUINCENAL_S3);
}

/** La invitación bimestral (diseño §6.5, literal). Sale como `s3-e<n>`, en los turnos 5, 9, 13… de la misma cuenta. */
const INVITACION_S3: PlantillaCorreo = {
  asunto: (d) => (d.nombre ? `${d.nombre}, ¿lo vemos juntos en 30 minutos?` : "¿Lo vemos juntos en 30 minutos?"),
  vistaPrevia: "Gratis, por videollamada, sin preparar nada.",
  cuerpo: (d) => [
    {
      p: conEmpresa(
        d,
        "Te he mandado ideas y casos estos meses. Si quieres verlo aplicado a {empresa}, hacemos un diagnóstico de 30 minutos por videollamada: revisamos cómo trabajan hoy y te vas con las 3 tareas que más conviene automatizar y por cuál partir.",
        "Te he mandado ideas y casos estos meses. Si quieres verlo aplicado a tu empresa, hacemos un diagnóstico de 30 minutos por videollamada: revisamos cómo trabajan hoy y te vas con las 3 tareas que más conviene automatizar y por cuál partir.",
      ),
    },
    { p: "Es gratis, no tienes que preparar nada y no hay nada que firmar después." },
    { boton: "Elegir mi hora" },
  ],
};

/** Arma la invitación bimestral de S3, con el botón «Elegir mi hora» al enlace de agenda y el pie legal con la baja. */
export function armarInvitacionS3(d: DatosCorreo): CorreoArmado {
  return armarMarketing(INVITACION_S3.asunto(d), INVITACION_S3.vistaPrevia, INVITACION_S3.cuerpo(d), d);
}

// ---------------------------------------------------------------------------------------------
// Boletín mensual de S4 y del pie del sitio (diseño §6.6 · Spec RF-66). Cuándo sale lo decide la app en otro archivo.
// ---------------------------------------------------------------------------------------------

const MESES = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
] as const;

/** Año y mes (1 a 12) de una fecha en hora de Chile. */
function mesEnChile(ahora: Date): { anio: number; mes: number } {
  const partes = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Santiago",
    year: "numeric",
    month: "numeric",
  }).formatToParts(ahora);
  return {
    anio: Number(partes.find((p) => p.type === "year")?.value),
    mes: Number(partes.find((p) => p.type === "month")?.value),
  };
}

/** Código del boletín del mes en hora de Chile: su etiqueta, su `utm_content` y su fila en `correo_eventos`. */
export function codigoBoletin(ahora: Date): string {
  const { anio, mes } = mesEnChile(ahora);
  return `boletin-${anio}-${String(mes).padStart(2, "0")}`;
}

/** Comienzo del asunto (el mes va al final), vista previa y línea final del boletín (diseño §6.6, literal). */
const ASUNTO_BOLETIN = "Una idea de automatización para tu pyme · ";
const VISTA_PREVIA_BOLETIN = "Qué se puede automatizar y qué puedes probar esta semana.";
const CIERRE_BOLETIN = "Recibes esto porque pediste ideas y casos de automatización. Te das de baja en un clic abajo.";

/**
 * Arma el boletín del mes (diseño §6.6): el caso del mes y la idea para copiar, sin botón de agenda ni oferta. El
 * contenido es el de la rotación general del banco de S3, igual para todos (Respuesta RF-66 · P4): el mes `m` del año
 * `a` en Chile lleva la entrada `a × 12 + m − 1` entre las confirmadas; sin ninguna, el bloque genérico. El proceso de
 * la persona no cuenta. El asunto del banco no se usa: el del boletín es fijo, con el mes.
 */
export function armarCorreoBoletin(ahora: Date, d: DatosCorreo, catalogo: CatalogoS3 = CATALOGO_S3): CorreoArmado {
  const { anio, mes } = mesEnChile(ahora);
  const contenido = contenidoS3(anio * 12 + mes - 1, undefined, catalogo);
  const idea: Bloque = contenido.negrita ? { negrita: contenido.negrita, p: contenido.idea } : { p: contenido.idea };
  return armarMarketing(
    `${ASUNTO_BOLETIN}${MESES[mes - 1]}`,
    VISTA_PREVIA_BOLETIN,
    [{ p: contenido.caso }, idea],
    d,
    CIERRE_BOLETIN,
  );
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

// ---------------------------------------------------------------------------------------------
// Aviso al dueño cuando la copia del estado de S1 se rinde (Spec RF-96, diseño §6.9)
// ---------------------------------------------------------------------------------------------

/**
 * Asunto, cuerpo y pasos del aviso, literales del diseño §6.9. Es de servicio, como el de asistencia: va a
 * `EMAIL_AVISOS_DUENO`, sin pie y sin baja. El motivo es la columna `error` de la salida fallida; sin ella, `sinMotivo`.
 */
export const avisoImportacionS1 = {
  asunto: "Los correos de seguimiento del Diagnóstico están detenidos",
  introduccion:
    "La copia del estado de la S1 desde el CRM falló 5 veces seguidas y la cola dejó de intentarla. Mientras no se haga, no sale ningún correo de seguimiento del Diagnóstico, ni el boletín.",
  rotulo: "Motivo del último intento",
  sinMotivo: "sin detalle",
  titulo: "Para reintentarla:",
  pasos: [
    "1. Corrige primero el motivo de arriba.",
    "2. En Supabase, abre SQL Editor y New query, pega esta línea y aprieta Run:",
  ],
  sql: "update public.salidas set estado = 'pendiente', intentos = 0 where clave = 'crm:importar_estado_s1';",
  ultimoPaso: "3. La cola vuelve a intentarla en su próxima pasada, dentro de 10 minutos.",
  cierre:
    "Este aviso llega una sola vez. Si después de reintentarla vuelve a fallar, no llega otro: el motivo queda en los logs de Railway.",
} as const;

/**
 * Arma el aviso de RF-96 con el motivo del último intento. El motivo viene de la base y se muestra escapado en el HTML:
 * nunca entra crudo al correo. Sin motivo (vacío o solo espacios) va «sin detalle», igual que `cuerpoIntentoFallido`.
 */
export function armarAvisoImportacionS1(motivo: string): AvisoArmado {
  const t = avisoImportacionS1;
  const detalle = motivo.trim() || t.sinMotivo;
  const lineas = [t.introduccion, `${t.rotulo}: ${detalle}`, t.titulo, ...t.pasos, t.sql, t.ultimoPaso, t.cierre];

  const html = [
    ABRE_HTML,
    `<title>${escapar(t.asunto)}</title></head>`,
    '<body style="margin:0;padding:0;background:#f5f7fa">',
    CUERPO_HTML,
    ...lineas.map((linea) => `<p style="${ESTILO_P}">${escapar(linea)}</p>`),
    "</div></body></html>",
  ].join("");

  return { asunto: t.asunto, texto: lineas.join("\n\n"), html };
}
