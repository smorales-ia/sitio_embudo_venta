VEREDICTO: PASA

# Auditoría ciega · tarea 173 · vuelta 2 · Demo cancelada: el negocio vuelve a «Lead»

Rama `fabrica/173-demo-cancelada-negocio-vuelve-lead` (HEAD `4a40163`) contra `origin/dev` (fetch del 31-dic-2026).
De la carpeta de la tarea leí solo `01-spec.md`. Todo lo de abajo lo medí yo en esta sesión.

## Criterios estándar (`node scripts/fabrica/alcance.mjs verificar 173`, salida literal)

```
CE1 OK · 32 archivos, todos en la spec o en .fabrica/tareas/173/
CE2 OK · ninguna línea agregada calza con un patrón de secreto
CE3 OK · brain:check sin errores:   [tamano] .claude/agents/revisor-ux.md — 61 líneas (máximo 60)
Carril según el diff: sin-ui (revisores: seguridad, codigo)
Criterios estándar: CUMPLE
```

CE4 no aplica (el diff no toca `plantillas/produccion/**`). El aviso `[tamano]` de CE3 es de un agente de la fábrica que
esta rama no toca (no está en el diff), no es un error.

## Criterios del cambio

| Cn | Resultado | Evidencia |
|---|---|---|
| C1 | OK | `src/lib/calendly-webhook.ts:320-368`: PATCH `citas` → GET `leads?id=eq.<L1>&select=etapa_venta` (l. 340-345) → `encolarMoverNegocio({ etapa: "lead", cita })` (l. 357) → PATCH `leads` con `filtroEtapaExacta(demo_agendada)` y `{ etapa_venta: "calificado" }` (l. 360-367). Prueba «#173 · C1» en verde (`calendly-webhook.test.ts:860-889`): 4 llamadas en ese orden, Prefer `resolution=ignore-duplicates,return=minimal`, cuerpo exacto de la salida, 1 upsert a HubSpot después, ninguna URL con el email |
| C2 | OK | `etapaTrasCancelarDemo(actual)` (`etapas.ts:74-76`) devuelve `null` fuera de `demo_agendada` → `return true` antes de encolar y del PATCH (`calendly-webhook.ts:352-353`). Prueba «#173 · C2» recorre `demo_hecha`, `prueba`, `cliente`, `perdido`, `calificado`: 0 `mover_negocio`, 0 PATCH a `leads`, 1 upsert `cancelada` |
| C3 | OK (con nota) | `calendly-webhook.ts:357-358`: si `encolarMoverNegocio` falla → `supabaseFallida(logger, "negocio", …)` y no hay PATCH; `manejarWebhookCalendly` responde `ok(202)` (l. 516) y HubSpot y el aviso se intentan igual (l. 514-515). Prueba «#173 · C3» en verde. **Nota:** la prueba excluye del chequeo del email las líneas `aviso_dueno_sin_destinatario`; ese log es de RF-48 (`src/lib/avisos.ts:149`, `texto` del correo al dueño con los datos del lead), existe igual en `origin/dev` (`avisos.ts` no está en el diff) y el alcance NO prohíbe tocarlo. Las líneas que esta tarea agrega (`cita_supabase_fallida`) no llevan el email. No es un FAIL de la tarea; la redacción literal de C3 («ninguna línea») no era alcanzable sin salirse del alcance |
| C4 | OK | `calendly-webhook.ts:346-348`: GET fallido o cuerpo inválido → `supabaseFallida(logger, "lead", …)` antes de encolar. Prueba «#173 · C4» (GET 503): 0 `mover_negocio`, 0 PATCH, log `"paso":"lead"`, 202, 1 upsert |
| C5 | OK | `rescheduled` corta en l. 331 antes de leer; cita de `diagnostico` o `[]` corta en l. 335-336. Prueba «#173 · C5» cubre los tres casos (0 GET, 0 mover, 0 PATCH) y el gemelo de presencia |
| C6 | OK | `calendly-webhook.ts:292-302`: tras `negocio:<lead>` encola `mover_negocio:<lead>:demo_agendada:<uri>`; con etapa `demo_agendada` entra por `etapa === ETAPA_DEMO` (l. 288). Prueba «#173 · C6»: con `calificado` y `demo_agendada` exactamente `[NEGOCIO, movimiento("demo_agendada", INV2)]`; PATCH antes de los POST; con `demo_hecha`…`perdido` 0 salidas `crm` |
| C7 | OK | l. 301-302: falla del `mover_negocio` → `supabaseFallida("negocio")` y 202. Prueba «#173 · C7» en verde: log `"paso":"negocio"`, ninguna línea con el email, 1 upsert con `PROPS_RESERVA` |
| C8 | OK | `salidas.ts:813-831`: `cita?: string`; clave `mover_negocio:<lead>:<etapa>[:<cita>]`; `calificado` sale por `ETIQUETA_ETAPA` nulo sin fetch (l. 819). Prueba «#173 · C8»: 5 llamadas, claves en el orden pedido, POST a `salidas?on_conflict=clave` con el Prefer exacto. «RF-51 · C7» sigue en verde sin cambios (no está en el diff) |
| C9 | OK | `salidas.ts:348-355`: `mover_negocio` llama `crm.moverNegocio(negocioId, etapa)` sin comparar etapas → `hecha` con `idExterno`. Prueba «#173 · C9»: `moverNegocio("9001","lead")` 1 vez, `crearNegocio` 0, parche `{ estado: "hecha", hecha_en, id_externo: "9001" }` |
| C10 | OK | `hubspot-crm.ts:327-334` sin cambios (C11). Prueba «#173 · C10»: 1 PATCH a `…/deals/9001` con `{ properties: { dealstage: "s-lead" } }`, Bearer del token de prueba, 0 POST a `/crm/v3/pipelines|properties` |
| C11 | OK | `git diff --stat origin/dev...HEAD -- src/lib/proveedores/crm.ts src/lib/proveedores/hubspot-crm.ts src/lib/hubspot.ts supabase/migrations ':(exclude).fabrica'` → salida vacía. `ETIQUETA_ETAPA.lead === "Lead"` (`crm.ts:28`) |
| C12 | OK | Prueba «#173 · C12» en verde: claves `lead:INV1`, `demo_agendada:INV2`, `lead:INV2`, las tres distintas |
| C13 | OK | `pnpm exec vitest run src/lib/integracion-escritura.test.ts` 0 fallos. El diff suma solo las `mover_negocio:<lead>:demo_agendada:<cita>` y `mover_negocio:<lead>:lead:<INV2>` a `resumenSalidas()` y a las cuentas; las aserciones de `negocio:<lead>`, avisos y correos no cambian (diff l. 512-651) |
| C14 | OK | `pnpm exec vitest run src/lib/integracion-seguimiento.test.ts` 0 fallos. `clavesDeLaTanda()` = `[secuencia se-e1, negocio, mover_negocio:<LEAD>:demo_agendada:<INV1>, secuencia se-e4]`; `moverNegocio.mock.calls` = `[["9001","demo_agendada"]]`; «INT-1 · C4» (una sola creación) intacta y en verde |

## Alcance (archivo del diff → dentro / fuera)

| Archivo | §4 | Veredicto |
|---|---|---|
| `src/lib/calendly-webhook.ts` (+36 −?) | sí | dentro |
| `src/lib/calendly-webhook.test.ts` | sí | dentro |
| `src/lib/salidas.ts` (+6) | sí | dentro |
| `src/lib/salidas.test.ts` | sí | dentro |
| `src/lib/proveedores/hubspot-crm.test.ts` | sí (solo la prueba) | dentro |
| `src/lib/integracion-escritura.test.ts` | sí (solo cuentas y claves) | dentro |
| `src/lib/integracion-seguimiento.test.ts` | sí (solo cuentas y claves) | dentro |

7 archivos fuera de `.fabrica`; ninguno fuera de §4. Alcance NO respetado: diff vacío en `docs/_md`,
`docs/brain/spec-mapa.md`, `docs/decisiones-equipo.md`, `content/legal`, `n8n/`, `src/lib/conversion.ts`,
`src/lib/crm-etapas.ts`, `src/app/api/calendly/route.ts`, `src/lib/avisos.ts`, `package.json`, `pnpm-lock.yaml`,
`next.config.ts`, `supabase/migrations`.

## Reglas duras

- **plataforma-datos:** sin propiedades, etapas ni pipeline nuevos (C11); el movimiento va por la cola `crm` que
  entrega la app con su `ProveedorCrm`; el email nunca va en una URL (el GET usa `id=eq.<uuid>`); `fetch` simulado en
  todas las pruebas; ningún `NEXT_PUBLIC_*`, ninguna clave ni host `<ref>.supabase.co` en lo agregado (grep vacío).
- **plataforma-automatizacion:** n8n no participa (`n8n/` intacto); salidas idempotentes por `clave` con
  `on_conflict=clave` + `ignore-duplicates`; la clave es recalculable (`mover_negocio:<lead>:<etapa>:<cita>`); RO-06:
  la salida se encola antes del PATCH que la condiciona (l. 357 antes de l. 360); RO-04: `entregarNegocio` no cambia.
  Guardia `n8n-sin-negocio.test.ts` C1–C11 en verde.
- **reglas-proyecto / R4:** Spec, mapa, `docs/decisiones-equipo.md` y `content/legal/` intactos. Ningún texto de
  interfaz tocado. La persona sigue avanzando: todo fallo de Supabase responde 202, nunca 5xx.
- **stack-app:** lógica en `src/lib/` con prueba co-ubicada; sin dependencias nuevas; zod valida la respuesta del GET
  (`etapaLeadSchema`, l. 305).

## Comandos que corrí (31-dic-2026, nube)

| Comando | Resultado |
|---|---|
| `node scripts/fabrica/alcance.mjs verificar 173` | CUMPLE (salida arriba) |
| `pnpm typecheck` | exit 0 (`next typegen` + `tsc --noEmit`) |
| `pnpm lint` | exit 0 · 0 errores · 25 avisos, ninguno en los 7 archivos del diff |
| `TZ=UTC pnpm test` | exit 0 · 62 archivos · 765 pruebas en verde |
| `TZ=UTC pnpm exec vitest run` de los 5 archivos del diff + `n8n-sin-negocio.test.ts` (verbose) | 121 pruebas en verde; las 11 «#173 · Cn» y las ajustadas («RF-47 · C5/C8/C9/C10», «RF-51 · C7», «INT-1 · C1/C4») listadas en verde |
| `pnpm brain:check` | exit 0 (solo avisos `[tamano]` de agentes que la rama no toca) |
| `pnpm spec:check` | exit 0 · 117 archivos · 0 errores |
| `git diff --stat …` de C11 y de los archivos del alcance NO | vacío |
| `pnpm build` | no corrido: el diff no toca páginas, `next.config.ts` ni dependencias (skill `stack-app`, auditor) |

## FAIL

Ninguno.

## Observaciones (no bloquean)

1. C3 dice «ninguna línea del logger contiene el email», pero el log de respaldo `aviso_dueno_sin_destinatario` (RF-48,
   anterior a la rama y fuera del alcance) sí lo lleva en `texto`; la prueba lo excluye con comentario. Para la próxima
   spec: redactar «ninguna línea que esta tarea agrega» o nombrar la excepción.
2. S2 queda confirmado en el código: cada reserva encola un `mover_negocio` redundante a `demo_agendada` que, si el
   negocio aún no existe en la primera pasada, suma 1 intento (`SIN_NEGOCIO`). Es lo que la spec acepta a cambio de la
   corrección tras cancelar y reagendar; no cambia RO-04.
