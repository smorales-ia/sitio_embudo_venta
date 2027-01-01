# Recepción · tarea #152 (tanda B · S2, asistencia en un clic y correos de la cita)

**Interfaz:** `APP` (App, Next.js y `src/lib/`) · **Tipo:** `feat` · **Scope:** `embudo-iapro`

**Modo:** tanda (sin «Llave de tanda» en la cabecera de `issue.md`: es una tanda de producto, no de la fábrica).

## Requisitos

| Requisito | Qué dice | Dónde (Spec v0.4.0) |
|---|---|---|
| RF-63 | Asistencia a la reunión en un clic, sin tocar el CRM: 30 min | línea 208 (§2.7) |
| RF-64 | Segmento S2 (agendó): ningún correo antes de la cita (RN-26) | línea 209 (§2.7) |
| RN-26 | S2 no manda ningún correo entre la reserva y el fin de la cita | línea 217 (§2.7) |
| RN-13 | Los enlaces de los correos llevan token `<id>.<firma>` (aquí, un propósito propio de asistencia) | línea 193 (§2.6) |
| RF-61, RF-62 | Motor único y segmentos: base de esta tanda (tanda A) | líneas 206 y 207 (§2.7) |
| §2.7.1 | Textos de S2, S3, S4 y del aviso de asistencia (la Spec los remite al diseño) | línea 220 (4 líneas, §2.7.1) |

El mapa no marca ⚠ en estos IDs. Los textos literales no están en la Spec: salen de
`docs/campana-marketing/01-diseno-construccion.md` §6.1 a §6.3, §6.7 y §6.8 (diseño de la campaña, que el issue nombra).

Lo que la tanda toca de la Spec, sin cambiar la Spec: el aviso al dueño por la cola (RF-44, `src/lib/salidas.ts`)
y la pantalla `/cita/asistencia`.

## Bloques de la tanda

| k | Bloque | RF | Base |
|---|---|---|---|
| 1 | textos de S2 y del aviso de asistencia | RF-64 | sí |
| 2 | asistencia en un clic: token, aviso y pantalla | RF-63 | no |
| 3 | rama de S2 y silencio hasta el fin de la cita | RN-26 | no |
| 4 | integración | INT-1 | no |

Orden: el de `issue.md` («Orden sugerido»), con la integración al final. El bloque 1 es base porque las
pruebas de los bloques 2 y 3 comparan contra esos textos.

## Archivos probables

| Ruta | Estado | Por qué |
|---|---|---|
| `src/content/email-campana.ts` | a crear | textos de S2 y del aviso (RO-03: prueba «tal cual» contra el diseño §6) |
| `src/content/email-campana.test.ts` | a crear | prueba «tal cual» de cada texto (RO-03) |
| `src/content/email-s1.ts` y `src/content/email-escritura.ts` | existen | patrón de contenido de correos a seguir; no se tocan |
| `src/lib/email/token.ts` | existe | token con propósito propio de asistencia (RN-13); no reutilizar el de baja ni el de agenda |
| `src/lib/email/token.test.ts` | existe | pruebas de los propósitos del token |
| `src/app/api/cita/asistencia/route.ts` | a crear | `POST` idempotente que marca `asistio` (el `GET` no escribe) |
| `src/app/api/cita/asistencia/route.test.ts` | a crear | prueba del `POST`, del `GET` sin marca y de la idempotencia |
| pantalla `/cita/asistencia` (`src/app/cita/asistencia/**`) | a crear | resultado del clic, textos de §6.8 (no hay carpeta `src/app/cita/` hoy) |
| `src/lib/correos/motor.ts` y `src/lib/correos/segmentos.ts` | existen (tanda A) | rama de S2 y silencio (RN-26) se apoyan en el motor único |
| `src/lib/correos/secuencia-s2.ts` (y su test) | a crear | los tres correos `s2-e1`, `s2-e2`, `s2-e3` (diseño §6.1 a §6.3) |
| `src/lib/salidas.ts` | existe | encolar el aviso `correo` a `EMAIL_AVISOS_DUENO` (RF-44); tocar solo lo necesario |
| `supabase/migrations/20261230120000_campana_segmentos.sql` | existe, aplicada | ya agrega `asistio`, `asistio_en` y `asistio_aviso_en`: esta tanda no necesita migración nueva |

## Riesgo previsible

- **Medio:** `src/app/api/cita/asistencia/route.ts` es capa de servidor (`src/app/api/**`). Si el bloque 2 toca
  `src/lib/salidas.ts`, también medio (cola de salida, RF-44).
- **Alto si se toca:** `docs/brain/INDICE.md` (si el bloque de integración agrega filas al índice) y
  `docs/_md/**` (no debe tocarse: la Spec no cambia).
- Ninguna ruta del candado de agentes (`.claude/`, `.github/`, `*.check.mjs`, `FIJAS`) aparece en el alcance.
- No hay workflow nuevo de n8n en el alcance: la rama S2 corre en la app. Si alguien lo pide en n8n, sube a alto.
- Nada de `NEXT_PUBLIC_` ni de secretos: `EMAIL_AVISOS_DUENO` es variable del servidor, no secreta.

## Pedidos hermanos (DF-063)

| #N o «sin número» | qué se le deja | cita |
|---|---|---|
| tanda A (#151) | motor único, segmentos y columnas `asistio*` (ya están en el árbol y en la migración del 30-dic-2026) | `issue.md` «Orden» y `docs/campana-marketing/02-plan-construccion-tandas.md` líneas 79 a 101 |
| tanda C (sin número todavía) | S3 (cada 15 días) y S4 (boletín): la cadencia que sigue a S2 | `docs/campana-marketing/02-plan-construccion-tandas.md` §Tanda C (línea 104) |

El paso de S2 a S3 a los 15 días sin respuesta sí está en esta tanda (diseño §3, línea 122, y plan línea 99):
solo la transición. La cadencia de S3 queda en la tanda C.

## Dudas

1. **RF-64 se reparte:** los textos de S2 van en el bloque 1 y el silencio hasta la cita (RN-26) en el bloque 3. Cada
   RF tiene que estar en un solo bloque: el redactor decide si el silencio sigue en RF-64 (bloque 3) y el bloque 1
   queda con sus textos como base sin RF propia. Suposición: RF-64 va en el bloque 1 y RN-26 en el 3.
2. **Tanda A:** el issue pide empezar cuando la tanda A esté mezclada en `dev`. El código de la tanda A está en el
   árbol (`src/lib/correos/motor.ts`, `segmentos.ts`, la migración del 30-dic-2026). No pude confirmar el merge en
   `dev` desde esta sesión (no hay Bash): lo confirma el director antes de lanzar la construcción.
3. **Transición a S3 a los 15 días:** el issue la pide en esta tanda, pero la cadencia de S3 es de la tanda C. Supuesto
   escrito: esta tanda cambia `correo_secuencia` a S3 y no envía nada de S3.
4. **Textos:** el diseño §6 es la fuente de los textos. Cualquier texto que la prueba «tal cual» no encuentre en
   el diseño va a Dudas, no se inventa.

Sin decisión de producto pendiente: el descarte, el consentimiento y las reglas de S2 vienen cerrados en la Spec
(RN-26) y en el diseño. No hay `BLOQUEADO`.

## Adjuntos

No hay `<T>/adjuntos/INDICE.md`: no hay adjuntos en este pedido.
