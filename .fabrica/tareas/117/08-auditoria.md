VEREDICTO: PASA

# Auditoría ciega · tarea 117 · vuelta 1 · commit `14993e159f3a6f471b17cae3e8622657063c53fe`

Diff medido: `git fetch origin dev` y `git diff origin/dev...HEAD -- . ':(exclude).fabrica'` (7 archivos, +296/−11).
De la carpeta de la tarea leí solo `01-spec.md`. Todos los comandos de abajo los corrí yo en este turno.

## Criterios estándar (`node scripts/fabrica/alcance.mjs verificar 117`)

```
CE1 OK · 28 archivos, todos en la spec o en .fabrica/tareas/117/
CE2 OK · ninguna línea agregada calza con un patrón de secreto
CE3 OK · brain:check sin errores:   [tamano] .claude/agents/revisor-ux.md — 61 líneas (máximo 60)
Carril según el diff: sin-ui (revisores: seguridad, codigo)
Criterios estándar: CUMPLE
```

CE4 no aplica (el diff no toca `plantillas/produccion/**`). El aviso de CE3 es de un archivo que el diff no toca.

## Criterios del cambio

| Cn | Veredicto | Evidencia |
|---|---|---|
| C1 | OK | `src/lib/crm-etapas-ruta.test.ts:67-89` «#117 C1 · HubSpot sin permiso de negocios: 502 con su motivo en el log»: importa el `POST` real de `@/app/api/crm/etapas/route` (línea 3), `fetch` global por `vi.stubGlobal` (línea 23), responde 403 `MISSING_SCOPES` a `GET …/pipelines/deals`; afirma 502, `{ ok: false }`, `Cache-Control: no-store`, solo una URL pedida (HubSpot, ninguna de Supabase), `Authorization: Bearer pat-prueba`, línea `console.error` con `evento`, `ruta` y `motivo: "HubSpot respondió 403 al leer los pipelines"`, y que ni `pat-prueba` ni `MISSING_SCOPES` salen por consola. En verde (salida abajo). |
| C2 | OK | `src/lib/crm-etapas-ruta.test.ts:91-112` «#117 C2 · pipeline default sin negocios: 200 y nada que aplicar»: pipeline `default` con las seis etiquetas, búsqueda `{ results: [] }`; afirma 200, `{ ok: true, negocios: 0, aplicados: 0 }`, filtro `{ propertyName: "pipeline", operator: "EQ", value: "default" }`, ninguna URL de Supabase y `console.error` sin llamadas. En verde. |
| C3 | OK | `src/lib/crm-etapas-ruta.test.ts:114-128` «#117 C3 · pipeline sin la etiqueta: 502 con su motivo en el log»: afirma 502, `{ ok: false }`, no se pidió `…/deals/search`, motivo `"No existe el pipeline «Escritura en un clic» en HubSpot"`. En verde. |
| C4 | OK | `src/lib/crm-etapas.ts:92-97` (`MAX_MOTIVO = 300`, `motivoDelFallo`) y `:152-156` (el `catch (e)` anota `{ motivo }` y responde `fallo(502)`). Test `src/lib/crm-etapas.test.ts:299-313` «#117 C4 …»: 502, `fetch` de Supabase no llamado, log con `ruta` y `motivo`, `JSON.stringify(r.body)` sin `HubSpot`. `grep -n "C13" src/lib/crm-etapas.test.ts` → sin resultados: el caso «C13» ya no existe. |
| C5 | OK | `src/lib/crm-etapas.test.ts:315-326` «#117 C5 …»: `"x".repeat(400)` → motivo `"x".repeat(300)`; texto suelto `"fallo raro"` → `"sin detalle"`; ambos 502 `{ ok: false }`. En verde. |
| C6 | OK | `n8n/codigo/crm-etapas.mjs:19-37` `pasadaEtapas` firma `{}`, llama `app + "/api/crm/etapas"` con `Content-Type` y `X-Iapro-Firma`, devuelve el resumen (parsea si es texto). Test `src/lib/crm-etapas-n8n.test.ts:87-103` «#117 C6 …»: una sola llamada (`toHaveBeenCalledTimes(1)`), método, URL, cuerpo, encabezados iguales a `firmar(crypto, "{}", SECRETO, AHORA_MS)`, y el caso texto `'{"ok":true,"negocios":2,"aplicados":1}'`. En verde. |
| C7 | OK | `n8n/codigo/crm-etapas.mjs:32-35`: `estado = e.httpCode \|\| e.response.status \|\| "sin dato"` y lanza `La pasada de etapas del CRM falló (estado ${estado}): ${mensaje}`. Test `:105-120` «#117 C7 …»: los dos mensajes exactos (`estado 502` y `estado sin dato`) y ninguno contiene el secreto. En verde. |
| C8 | OK | `n8n/workflows/pruebas/embudo-crm-etapas.json:26`: el `jsCode` copia el bloque y, fuera de él, llama `pasadaEtapas({ httpRequest: (peticion) => this.helpers.httpRequest(peticion), … secreto: $env.N8N_HMAC_SECRET …})` sin `try/catch`. Test `:122-145` «#117 C8 · el nodo no se traga el error»: bloque idéntico al `.mjs` y con `pasadaEtapas`, fuera del bloque `pasadaEtapas(`, `$env.APP_URL`, `$env.N8N_HMAC_SECRET` y sin `catch` ni `ok: false`; 1 `scheduleTrigger`, 1 nodo de código, `active: false`, sin `credentials`; además ejecuta el `jsCode` real con `this.helpers.httpRequest` simulado y comprueba que rechaza con el mensaje y que en el caso bueno devuelve `[{ json: … }]`. «C15» y «C16» en verde (salida abajo). |
| C9 | OK | `TZ=UTC pnpm vitest run src/lib/n8n-sin-negocio.test.ts` → 11/11 en verde (C1 a C11 de RN-15), con el bloque y el JSON cambiados. `CAMPOS_NEGOCIO` (`n8n-sin-negocio.test.ts:47-48`) exige el token exacto (`etapa_venta`, no «etapas»); «estado» no está en la lista. |

## Alcance (archivo del diff → dentro / fuera)

| Archivo | §4 | Veredicto |
|---|---|---|
| `src/lib/crm-etapas.ts` | modificar | dentro |
| `src/lib/crm-etapas.test.ts` | modificar | dentro |
| `src/lib/crm-etapas-ruta.test.ts` | crear | dentro |
| `n8n/codigo/crm-etapas.mjs` | modificar | dentro |
| `n8n/codigo/crm-etapas.d.mts` | modificar | dentro |
| `n8n/workflows/pruebas/embudo-crm-etapas.json` | modificar | dentro |
| `src/lib/crm-etapas-n8n.test.ts` | modificar | dentro |

Alcance NO respetado: `src/app/api/crm/etapas/route.ts`, `src/lib/proveedores/*`, `src/lib/salidas.ts`, `n8n/*salidas*`,
las migraciones, la Spec y las guías no aparecen en el diff. Los códigos de la ruta no cambian (`fallo(502)` sigue en
`crm-etapas.ts:156`); el cuerpo sigue `{ ok: false }` y el motivo va solo al log.

## Reglas duras

- Intocables (R4): `git diff --stat origin/dev...HEAD -- docs/_md docs/decisiones-equipo.md content/legal docs/brain .claude .github package.json pnpm-lock.yaml next.config.ts` → vacío. Spec, mapa, legales, decisiones, hooks, workflows de GitHub y dependencias intactos.
- Secretos: CE2 OK; `grep -c NEXT_PUBLIC` sobre el diff → 0. Los valores de los tests son inventados (`pat-prueba`, `prueba-prueba-prueba`, `sb_secret_x`, `abcdefghijklmnopqrst.supabase.co`). El JSON del workflow sigue sin `credentials` (C8/C15).
- `plataforma-automatizacion`: n8n no decide (C9 en verde: sin `IF`/`Switch`/`Filter`, sin campos de negocio, sin `api.hubapi.com` ni `HUBSPOT_TOKEN` en n8n); el nodo solo transporta y ahora falla en rojo. Ningún test llama red real (`fetch` global y `httpRequest` simulados).
- `plataforma-datos` / `stack-app`: el `motivo` que va al log es el texto que arma el adaptador (`src/lib/proveedores/hubspot-crm.ts:133-150,180`: «Error de red con HubSpot al …», «HubSpot respondió N al …», «respuesta ilegible», «No existe el pipeline …»), sin cuerpo de la respuesta, sin token ni email; la respuesta HTTP no cambia. C1 lo prueba con el adaptador real.
- `reglas-proyecto`: sin textos de interfaz nuevos; nada de decisiones de producto tocado. Sin choque entre skills y spec; S4 de la spec (la skill `stack-app` dice que solo `src/lib/` entra a vitest y el config real incluye `src/**/*.test.ts`) es un dato de skill desactualizado, sin efecto en esta tarea.

## Comandos que corrí (HEAD `14993e1`)

| Comando | Resultado |
|---|---|
| `node scripts/fabrica/alcance.mjs verificar 117` | CE1 OK · CE2 OK · CE3 OK · CUMPLE (arriba) |
| `pnpm typecheck` | exit 0 (`next typegen` + `tsc --noEmit` sin errores) |
| `TZ=UTC pnpm test` | `Test Files 44 passed (44) · Tests 529 passed (529)` |
| `TZ=UTC pnpm vitest run src/lib/n8n-sin-negocio.test.ts src/lib/crm-etapas-n8n.test.ts src/lib/crm-etapas-ruta.test.ts src/lib/crm-etapas.test.ts` | 34/34 en verde: RN-15 C1–C11; «#117 C1» a «#117 C8»; «C15», «C16», «C14» |
| `pnpm lint` | exit 0 · 0 errores, 23 warnings preexistentes (ninguno en líneas del diff) |
| `pnpm test:hooks` | `tests 1049 · pass 1021 · fail 0 · skipped 28` |
| `pnpm spec:check` | mapa al día (sha `ad9d65a48bdde43f`) · 116 archivos · 0 errores |
| `pnpm build` | no corrido: el diff no toca páginas, `next.config.ts` ni dependencias (regla d. del auditor) |

## FAIL

Ninguno.

## Observaciones (no afectan el veredicto)

- Pendiente para Sergio que la spec ya anota (§6 S1): republicar a mano el nodo «Pasada de etapas del CRM» en el n8n
  **iapro · PRODUCCIÓN** y sumar al token de HubSpot los alcances de negocios; sin eso la pasada sigue en 502, ahora
  con `motivo` en Railway y la ejecución de n8n en rojo.
