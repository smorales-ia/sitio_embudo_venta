# Construcción · tarea 9 · vuelta 1
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| src/lib/firma.ts | A | `verificarFirma({ cuerpo, firma, secreto, ahora })`: lee `t=<unix>,v1=<hex>` (acepta varios `v1`), HMAC-SHA256 de `<t>.<cuerpo crudo>`, `timingSafeEqual` con largo igual, tolerancia de 180 s (S1, S2). Tipo común `RespuestaRuta { status, body }` |
| src/lib/calendly-webhook.ts | A | `manejarWebhookCalendly`: 503 sin secreto (log `recordatorios_sin_config`, ruta `/api/calendly`) → 401 sin firma válida → 400 si no es JSON o no pasa zod → `invitee.created` upsert de `iapro_cita_*` con marcas `""` · `invitee.canceled` con `rescheduled` no escribe · cancelación real `iapro_cita_estado = cancelada` · otro evento 200. Sin token `cita_sin_hubspot`, fallo definitivo `cita_hubspot_fallida` (status, intentos, payload): 202. Reutiliza `emailSchema` de `src/lib/lead.ts` y `upsertContact`/`buildUpsertBody` |
| src/lib/recordatorios.ts | A | `calcularPendientes` (puro, RN-06/RN-07, genérico en el tipo del contacto), `armarRecordatorio` (inicio ISO con desfase de Chile vía `Intl`, `America/Santiago`), `manejarPendientes` (búsqueda `EQ agendada` + `BETWEEN ahora, ahora+24h`) y `manejarEnviado` (lee la marca por email; 404 si no existe; upsert solo si estaba vacía, con `ahora.toISOString()`). 502 + `recordatorios_hubspot_fallido` sin email ni detalle de HubSpot. No nombra el consentimiento de marketing (RN-08) |
| src/content/recordatorios.ts | A | `recordatorio24h` y `recordatorio1h` (Spec §2.4.1): asuntos y frases literales; saludo, día y hora los arma el constructor (S9) |
| src/lib/hubspot.ts | M | El lazo de reintentos de `upsertContact` pasa a `pedirConReintentos` interno (misma política, mismos mensajes); nuevas `buscarContactos` (paginado con `after`, tope 50 páginas) y `leerContactoPorEmail` (`idProperty=email`, 404 = no encontrado). `upsertContact` y `processLead` sin cambio de comportamiento (`hubspot.test.ts` intacto y en verde) |
| src/app/api/calendly/route.ts | A | `POST`: cuerpo crudo con `request.text()`, encabezado `calendly-webhook-signature`, variables del entorno a la lib |
| src/app/api/recordatorios/pendientes/route.ts | A | `GET`: lee `x-iapro-firma` (lo hace dinámico con `cacheComponents`), `Cache-Control: no-store` |
| src/app/api/recordatorios/enviado/route.ts | A | `POST`: cuerpo crudo y `x-iapro-firma` |
| scripts/calendly-suscribir.mjs | A | `suscribirWebhookCalendly({ token, secreto, url, fetchImpl })`: valida `https://…/api/calendly` antes de la red, `GET /users/me`, `POST /webhook_subscriptions`; el error dice el código y oculta token y secreto. Ejecutado directo: exige las dos variables y la URL (salida 1 nombrando lo que falta) |
| README.md | M | 3 filas de rutas, 3 variables nuevas, `HUBSPOT_TOKEN` sin «Único secreto», paso 5 de Railway con el script, eventos de log nuevos, dónde se editan los textos de los correos |

## Criterios → test que lo cubre
Comando: `pnpm exec vitest run src/lib/calendly-webhook.test.ts src/lib/recordatorios.test.ts src/lib/calendly-suscribir.test.ts src/lib/hubspot.test.ts` → 4 archivos, 35 casos en verde. `pnpm test` → 10 archivos, 91 casos en verde.
- C1–C8 → `src/lib/calendly-webhook.test.ts` › «C1 · reserva» … «C8 · sin secreto responde 503» (verde)
- C9–C22 → `src/lib/recordatorios.test.ts` › «C9 · sin secretos responde 503» … «C22 · HubSpot no disponible en enviado» (verde)
- C15 (grep) → `grep -c "iapro_consentimiento_marketing" src/lib/recordatorios.ts` imprime `0`
- C23 → el grep imprime solo `src/content/recordatorios.ts`
- C24 → los secretos de §2.4 en `src/` solo en los tres `route.ts`; `CALENDLY_TOKEN` solo en `scripts/calendly-suscribir.mjs`; sin `NEXT_PUBLIC_*SECRET/TOKEN`; sin `"use client"` en `src/app/api`
- C25 → `pnpm build` en verde; las tres rutas salen `ƒ (Dynamic)`, ninguna `○`
- C26 → `hubspot.test.ts`, `api/lead/route.ts` y `lead.ts` sin cambios; `pnpm test` en verde
- C27, C28 → `src/lib/calendly-suscribir.test.ts` (verde)
- C29 → `env -u CALENDLY_TOKEN -u CALENDLY_WEBHOOK_SECRET node scripts/calendly-suscribir.mjs https://ejemplo.up.railway.app/api/calendly; echo "salida=$?"` imprime `Falta la variable CALENDLY_TOKEN.`, `Falta la variable CALENDLY_WEBHOOK_SECRET.` y `salida=1`
- C30 → los 9 `grep -c` dan 1 o más y `grep -c "Único secreto" README.md` da `0`
- Además: `pnpm typecheck` sin errores; `pnpm lint` 0 errores (16 avisos previos o del test del candado); `pnpm brain:check` y `pnpm spec:check` salida 0; `base-vigente.mjs revisar` salida 0 (sin plantillas).

## Pendientes del aprobador (vuelta 2 o 3)
- no aplica (vuelta 1)

## Desvíos
- Ninguno de alcance. Decisiones técnicas dentro de lo que la spec deja abierto:
  - `RespuestaRuta` vive en `src/lib/firma.ts` (común a las tres rutas firmadas) en vez de en cada lib.
  - El cuerpo de 24 h dice «Te recordamos tu diagnóstico… el miércoles 2 de diciembre a las 09:00 hrs» en vez de «Mañana…» en el cuerpo: el asunto literal ya lo dice y así el cuerpo no queda falso si la ventana cae el mismo día.
  - Sin nombre (P4) el saludo es «Hola:»; sin enlace de videollamada se dice que está en la invitación de Calendly; sin enlace de reprogramar se omite la línea. Sergio puede cambiarlo en `src/content/recordatorios.ts`.
  - `recordatorios_hubspot_fallido` lleva solo `ruta`, `status` e `intentos` (o `motivo: "Falta HUBSPOT_TOKEN"`): no se copia el texto de error de HubSpot para no arrastrar un email (C19, C22).
  - `manejarPendientes` descarta contactos sin `email` antes de calcular.

## Tests que creo mal (no los toqué: decide el aprobador)
- ninguno. Nota menor: `src/lib/calendly-suscribir.test.ts:12` deja `init` sin usar y `pnpm lint` lo marca como aviso (no error).

## Notas para el director (FA-128, fuera de alcance)
- Las skills `stack-app` y `plataforma-datos` siguen diciendo «único secreto `HUBSPOT_TOKEN`» y «única puerta `POST /api/lead`»; `plataforma-automatizacion` dice que no hay orquestador conectado (spec §7 P3). La fábrica no toca `.claude/`: necesita el OK de Sergio.
- Pasos de Sergio antes de que funcione en producción: confirmar las 7 propiedades `iapro_cita_*`/`iapro_recordatorio_*` en HubSpot (P2), crear `CALENDLY_TOKEN`, cargar las tres variables en Railway y correr el script (README paso 5).
