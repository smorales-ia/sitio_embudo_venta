# Requisitos de la campaña de correo · registro de lo insertado en la Spec

> **Estado (30-dic-2026):** ya insertado en la Spec `0.4.0`, §2.7, por el paso 0 de
> [02-plan-construccion-tandas.md](02-plan-construccion-tandas.md). Desde ahora **la fuente es la Spec**: un cambio de
> requisito se hace allí y se regenera el mapa (`pnpm spec:mapa`) en el mismo commit. Este archivo queda como registro.
> **Diseño que lo explica:** [01-diseno-construccion.md](01-diseno-construccion.md). Si algo choca, manda la Spec.

## Qué se insertó

| Dónde | Qué |
|---|---|
| Portada | Fila «Agregado a 0.4.0 · 30-dic-2026» |
| §1.1 Rutas | `/cita/asistencia` y `POST /api/cita/asistencia` |
| §2.1.1 Propiedades de HubSpot | Nota: la propiedad libre sigue libre; las 9 `iapro_email_*` pasan a ser copia |
| §2.6 | Aviso de que el estado de S1 se muda a Supabase (RF-61) y de que RF-34 y RF-35 quedan retiradas |
| **§2.7 (nueva)** | RF-61 a RF-66, RN-24 a RN-27 y §2.7.1 (textos) |
| §5 Pendientes | TBD-11, TBD-16 y TBD-20 cerrados |

## Los IDs, en una línea

| ID | Qué dice | Tanda |
|---|---|---|
| RF-61 | Un solo motor: S1 pasa a `leads.correo_*` con el modelo de RF-53 y sale por la cola; las 9 propiedades quedan de copia; RF-34 y RF-35 se retiran | A |
| RF-62 | `segmentos.ts` calcula el segmento de cada lead y lo guarda en `correo_secuencia` | A |
| RF-63 | Asistencia en un clic: aviso al dueño con dos botones firmados y `POST /api/cita/asistencia` idempotente | B |
| RF-64 | S2: silencio antes de la cita, 1 correo si asistió, 2 para reagendar si no | B |
| RF-65 | S3: un correo cada 15 días, invitación cada 2 meses, pausa a los 90 días sin clic | C |
| RF-66 | S4 y el boletín mensual del pie del sitio (cierra TBD-16) | C |
| RN-24 | Un solo segmento a la vez y sus transiciones | A |
| RN-25 | Un correo de marketing cada 2 días por persona, sumando segmentos y ofertas | A |
| RN-26 | S2 calla entre la reserva y el fin de la cita | B |
| RN-27 | La baja manda; el celular nunca entra a la campaña | C |

## Las dos decisiones de la tanda A (30-dic-2026)

La fase «solo specs» de la tanda A (issue #151) dejó dieciséis preguntas, contestadas en el issue el 30-dic-2026.
Catorce confirman el supuesto que ya traía la spec; las dos de producto ya estaban decididas en el diseño (D9 y
D10) y faltaba que la Spec las dijera. Ahora están en RN-24:

| Pregunta | Qué se decidió | Por qué |
|---|---|---|
| Un lead que califica y aceptó marketing pero nunca entró a S1, porque su ventana de RN-09 ya cerró (por ejemplo, un lead anterior a S1) | **Pasa a `s3`** (D9), no queda sin segmento; entra por el correo quincenal, nunca por la invitación | Dejarlo sin segmento lo deja sin un solo correo para siempre. En `s3` recibe un caso cada 15 días y una invitación al diagnóstico cada 2 meses, que es justo lo que corresponde a alguien que califica pero llegó tarde a la ventana |
| Alguien que está en `s1` a `s4` del Diagnóstico y después pide la oferta `escritura` y califica | **Sale de su segmento y entra a SE** mientras dure (D10), y al terminarla vuelve a `s3` | Pedir la otra oferta es el interés más fresco y el más cerca de la venta. Es la única excepción a RN-19, pero RN-19 no cambia: la regla vive en RN-24, que es la que la extiende a la oferta `diagnostico`, así que no se toca nada de lo ya construido para `escritura` |

## Lo que el pedido pedía y no se construye

El pedido `docs/_pedidos/Pedidos_Nuevos_20261230/RF_CampMarketing_EmbudoVta_V1.docx` numeraba sus requisitos RF-30 a
RF-38 y sus reglas RN-09 a RN-15. **Esos IDs ya estaban usados en la Spec** (RF-30 a RF-33 son Supabase, §2.5; RN-09 a
RN-14 son S1, §2.6), así que la campaña entra con IDs nuevos. Esto quedó de lo pedido:

| Pedido | Qué pasó |
|---|---|
| RF-30 · calcular el segmento | Es RF-62, pero el segmento vive en `leads.correo_secuencia`, no en una propiedad nueva de HubSpot |
| RF-31 · `GET /api/marketing/pendientes` | **No se construye.** Lo cubre `POST /api/salidas/pendientes` (RF-44), ya en producción |
| RF-32 · workflow `embudo-email-marketing` | **No se construye.** Lo cubre `embudo-salidas` (RF-44) |
| RF-33 · `POST /api/marketing/sincronizado` | **No se construye.** Lo cubre `POST /api/salidas/hecha` (RF-44) |
| RF-34 · cuatro secuencias armadas en Brevo | **No se construye.** Brevo no decide: los correos los arma la app (01 §0, D3) |
| RF-35 · quien agenda pasa a S2 | Es parte de RN-24 |
| RF-36 · una baja vuelve al CRM | Ya está construido: RF-37 y RF-36 de §2.6 |
| RF-37 · 503 sin clave ni secreto | Ya está construido: RF-44 responde 503 sin `N8N_HMAC_SECRET` |
| RF-38 · nadie sin consentimiento llega a Brevo | Es RN-24 (`ninguna`) y RN-27, con su prueba de punta a punta |
| RN-09 a RN-15 del pedido | Quedan como RN-24 a RN-27; lo demás ya estaba en RN-08 a RN-14 |
| `iapro_segmento_email`, `iapro_brevo_sincronizado`, `iapro_asistio` | **No se crean** (01 §0, D4) |
| `segmento_email`, `brevo_sincronizado` en Supabase | Se llaman `correo_secuencia` y la cola `salidas`: ya existen desde el 14-dic-2026 |
