# Recepción · tanda escritura-c (Tanda C · seguimiento: negocio en el CRM y secuencia SE)

Sin bloqueo: la tanda sigue. Dos choques entre la Spec y la skill `plataforma-automatizacion` van a Dudas (gana la skill, se reporta).

- **Interfaz:** `APP` (App, scope `embudo-iapro`), desde `factory.config.json` `interfaces`.
- **Tipo:** `feat`.
- **Carril probable:** `completo` (hay código de servidor, n8n y pantalla no).
- **Fuente del pedido:** `docs/embudo-escritura/02-plan-construccion-tandas.md` §5 «Issue de la tanda C» (copiado en `issue.md`).

## Requisitos

| ID | Spec (mapa) | Estado | Nota |
|---|---|---|---|
| RF-51 | `Spec §6.5`, línea 309 (1 línea) | pendiente | negocio en «Demo agendada» por la cola (`negocio`) y movimientos (`mover_negocio`); id en `leads.crm_negocio_id` |
| RF-52 | `Spec §6.5`, línea 310 (1 línea) | pendiente | `POST /api/crm/etapas` firmado; workflow `embudo-crm-etapas`; ver Dudas 1 |
| RN-18 | `Spec §6.5`, línea 314 (1 línea) | pendiente | orden de etapas; no retrocede; cancelación de demo vuelve a `calificado` (RF-47) |
| RF-53 | `Spec §6.6`, línea 320 (1 línea) | pendiente | secuencia SE de 5 correos; entrada, días, mínimos, horario hábil RN-11; textos `src/content/email-escritura.ts` (diseño §12.7) |
| RN-19 | `Spec §6.6`, línea 324 (1 línea) | pendiente | una sola secuencia; salida por agendar, convertir, baja, rebote o spam |
| RN-20 | `Spec §6.6`, línea 325 (1 línea) | pendiente | medición por clic (RN-12); `interes` en `leads`; eventos en `correo_eventos` |

Sin ⚠ en el mapa para estos IDs. Reglas transversales que aplican: RN-15 (la app decide), RN-16 (nadie se queda sin avanzar), RN-13 (tokens en enlaces), Spec §2.5 (Supabase primero).

## Archivos probables

| Ruta | Estado | Por qué |
|---|---|---|
| `src/lib/salidas.ts` | existe · medio | encola `negocio` y `mover_negocio` (hoy esperan su tanda) y `secuencia` |
| `src/lib/proveedores/hubspot-crm.ts` | existe · medio | `crearNegocio`, `moverNegocio` y `negociosModificadosDesde` (ya en la interfaz `crm.ts`) |
| `src/lib/proveedores/crm.ts` | existe | interfaz `ProveedorCrm` |
| `src/lib/etapas.ts` + `src/lib/etapas.test.ts` | a crear | RN-18: orden, no retroceso, cancelación (RF-47) |
| `src/lib/crm-etapas.ts` + `src/lib/crm-etapas.test.ts` | a crear | RF-52: mapeo de etiquetas, aplicar avances, `lead_eventos` |
| `src/app/api/crm/etapas/route.ts` | a crear · medio | ruta firmada `X-Iapro-Firma` (capa de servidor) |
| `src/lib/correos/secuencia-escritura.ts` + `.test.ts` | a crear | RF-53, RN-19, RN-20 (reloj y `fetch` simulados) |
| `src/content/email-escritura.ts` | existe | textos se-e1..se-e5 (verificar que están los cinco) |
| `src/lib/email/rutas.ts` | existe · bajo | eventos de Brevo con etiqueta `se-e<n>` a `correo_eventos` |
| `src/app/api/email/brevo/route.ts` | existe · medio | recibe los eventos (RF-36) |
| `src/app/api/email/baja/route.ts` | existe | baja global (la S1 ya la usa) |
| `src/lib/email/token.ts` | existe | tokens RN-13, sin cambios |
| `n8n/workflows/pruebas/embudo-crm-etapas.json` + `n8n/codigo/embudo-crm-etapas.mjs` | a crear · alto | workflow cada hora; copia idéntica con su prueba nueva |
| `n8n/workflows/pruebas/embudo-salidas.json` | existe · alto | si la salida `secuencia` necesita etiqueta nueva |
| `src/lib/n8n-sin-negocio.test.ts` | existe | guardia C2 a C10; revisar antes de escribir el JSON |
| `supabase/migrations/` | verificar | las columnas `correo_*`, `interes` y `correo_eventos` vienen de `20261214120000_embudo_escritura.sql`; falta confirmar `leads.crm_negocio_id`. Si falta, migración nueva (alto) |

## Riesgo previsible

- **Alto:** `n8n/workflows/**` y `n8n/codigo/**` (`riesgo.reglas_proyecto`), y cualquier migración que haga falta.
- **Medio:** `src/app/api/crm/etapas/**`, `src/app/api/email/brevo/**`, `src/lib/salidas.ts`, `src/lib/proveedores/hubspot-crm.ts` (cambia lo que se escribe en HubSpot).
- Ninguna ruta del candado (`.claude/`, `.github/`, `*.check.mjs`, `FIJAS`) está en la lista. No hace falta llave de tanda.
- Regla de la skill: la guardia C10 prohíbe `api.hubapi.com` y `HUBSPOT_TOKEN` en n8n. El workflow no toca HubSpot (ver Dudas 1).

## Pedidos hermanos

| #N o «sin número» | Qué se le deja | Cita |
|---|---|---|
| sin número (Tanda D) | RF-55: `POST /api/conversion` pone `convertido` o `cuenta_cancelada`. En C solo queda lista la función que saca de la secuencia (RN-19); el disparo llega con D | `docs/embudo-escritura/02-plan-construccion-tandas.md` §4 «Tanda D»; `Spec §6.7` línea 334 |
| sin número (Tanda D) | RF-54: `src/lib/enlaces-saas.ts` con el enlace y UTM del SaaS. En C los botones de se-e3 y se-e5 usan `saasEscrituraUrl` de `src/config/publico.ts` como puente (supuesto) | `Spec §6.7` línea 333 |

No hay alcance de pantalla sin dueño: lo que la Spec pide para la secuencia está en esta tanda. No se bloquea.

## Dudas

1. **Choque Spec vs skill (RF-52 contra C10).** RF-52 dice que el workflow `embudo-crm-etapas` lee los negocios modificados de HubSpot y los manda a la app. La skill `plataforma-automatizacion` dice que n8n no habla con el CRM y que la guardia C10 lo vigila. Gana la skill: la app lee con `ProveedorCrm.negociosModificadosDesde` (ya existe en el adaptador) dentro de la ruta firmada que dispara n8n. n8n solo manda el disparo firmado. Queda como supuesto de la spec; el redactor lo escribe en «Alcance NO» si cambia algo más.
2. **Salida de la secuencia por convertir (RN-19).** Depende de RF-55 (Tanda D). En C se construye la regla; la prueba de «convertido» usa el estado dado, sin el endpoint.
3. **Cancelación de la demo (RF-47 → `calificado`, RN-18).** RF-47 es de la Tanda B. La prueba «cancelación vuelve a calificado» va en C como parte de RN-18; no se reconstruye RF-47.
4. **Caso de `se-e2`.** La Spec pide el caso del cliente solo con `confirmado: true`; mientras, el bloque genérico. Supuesto escrito: el bloque genérico, sin caso real.
5. **Baja global.** La baja existe para S1 (`/api/email/baja`). Supuesto: C la reutiliza y además pone `consentimiento_marketing = false` en Supabase y encola el cambio al CRM por la cola (ya lo hace el trigger de `leads`).
6. **Activación.** El workflow `embudo-crm-etapas` y el pipeline «Escritura en un clic» con sus etapas los activa y crea el responsable en la última tanda. Hasta entonces la salida `crm` espera `pendiente`. No es bloqueo.
7. **Propiedades de HubSpot.** C no crea propiedades (D3). `crm_negocio_id` vive en Supabase.

## Bloques de la tanda

| k | Bloque | RF | Base |
|---|---|---|---|
| 1 | negocio en «Demo agendada» y movimientos | RF-51 | no |
| 2 | etapas desde el CRM y orden de avance | RF-52, RN-18 | no |
| 3 | secuencia SE: entrada, mínimos y armado de 5 correos | RF-53 | no |
| 4 | medición por clic de la secuencia | RN-20 | no |
| 5 | baja global y salida de la secuencia | RN-19 | no |
| 6 | integración | INT-1 | no |
