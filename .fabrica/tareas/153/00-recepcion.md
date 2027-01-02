# Recepción · #153 · Tanda: campaña de correo C · S3, S4 y el boletín mensual

- **Interfaz:** `APP` (scope `embudo-iapro`)
- **Tipo de commit:** `feat`
- **Modo:** tanda (sin llave de tanda: la cabecera de `issue.md` no trae «Llave de tanda»).
- **Requisitos (Spec 0.4.0, §2.7, líneas 200 a 225 del documento):** RF-65, RF-66, RF-97, RN-27.
  - RF-65 · Segmento S3 · Spec §2.7 línea 210 · un correo cada 15 días con caso e idea por proceso; invitación cada 2 meses; pausa a los 90 días sin clic.
  - RF-66 · Segmento S4 y boletín mensual (cierra TBD-16) · Spec §2.7 línea 211 · alta desde el pie con `POST /api/lead`, sin preguntas ni teléfono.
  - RF-97 · Medición de S2, S3 y S4 en `POST /api/email/brevo` · Spec §2.7 línea 213. Decidido por Sergio el 31-dic-2026 (texto de la Spec). Sin migración.
  - RN-27 · La baja manda · Spec §2.7 línea 220.
  - Textos: Spec §2.7.1 (línea 222, 3 líneas): `src/content/email-campana.ts`, con los textos literales de `docs/campana-marketing/01-diseno-construccion.md` §6 y los casos de `docs/contenido/guiones.md`.
  - Sin ⚠ en el mapa para estos IDs.

## Bloques de la tanda
| k | Bloque | RF | Base |
|---|---|---|---|
| 1 | la baja manda y los textos de S3, S4 y el boletín | RN-27 | sí |
| 2 | S3: cadencia, casos, invitación y pausa a 90 días | RF-65 | no |
| 3 | S4 y boletín mensual, con su alta desde el pie del sitio | RF-66 | no |
| 4 | medición de S2, S3 y S4 en el webhook de Brevo | RF-97 | no |
| 5 | integración | INT-1 | no |

Nota: el orden sugerido del issue pone los textos como base y no nombra RF-97; RF-97 va en su propio bloque (4) porque el issue la pide en «Requisitos» y su tarea es independiente de la cadencia de S3. Cada RF va en un solo bloque (RF-66 incluye su alta: no se parte).

## Archivos probables
| Ruta | Estado | Por qué |
|---|---|---|
| `src/content/email-campana.ts` | existe | textos de S3, S4 y el boletín (§2.7.1) |
| `src/content/email-campana.test.ts` | existe | prueba «tal cual» de los textos (RO-03) |
| `src/lib/correos/secuencia-diagnostico.ts` | existe | motor de S2 a S4: cadencia, pausa a 90 días, invitación bimestral, boletín |
| `src/lib/correos/secuencia-diagnostico.test.ts` | existe | pruebas de RF-65, RF-66, RN-27 (con reloj y `fetch` simulados) |
| `src/lib/correos/segmentos.ts` | existe | transiciones a `s3` y `s4` y baja (RN-24, RN-27) |
| `src/lib/correos/motor.ts` | existe | motor común que se reutiliza (no duplicar lógica) |
| `src/lib/correos/secuencia-escritura.ts` | existe | `codigoCorreoDelEvento` (línea 734) y `salidaSe` (línea 326): RF-97 |
| `src/lib/email/rutas.ts` y `src/lib/email/rutas.test.ts` | existen | webhook de Brevo `POST /api/email/brevo`: etiquetas `s2-e<n>`, `s3-e<n>`, `s4-e<n>` (RF-97) y baja (RN-27) |
| `src/lib/lead.ts` y `src/lib/lead.test.ts` | existen | alta del boletín: `calificacion = no_es_para_ti`, `correo_secuencia = s4`, sin teléfono ni preguntas (RF-66) |
| `src/app/api/lead/route.ts` | existe | `POST /api/lead` recibe el alta del pie (capa de servidor: riesgo medio) |
| `src/components/SiteFooter.tsx` | existe | pie del sitio, donde va el formulario del boletín (solo email y casilla de marketing) |
| formulario del boletín en el pie (componente propio) | a crear | no existe todavía; nombre a elegir por el constructor dentro de `src/components/` |
| `docs/contenido/guiones.md` | existe | fuente de los casos e ideas que rota S3 (solo lectura) |

No se toca: `content/legal/privacidad.md` (Brevo ya está, TBD-12), ni `.github/`, `.claude/`, `*.check.mjs`, ni la Spec ni el mapa.

## Riesgo previsible
- **Correo saliente y consentimiento (Ley 21.719):** la campaña manda correos a personas. El plan de tandas (`docs/campana-marketing/02-plan-construccion-tandas.md` §1) fija «riesgo alto siempre» para esta campaña. El revisor de riesgo decide; no lo bajamos aquí.
- **Capa de servidor:** `src/app/api/lead/route.ts` cambia para el alta del boletín → medio como mínimo (contrato de riesgo).
- **Cola de salida:** S3 y S4 salen por `salidas` (destino `correo`). Cambiar lo que se encola puede mandar dos veces o dejar de mandar; `src/lib/salidas.ts` es riesgo medio por `riesgo.reglas_proyecto` si se toca (no se prevé tocarlo).
- **Dependencia de columnas:** S3 usa `correo_pausado_en` y `boletin_ultimo_envio`, que crea la migración de la tanda A (`supabase/migrations/20261230120000_campana_segmentos.sql`). Esa migración se aplica a producción solo en la última tanda; las pruebas usan `fetch` simulado y no lo ven.
- **Candado:** ninguna ruta de la tanda cae en `.claude/`, `.github/` ni en tests `*.check.mjs`. Sin bloqueo de candado previsto.

## Pedidos hermanos
| # o «sin número» | Qué se le deja | Cita |
|---|---|---|
| #151 (tanda A) | RF-61, RF-62, RN-24, RN-25: el motor, el segmento y la frecuencia sobre los que S3 corre. Su estado es `cerrada` | Spec §2.7 líneas 206, 207, 217, 218 · `.fabrica/tareas/151/estado.json` |
| #152 (tanda B) | RF-63, RF-64 y RN-26. En su `tanda.md`, los bloques 3 (rama de S2) y 4 (integración) quedaron PARCIAL/bloqueada | Spec §2.7 líneas 208, 209, 219 · `.fabrica/tareas/152/tanda.md` |
| #152, bloque 3 | El webhook de Brevo no reconoce `s2-e<n>` (`secuencia-escritura.ts:734`). Ese arreglo pasa a esta tanda como RF-97 | Spec §2.7 línea 213 |

Ningún alcance de esta tanda queda sin dueño.

## Dudas
1. **Orden de mezcla (no frena):** el issue dice «Empieza cuando la tanda B esté mezclada en dev». El `tanda.md` de #152 muestra fase `cerrada`, pero con los bloques 3 y 4 PARCIAL/bloqueada. Sergio debe confirmar que el PR de #152 está mezclado en `dev` completo antes de poner la etiqueta `fabrica` a #153; si no, la construcción de RF-97 choca con `secuencia-escritura.ts`. La recepción no pudo verificar el estado de `dev` (sin acceso a git en esta sesión).
2. **Casos reales (no frena):** un caso de `docs/contenido/guiones.md` solo se envía con `confirmado: true`; mientras tanto va el bloque genérico (Spec §2.7.1). Lo confirma Sergio en la última tanda. No cambia el alcance de esta tanda.
3. **Textos de S3, S4 y del boletín (RO-03):** cada texto se prueba contra su documento de origen. Los casos salen de `docs/contenido/guiones.md`; los textos de S3, S4 y el boletín, de `docs/campana-marketing/01-diseno-construccion.md` (el redactor fija la sección exacta). Si la fuente no es la misma, el redactor lo separa en su spec.
4. **Formulario del pie (no frena):** el texto y el diseño del formulario del boletín los fija `docs/campana-marketing/01-diseno-construccion.md` (§8 según el issue). El redactor lo toma de ahí, literal.

Ninguna duda es decisión de producto: no hay `BLOQUEADO`.
