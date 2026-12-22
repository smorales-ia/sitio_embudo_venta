BLOQUEADO: decisión de producto — ¿Sergio permite un IF «¿`/api/salud` respondió `ok`?» en el flujo `supabase-despierto`? Hoy RN-15 y el innegociable 5 (CLAUDE.md) dicen que n8n nunca decide, y `src/lib/n8n-sin-negocio.test.ts` (C2 y C4) solo admite un IF de «hay filas o no». Alternativa sin IF: que el aviso salte solo cuando la llamada falla (el error de la HTTP, que el modelo ya trae), sin mirar el cuerpo de la respuesta. Elige una de las dos.

# Recepción · tarea 119 · issue #119 (chore: chequeo de salud de Supabase en el n8n de iapro · PRODUCCIÓN)

## Interfaz
`APP` (transversal al repo: workflow de n8n y brain). Scope `embudo-iapro` (`interfaces[].scope` de `factory.config.json`).

## Tipo
`chore` (el del título del issue).

## Requisitos
El issue no cita RF ni RN: dice «no hay RF ni RNF que cubra esto, es infraestructura». Lo que pide, por punto:
1. Flujo del embudo desde `n8n/workflows/pruebas/supabase-despierto.json` (modelo, `"active": false`): trigger diario en hora de Chile, `GET {{ $env.APP_URL }}/api/salud` y, si no responde `{"ok":true,"supabase":"ok"}` o la llamada falla, correo por Brevo a `<responsable>`. Contexto: skill `plataforma-automatizacion` §Secretos y §Los workflows de hoy; Spec no aplica.
2. Quitar los nodos `iapro-dev` e `iapro-qa` (variables `SUPABASE_IAPRO_DEV_KEY` y `SUPABASE_IAPRO_QA_KEY`, que no existen en el n8n de iapro).
3. Prueba de copia idéntica, como `src/lib/salidas-n8n.test.ts` y `src/lib/crm-etapas-n8n.test.ts`.
4. Brain: `docs/brain/infra-y-cuentas.md` §3 (el ping deja de ser cron del hosting) y §4.1 (fila de flujos publicados), y cerrar el pendiente del 15-dic-2026.
5. Pasos manuales de `<responsable>` escritos en el brain: publicar el flujo en el n8n iapro · PRODUCCIÓN y luego apagar el cron `supabase-despierto` del hosting (ese orden).

Punto de choque: el punto 1 exige un IF de «respondió ok», que la guardia C2 de `n8n-sin-negocio.test.ts` rechaza en `n8n/workflows/pruebas/` (y la skill `plataforma-automatizacion` lo marca como cambio de arquitectura). Ver la primera línea.

## Archivos probables
| Ruta | Estado | Por qué |
|---|---|---|
| `n8n/workflows/pruebas/supabase-despierto.json` | existe | cambia: quitar nodos dev/qa, ajustar el aviso, `active` sigue `false` |
| `src/lib/supabase-despierto-n8n.test.ts` | a crear | prueba de copia idéntica (patrón de `salidas-n8n.test.ts`) |
| `docs/brain/infra-y-cuentas.md` | existe | §3 y §4.1 |
| `src/lib/n8n-sin-negocio.test.ts` | existe, sin cambio | su C2 es lo que bloquea el IF; no se toca |

No hay código de la app: `/api/salud` no cambia (el issue lo dice).

## Riesgo previsible
- `n8n/workflows/**` es **alto** (`riesgo.reglas_proyecto`, skill `plataforma-automatizacion`): nunca auto-merge; lo decide `<responsable>`.
- Un workflow no verificable en n8n real es `alto` por el juicio de la skill.
- No toca rutas bloqueadas por el candado (`.claude/`, `.github/`, `*.check.mjs`).
- Secretos: el aviso usa `BREVO_API_KEY` y `EMAIL_REMITENTE`, que ya existen en n8n. Ninguno nuevo.

## Pedidos hermanos
Ninguno. El issue no nombra otro pedido ni un número.

## Adjuntos
No hay `<T>/adjuntos/INDICE.md`.

## Dudas
1. (Bloquea) El IF de «ok» frente a RN-15 y C2: ver la primera línea.
2. Si Sergio elige la alternativa sin IF: el aviso no saltaría si `/api/salud` responde 200 con `ok` distinto de `true`. Hoy `/api/salud` responde 503 cuando Supabase falla, según el issue; `<responsable>` confirma ese contrato al decidir.
3. La hora del correo: el modelo ya formatea en `America/Santiago`; el disparo se pone a las 8:00 de Chile (el modelo lo tiene). El brain dice 00:00 UTC para el cron actual: el cambio de hora es parte del pedido, no lo decido aquí.
4. El `supuesto` de que este repo vigila solo el embudo es del issue; lo tomo como dado.
5. La receta de publicar y apagar la deja `<responsable>`; la fábrica no toca n8n ni el hosting.
