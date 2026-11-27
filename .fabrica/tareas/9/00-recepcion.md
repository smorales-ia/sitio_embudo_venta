# Recepción · tarea 9 · vuelta 0

**Interfaz:** `APP` (scope `embudo-iapro`) · **Tipo:** `feat` · **Commit:** `feat(embudo-iapro): …`

No hay `BLOQUEADO`: la tarea se puede escribir, pero trae cuatro RF en un solo issue (ver Dudas, primera).

## Requisitos (Spec v0.2.0, mapa `docs/brain/spec-mapa.md`)

| ID | Qué pide | Fila del mapa | Estado |
|---|---|---|---|
| RF-25 | `POST /api/calendly`: webhooks `invitee.created` e `invitee.canceled`, firma `Calendly-Webhook-Signature` con `CALENDLY_WEBHOOK_SECRET` (401 si no calza), upsert por email con `iapro_cita_*` | línea 113 (§2.4), 1 línea | pendiente |
| RF-26 | `GET /api/recordatorios/pendientes`, HMAC-SHA256 con `N8N_HMAC_SECRET` (401), devuelve recordatorios según RN-06 y RN-07 | línea 114 (§2.4) | pendiente |
| RF-27 | `POST /api/recordatorios/enviado`, firmado igual, marca `iapro_recordatorio_24h` o `_1h` (idempotente) | línea 115 (§2.4) | pendiente |
| RF-29 | Sin `CALENDLY_WEBHOOK_SECRET` o `N8N_HMAC_SECRET`, los endpoints responden 503 y registran `recordatorios_sin_config` | línea 117 (§2.4) | pendiente |
| RN-06 | Recordatorio 24 h: entre 24 h y 3 h antes; solo si la reserva fue 26 h o más antes; cita `agendada` y sin marca | línea 121 (§2.4) | pendiente |
| RN-07 | Recordatorio 1 h: dentro de los 60 min previos; pasado el inicio ya no se envía | línea 122 (§2.4) | pendiente |
| RN-08 | Son mensajes de servicio: no leen `iapro_consentimiento_marketing` | línea 123 (§2.4) | pendiente |
| §2.4.1 | Plantillas de los recordatorios (24 h y 1 h) | línea 125, 7 líneas | — |
| §2.2 / RNF-02 | Secretos solo en servidor y Railway; §2.4 suma `CALENDLY_TOKEN`, `CALENDLY_WEBHOOK_SECRET`, `N8N_HMAC_SECRET` | línea 145 (RNF-02) | pendiente para §2.4 |

Ningún ⚠ en estas filas. Propiedades de HubSpot de §2.4: Spec líneas 85–90 (`iapro_cita_inicio`, `_estado`, `_reservada`, `_enlace`, `_reprogramar`; `iapro_recordatorio_24h` y `_1h`), dentro de §2.1.1.

Decisiones de fondo: `docs/decisiones-celular-recordatorios-email.md` §2 (frecuencia, flujo «n8n pregunta, la app decide»).

## Archivos probables

| Ruta | Estado | Por qué |
|---|---|---|
| `src/app/api/calendly/route.ts` | a crear | RF-25, Route Handler con firma verificada (riesgo medio: `src/app/api/**`) |
| `src/app/api/recordatorios/pendientes/route.ts` | a crear | RF-26 y RF-29 (medio) |
| `src/app/api/recordatorios/enviado/route.ts` | a crear | RF-27 (medio) |
| `src/lib/calendly-webhook.ts` y `.test.ts` | a crear | verificación de firma, parseo con zod, reserva/reprogramación/cancelación |
| `src/lib/recordatorios.ts` y `.test.ts` | a crear | ventanas RN-06 a RN-08, reloj y `fetch` simulados |
| `src/lib/hubspot.ts` | existe | reutilizar el upsert por email (`buildUpsertBody`, `processLead`); escribir `iapro_cita_*` y marcas cambia qué se escribe (riesgo al menos medio, skill `plataforma-datos`) |
| `src/lib/hubspot.test.ts` | existe | ampliar con las propiedades nuevas; `fetch` simulado |
| `src/lib/calendly.ts` | existe | reutilizar enlaces de Calendly; no es necesario cambiarlo |
| `src/content/recordatorios.ts` | a crear | plantillas §2.4.1 (ver Dudas: choque con la skill sobre dónde van los textos) |
| `scripts/calendly-suscribir.mjs` | a crear | script de una sola vez; lo corre Sergio en la consola de Railway (ruta a confirmar por el redactor) |

Sin tocar `.claude/`, `.github/`, `*.check.mjs` ni `package.json`. Si el script necesita una entrada nueva en `package.json`, eso sube a riesgo alto: mejor llamarlo con `node` directo.

## Riesgo previsible

- Nivel esperado: **medio** (`src/app/api/**`, escritura nueva en HubSpot, un Route Handler que recibe webhooks). No toca rutas de la lista alta, salvo que se añada algo a `package.json`.
- Un webhook entrante se verifica con firma en el servidor y se valida con zod (skill `plataforma-automatizacion`). Secretos solo en variables de Railway, nunca con `NEXT_PUBLIC_`.
- No hay ruta que ningún agente no pueda escribir.

## Pedidos hermanos

| #N o «sin número» | qué se le deja | cita |
|---|---|---|
| sin número | RF-28: workflow de n8n `embudo-recordatorios` (cada 10 min, Gmail, sin `IF` de negocio) | `.fabrica/tareas/9/issue.md` línea 28 («es otro issue (RF-28)») |

RF-28 no es de una pantalla, así que no frena. Sin su número no hay forma de seguirlo; conviene anotarlo en el issue.

## Dudas

1. **Cuatro RF en un solo issue, sin marca de tanda.** La skill `reglas-proyecto` pide una RF por tarea. Propuesta de partir: (a) RF-25 con su prueba; (b) RF-26, RF-27 y RF-29 con RN-06 a RN-08 (la API que consume n8n, comparten `recordatorios.ts`); RF-29 puede ir con (b). Lo decide `<responsable>`.
2. **Secretos: choque entre la skill y la Spec.** `stack-app` y `plataforma-datos` dicen que el único secreto es `HUBSPOT_TOKEN`. La Spec (RNF-02, §2.4) y `docs/decisiones-celular-recordatorios-email.md` (pasos de Sergio) suman `CALENDLY_TOKEN`, `CALENDLY_WEBHOOK_SECRET` y `N8N_HMAC_SECRET`. Gana la skill, según la regla de la fábrica; pero entonces RF-25 y RF-26 no se pueden construir. Hace falta que `<responsable>` confirme que sí se suman y que se actualice la skill antes del redactor (cambiar una skill es decisión suya, FA-03).
3. **Dónde van las plantillas.** La Spec (§2.4.1) dice `src/content/recordatorios.ts`. La skill `reglas-proyecto` dice que los textos de interfaz viven en `src/content/landing.ts`. Son correos, no interfaz, pero la skill gana: el redactor debe decidir y reportarlo.
4. **Propiedades «ya creadas en el portal».** El issue dice que `iapro_cita_*` e `iapro_recordatorio_*` ya existen en HubSpot. La fábrica no lo puede verificar (no toca HubSpot, skill `plataforma-datos`). Antes de construir, `<responsable>` debe confirmarlo; la Spec §2.1.1 las lista.
5. **Dependencia «el PR de la Spec 0.2.0 está en dev».** El archivo `docs/_md/Embudo_iapro_Especificacion_v0_2_0.md` está en esta copia y el mapa lo indica, pero no pude comprobar el estado del PR en `dev`. Confirmar antes de construir.
6. **Pendientes de §5.** Las filas de RF-25 y RF-29 citan §5, pero §5 no tiene un TBD de webhook abierto (solo TBD-01, la prueba de punta a punta). No hay pendiente que bloquee.
7. **Script de suscripción.** Su ruta y su forma de correr (una sola vez en Railway) no están en la Spec; el redactor la fija en la spec.
8. **`CLAUDE.md` raíz.** No existe en el repo (solo `.claude/hooks/CLAUDE.md`). No frena, pero el arranque de la fábrica lo espera.
