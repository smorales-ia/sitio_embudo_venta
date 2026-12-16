# Tanda #74 · Tanda: escritura B · landing /escritura, flujo por pasos, demo y avisos

<!-- Lo escribe scripts/fabrica/estado.mjs en cada paso de la tanda (DF-041): no se edita a mano. -->

- **Fase:** specs · **Etapa:** pruebas
- **Bloques:** 7 · listos 0 · parciales 0 · bloqueados 0 · por hacer 7
- **Detenida:** terminó la fase «solo specs». La construcción empieza cuando Sergio responde las preguntas de abajo.
- **Cómo responder:** edita el texto del issue y agrega al final una sección `## Respuestas` con una línea por pregunta («RF-53 · P2: solo horas»; la factory no lee comentarios); después quita la etiqueta «revision-responsable» de este PR. Cada respuesta manda sobre lo que la spec suponía: la factory rehace todas las specs con ellas antes de construir.

## Bloques
| k | Bloque | RF | Base | Etapa | Resultado | Vueltas | Causa |
|---|---|---|---|---|---|---|---|
| 1 | textos y landing | RF-45 | sí | spec | — | 0 | — |
| 2 | calificación de la oferta | RN-17 | no | spec | — | 0 | — |
| 3 | flujo y preguntas | RF-46 | sí | spec | — | 0 | — |
| 4 | agenda y citas | RF-47 | no | spec | — | 0 | — |
| 5 | avisos al prospecto y al dueño | RF-48 | no | spec | — | 0 | — |
| 6 | gracias y menú | RF-49 | no | spec | — | 0 | — |
| 7 | integración | INT-1 | no | spec | — | 0 | — |

## Specs de la fase «solo specs»
| RF | Bloque | Spec | Causa |
|---|---|---|---|
| RF-45 | 1 | lista | — |
| RN-17 | 2 | lista | — |
| RF-46 | 3 | lista | — |
| RF-47 | 4 | lista | — |
| RF-48 | 5 | lista | — |
| RF-49 | 6 | lista | — |
| INT-1 | 7 | lista | — |

## Preguntas para Sergio
- **RF-45** · P1 · ¿Los `utm_*` del enlace «Probar gratis 14 días» de la landing son los de la visita (o `sitio_web` / `referral` / `escritura` sin ellos), igual que la demo? · **Bloquea:** no · **Se resuelve con:** Spec RF-54 (deja «…» en los valores) y RF-45; mientras, S2.
- **RN-17** · P1 · Al calificar en la oferta `escritura`, ¿la app pone `etapa_venta = calificado`? RN-17 no lo dice y ninguna RF lo asigna; RN-18 solo fija el orden de las etapas y RF-47 vuelve a `calificado` al cancelar. Este bloque no lo hace · **Bloquea:** no · **Se resuelve con:** Spec §6.4 RN-17 y §6.5 RN-18 (decisión de Sergio; la tanda C, RF-51 y RN-18, es la que mueve etapas).
- **RN-17** · P2 · El botón a la prueba gratis del descarte (C8) y el de la landing (RF-45, bloque 1) deben llevar al mismo destino (`<saasEscrituraUrl>/crear-cuenta`). Si la spec de RF-45 elige otro, el bloque de integración (INT-1) los iguala con la ruta de Spec RF-54 · **Bloquea:** no · **Se resuelve con:** Spec §6.7 RF-54.
- **RF-46** · P1 · Sergio respondió en #66 (RF-42 · P1) «la oferta más reciente manda», pero la Spec RF-46 dice que `/empezar` no cambia y RF-42 que la oferta se escribe solo si viene: quien pasa por `/escritura/empezar` y después por `/empezar` con el mismo correo queda con `oferta = escritura`. ¿Debe `/empezar` mandar `oferta: "diagnostico"`? · **Bloquea:** no (gana la Spec en este bloque: C9 y C12) · **Se resuelve con:** respuesta de Sergio en el issue; si dice que sí, es un cambio de una línea en `flujoDiagnostico` y en el caso C9, y la Spec RF-46 cambia su «no cambia».
- **RF-46** · P2 · Para la agenda de la oferta, el diseño §12.5 dice «sinConfigurar: los de `landing.ts`», cuyo texto termina «… coordinar la hora de tu diagnóstico». ¿Se acepta la palabra «diagnóstico» en el aviso de la oferta o lleva un texto propio? · **Bloquea:** no (es del bloque 4, RF-47) · **Se resuelve con:** respuesta de Sergio y diseño §12.5.
- **RF-47** · P1 · Si alguien reserva en Calendly sin haber dejado sus datos en el formulario (su email no está en Supabase), ¿su cita queda solo en HubSpot, como hoy, o también se guarda en Supabase creando el lead? · **Bloquea:** no · **Se resuelve con:** Spec RN-05 («sin aceptar la política de privacidad no se guarda ningún dato de contacto»); supuesto de C13 (solo HubSpot y una línea en los logs).
- **RF-48** · P1 · ¿Los recordatorios de la demo quedan al pie de la letra de §12.6 (S2: «Te recordamos tu demo de automatización con IA…», más «Ten a mano una operación tuya.» y manteniendo «Para aprovechar los 30 minutos, piensa en 1 o 2 tareas repetitivas…»), o prefieres que digan «tu demo de Escritura en un clic» y que «Ten a mano una operación tuya.» reemplace la línea de las tareas repetitivas? · **Bloquea:** no · **Se resuelve con:** respuesta de Sergio en el issue (`docs/embudo-escritura/01-diseno-construccion.md` §12.6, última viñeta)
- **RF-48** · P2 · ¿El correo «Demo cancelada · {estudio}» lleva en el cuerpo nombre, estudio, email y celular (S3), o algo más (la fecha y hora de la demo cancelada)? · **Bloquea:** no · **Se resuelve con:** respuesta de Sergio en el issue (§12.6 solo fija el asunto)
- **RF-49** · P1 · ¿La tanda D (RF-54, RF-56) ya tiene número de issue, para citarla con `→ #N` en el NO? · **Bloquea:** no · **Se resuelve con:** `docs/embudo-escritura/02-plan-construccion-tandas.md` §Tanda D (hoy sin número).
- **RF-49** · P2 · ¿El orden del menú (S5) está bien, con «Escritura en un clic» antes de «Contacto»? · **Bloquea:** no · **Se resuelve con:** Sergio en la revisión del PR.
- **INT-1** · P1 · ¿El botón de la fachada del video en `/escritura/gracias` dice «Ver el video»? Ese texto está solo en el diseño §10 (página de videos), no en §12; la Spec RF-45 exige que cada texto de `src/content/escritura.ts` esté «tal cual en 01-diseno-construccion.md §12» (RF-45 · C1), y RF-49 · C3 y S8 lo ponen en `escritura.ts` y cambian esa prueba para comparar contra el documento entero. Las dos specs no pueden pasar a la vez: el auditor marcará una · **Bloquea:** no (INT-1 no lo prueba; sí lo tiene que contestar Sergio antes de construir el bloque 6) · **Se resuelve con:** respuesta de Sergio en el issue: (a) sumar «Ver el video» a la lista de gracias del diseño §12.5, o (b) aceptar que la prueba de RF-45 compare con todo el documento (y la Spec RF-45 lo diga).
- **INT-1** · P2 · ¿A dónde va «Probar gratis 14 días» antes de la tanda D? La Spec RF-54 dice que la landing, el descarte y `/escritura/gracias` usan el mismo enlace de entrada `<saasEscrituraUrl>/crear-cuenta?origen=embudo…` (diseño §9.1); hoy RF-45 · C5 lo arma así (sin `l`), RN-17 · C8 va a `<saasEscrituraUrl>/crear-cuenta` sin `origen` ni UTM y RF-49 · C6 va a `<saasEscrituraUrl>` tal cual. C15 solo prueba lo que las tres comparten (la misma URL base y ningún dato personal) · **Bloquea:** no · **Se resuelve con:** Spec RF-54 (manda: el mismo enlace de entrada); propuesta para la ronda de respuestas: que RN-17 · C8 y RF-49 · C6 usen `enlacePruebaEscritura` de RF-45 (sin `l` hasta RF-54).
- **INT-1** · P3 · En `/escritura/empezar` y `/escritura/gracias` el logo «iapro» del encabezado lleva a `/empezar`, el embudo del Diagnóstico (`src/components/SiteHeader.tsx`, línea 55). ¿Debe llevar a `/escritura` en las páginas de la oferta? · **Bloquea:** no · **Se resuelve con:** decisión de Sergio (la Spec §6.2 y §6.4 no lo dicen; lo dejan a INT-1 `01-spec-RF-46.md` §8 y `01-spec-RF-49.md` §8).
