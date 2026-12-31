# Recepción · #151 · Tanda: campaña de correo A · un solo motor (S1 a Supabase y el segmento)

**Interfaz:** `APP` (embudo-iapro, todo el producto · transversal no aplica).
**Tipo:** `feat` · **scope:** `embudo-iapro`.
**Modo:** tanda (fase «solo specs»). Sin llave de tanda (la cabecera del issue no la trae).

## Requisitos

| ID | Qué pide | Spec (mapa) |
|---|---|---|
| RF-61 | Un solo motor de correo (cierra TBD-20): S1 pasa a `leads.correo_*` y `correo_eventos` con el modelo de RF-53, sale por la cola (salida `correo`, tipo `secuencia`, etiqueta `s1-e<n>`); las 9 `iapro_email_*` e `iapro_interes` quedan como copia que escribe la salida `crm`; RF-34 y RF-35 se retiran; migración `supabase/migrations/20261230120000_campana_segmentos.sql` | §2.7, línea 204 (1 línea de tabla) · ⚠ el mapa marca «retirada» en la columna de estado de la fila; la Spec dice `pendiente` (se lee como pendiente) |
| RF-62 | `src/lib/correos/segmentos.ts` calcula el segmento de cada lead `diagnostico` (RN-24) y lo guarda en `leads.correo_secuencia`; sin consentimiento, `ninguna`; cada cambio deja fila en `lead_eventos` y encola la copia al CRM | §2.7, línea 205 |
| RN-24 | Un solo segmento por persona (`s1`…`s4`, `ninguna`), decidido por la app; transiciones de cita (agenda → `s2`, cancela → `s1` o `s3`) | §2.7, línea 213 |
| RN-25 | Frecuencia máxima de un correo de marketing cada 2 días, sumando todos los segmentos y las dos ofertas; recordatorios (§2.4) no cuentan | §2.7, línea 214 |

Sección §2.7 completa: línea 198, 24 líneas. Lo que el motor reutiliza: RF-53 (§6.6, línea 346) y RF-44 (§6.3, línea 309), ya construidos. RN-10 y RN-11 (mínimos y horario, §2.6, líneas 187-189) siguen valiendo.

Diseño: `docs/campana-marketing/01-diseno-construccion.md` §0 a §4 (decisiones D1 a D8, segmentos, transiciones, datos nuevos). Manda la Spec.

## Bloques de la tanda

| k | Bloque | RF | Base |
|---|---|---|---|
| 1 | un solo motor de S1 (migración y copia) | RF-61 | sí |
| 2 | segmentos y transiciones | RF-62, RN-24 | no |
| 3 | frecuencia y copia al CRM | RN-25 | no |
| 4 | integración | INT-1 | no |

Nota: el orden sugerido del issue tenía cuatro pasos antes de integración; RF-61 es una sola RF y no puede partirse entre bloques (una RF por bloque), así que sus pasos 1 y 2 van juntos en el bloque 1.

## Archivos probables

| Ruta | Estado | Por qué |
|---|---|---|
| `supabase/migrations/20261230120000_campana_segmentos.sql` | a crear | Copia de las 9 `iapro_email_*` e `iapro_interes` a `leads.correo_*` por email, antes del motor nuevo; grants a `service_role`; riesgo alto |
| `supabase/migrations/20261214120000_embudo_escritura.sql` | existe | Define `correo_secuencia`, `correo_paso`, `correo_estado`, `correo_*`, `correo_eventos` (lectura) |
| `src/lib/correos/secuencia-escritura.ts` (+ `.test.ts`) | existe | Motor de RF-53, que S1 reutiliza; si hace falta se extrae lo común |
| `src/lib/correos/motor.ts` | a crear | Lógica común de las dos secuencias (solo si la extracción lo pide) |
| `src/lib/correos/segmentos.ts` (+ `.test.ts`) | a crear | RF-62 y RN-24 |
| `src/lib/correos/secuencia-diagnostico.ts` (+ `.test.ts`) | a crear | Secuencia S1 sobre Supabase con la cola (RF-61, RN-25) |
| `src/lib/email/rutas.ts` (+ `.test.ts`) | existe | Escribe hoy las `iapro_email_*` en HubSpot y atiende RF-34/35: se retira lo de RF-34/35 y queda RF-36 a RF-38 |
| `src/lib/email/secuencia.ts` (+ `.test.ts`), `src/lib/email/n8n.test.ts` | existe | Motor viejo de S1 y prueba de copia del workflow; se retiran con RF-34/35 |
| `src/app/api/email/pendientes/route.ts`, `src/app/api/email/enviado/route.ts` | existen | RF-34 y RF-35 se retiran (borrar archivos = riesgo medio) |
| `src/app/api/email/brevo/route.ts`, `baja/route.ts` | existen | RF-36 a RF-38: no se tocan salvo imports |
| `src/lib/salidas.ts` (+ test) | existe | Destino `correo` tipo `secuencia` y la salida `crm` de copia |
| `src/content/email-s1.ts` | existe | Textos de S1: no cambian ni un texto ni un tiempo |
| `src/content/email-campana.ts` | no se toca en esta tanda | Textos de S2 a S4 son de tandas B y C |
| `n8n/workflows/pruebas/embudo-email-envios.json` | existe | Motor viejo: ver Dudas (¿se retira aquí o lo despublica Sergio?) |

## Riesgo previsible

- **Alto:** `supabase/migrations/**` (migración que copia datos de 9 propiedades; se aplica en producción solo en la última tanda). Cambiar `n8n/workflows/**` (si se retira el JSON de `embudo-email-envios`) también es alto.
- **Medio:** borrar `src/app/api/email/pendientes/` y `enviado/` (borrar archivos); cambiar `src/lib/email/rutas.ts` (cambia qué se escribe en HubSpot: skill `plataforma-datos`); la salida `crm` nueva (tocar lo que encola la cola, skill `plataforma-automatizacion`).
- Ninguna ruta del candado (`.claude/`, `.github/`, `*.check.mjs`, `FIJAS`) aparece en los requisitos.
- Sin HubSpot nuevo: no se crean propiedades (plan gratis, 9 de 10). Las pruebas usan `fetch` simulado.

## Pedidos hermanos

| # | Qué se le deja | Cita |
|---|---|---|
| sin número (tanda B) | RF-63 asistencia en un clic, RF-64 segmento S2, RN-26 | Spec §2.7, líneas 206-207 y 215; `docs/campana-marketing/02-plan-construccion-tandas.md` línea 96 |
| sin número (tanda C) | RF-65 S3, RF-66 S4 y boletín, RN-27 baja | Spec §2.7, líneas 208-209 y 216; `docs/campana-marketing/02-plan-construccion-tandas.md` línea 106 |

No se encontró ningún issue en `.fabrica/tareas/*/issue.md` que nombre estos IDs. Esta tanda no depende de su construcción: RN-24 define la pertenencia a `s2`, `s3` y `s4` (que sí se calcula aquí), pero el envío de S2 a S4 es de B y C. No hay BLOQUEADO por alcance sin dueño.

## Dudas

1. **Números de las tandas B y C.** El plan los llama «tanda B» y «tanda C» sin número de issue. Para `<responsable>`: confirmar cuándo se abren.
2. **Retiro del motor viejo.** RF-34 y RF-35 se retiran «al cerrar la tanda» (Spec §2.6, línea 174), pero el diseño (§1) dice que `embudo-email-envios` se despublica en producción solo cuando la pasada nueva responda bien, y eso es paso de Sergio. Supuesto para el redactor: se borran las rutas y sus pruebas aquí; el JSON del workflow se queda en el repo y su despublicación queda como paso de `<responsable>`. Lo decide la spec.
3. **Mapa de la Spec.** La fila de RF-61 en `docs/brain/spec-mapa.md` (línea 131) muestra «retirada» en la columna de estado, y la Spec dice `pendiente`. No hay ⚠. Supuesto: `pendiente`. Conviene que `pnpm spec:mapa` se revise.
4. **Migración en producción.** La migración se escribe aquí pero se aplica en producción solo en la última tanda (issue, notas). Ningún paso de esta tanda la aplica.

No hay decisiones de producto abiertas: el diseño ya resuelve D1 a D8 y el issue pide usarlo como supuesto.
