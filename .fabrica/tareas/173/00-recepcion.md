# Recepción · tarea 173 · Demo cancelada: el negocio vuelve a «Lead»

**Interfaz:** `APP` (embudo-iapro) · **Tipo:** `fix` · **Scope:** `embudo-iapro`

## Requisitos
| Fuente | Qué pide | Ubicación (mapa) |
|---|---|---|
| Spec §6.1, fila «Demo cancelada: el negocio vuelve a «Lead»» | Si la persona cancela, el lead vuelve a `calificado` (RF-47) y el negocio vuelve a «Lead». No «Perdido», no una etapa nueva. Si reagenda, vuelve a «Demo agendada» | línea 296 (§6.1, tabla de 286 a 301) |
| RF-47 | La cancelación deja la cita `cancelada` y la etapa en `calificado`; hoy no encola ningún movimiento del negocio | línea 335 (§6.4, 1 línea) |
| RF-51 | Los cambios de `etapa_venta` que hace la app mueven el negocio (salida `crm`, tipo `mover_negocio`) | línea 348 (§6.5, 1 línea) |
| RN-18 | La única vuelta atrás automática es la cancelación (`demo_agendada` → `calificado`) | línea 353 (§6.5, 1 línea) |

Criterios del issue: C1 cancelación encola el movimiento a «Lead» · C2 reagendar vuelve a «Demo agendada» por el camino
existente · C3 sin etapa ni propiedad nueva en HubSpot · C4 pruebas con `fetch` simulado.

Etiqueta de «Lead» en el pipeline: `ETIQUETA_ETAPA.lead = "Lead"` en `src/lib/proveedores/crm.ts` (línea 28). Existe; el
issue dice bien la etiqueta.

## Archivos probables
| Ruta | Estado | Por qué |
|---|---|---|
| `src/lib/calendly-webhook.ts` | existe | `cancelacionEnSupabase` (l. 301–341) pone `calificado` y no encola nada; `reservaEnSupabase` (l. 292–297) encola `negocio` con clave `negocio:<lead>` |
| `src/lib/salidas.ts` | existe (riesgo medio) | `encolarMoverNegocio` (l. 675–693), clave `mover_negocio:<lead>:<etapa>` |
| `src/lib/etapas.ts` | existe | `etapaTrasCancelarDemo` (l. 74), la vuelta a `calificado` |
| `src/lib/calendly-webhook.test.ts` | existe | C10 y C11 de RF-47 (l. 492–535) y la prueba de reservar: hay que ampliarlas |
| `src/lib/salidas.test.ts` | existe | pruebas de la clave de `mover_negocio` |
| `src/lib/conversion.ts` | existe, solo referencia | `encolarNegocio` (l. 159–170) ya elige `mover` si el lead tiene `crmNegocioId`; patrón a imitar |
| `src/app/api/calendly/route.ts` | existe, no se cambia | ruta de entrada del webhook |

## Riesgo previsible
- **Medio**: `src/lib/salidas.ts` (lo que la cola encola, `riesgo.reglas_proyecto`) y `src/app/api/**` si se toca la ruta.
- Ninguna ruta del candado (`.claude/`, `.github/`, `*.check.mjs`, `FIJAS`) aparece en el alcance.
- **RO-06** (`docs/brain/reglas/salidas.md`) aplica: en `cancelacionEnSupabase` la etapa se escribe (l. 332) antes de que
  exista la salida que la condiciona. Si el encolado falla después del `PATCH`, el reintento no vuelve a ver `demo_agendada`
  y el negocio nunca se mueve.
- **RO-04** aplica si el re-agendado vuelve a encolar un `negocio` para un lead que ya tiene `crm_negocio_id`.
- **RO-05** no aplica: no se usa un objeto de HubSpot nuevo (negocios ya están en uso desde RF-51).

## Dudas (no bloquean: el redactor resuelve con el supuesto escrito en la spec)
1. **C2 no se cumple con el camino que hoy existe.** Reagendar encola `negocio` con clave `negocio:<lead>` (`calendly-webhook.ts`
   l. 293). Esa clave ya se usó en la primera reserva, así que `ignore-duplicates` la descarta y el negocio se queda en
   «Lead». Hace falta un mecanismo que mueva un negocio existente a «Demo agendada» (mismo patrón que `conversion.ts` l. 166:
   si hay `crm_negocio_id`, `mover_negocio`). Es un criterio de construcción, no una decisión de producto: el texto de la
   Spec §6.1 ya dice qué pasa.
2. **Las claves se repiten en ciclos.** `mover_negocio:<lead>:lead` no lleva nada de la cita: al cancelar por segunda vez
   (tras reagendar), la clave ya existe y no se encola. Lo mismo para `demo_agendada`. La clave debe llevar la cita o el
   ciclo (p. ej. el id de la cita) para que cada cancelación cuente.
3. **Orden de escritura (RO-06).** Decidir si la salida `mover_negocio` se encola antes del `PATCH` de la etapa (l. 332), o
   si el reintento vuelve a pedirla cuando la etapa ya quedó en `calificado`.
4. **Cancelación fuera de `demo_agendada`.** Si la etapa ya no es `demo_agendada` (`anterior === null`, l. 330–331), hoy no
   se toca nada. El texto de la Spec dice «el negocio vuelve a Lead»: confirmar en la spec si, en ese caso, también se
   encola el movimiento a «Lead» (con la clave del punto 2) o se deja como está.
5. **Mover hacia atrás en la entrega.** Confirmar que la entrega de `mover_negocio` en `src/lib/salidas.ts` (l. ~320) no
   rechaza un movimiento hacia una etapa anterior. La Spec RN-18 habla del avance de la app, no de la entrega; a revisar en
   la construcción.

No hay decisión de producto pendiente: la regla del negocio ya está en la Spec §6.1 (línea 296).

## Pedidos hermanos
Ninguno. El issue cita el #100 (pregunta 5) como origen de la decisión; esa decisión ya está escrita en la Spec §6.1 línea 296,
así que no hay alcance dejado a otro pedido.

## Adjuntos
No hay adjuntos en la tarea.
