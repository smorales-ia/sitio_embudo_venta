# Construcción · tarea escritura-c · bloque 2/6 (RF-52, RN-18) · vuelta 2
Estado: LISTA

## Archivos
| Ruta | A/M/D | Qué y por qué |
|---|---|---|
| `src/lib/etapas.ts` | M | **vuelta 2** · suma `filtroEtapaAplicable(actual, nueva)`: `filtroEtapaExacta("perdido")` cuando el lead está en `perdido` y, en cualquier otro caso, exactamente `filtroEtapasAnteriores(nueva)`. `filtroEtapasAnteriores` no cambia (RN-18 · C8 fija su texto) |
| `src/lib/crm-etapas.ts` | M | **vuelta 2** · el `PATCH` usa `filtroEtapaAplicable(actual, nueva)` en vez de `filtroEtapasAnteriores(nueva)`: sacar a un lead de `perdido` desde el CRM ahora sí toca la fila y `aplicados` deja de mentir |
| `src/lib/etapas.ts` | A | RN-18 en un solo lugar: `ORDEN_ETAPAS` (las seis en línea, `perdido` fuera), `esAvance`, `etapaAAplicar` (con `origen` app · crm · conversion), `etapaTrasCancelarDemo` y los dos fragmentos de filtro de PostgREST. Lógica pura: sin `fetch`, sin variables, sin datos personales |
| `src/lib/calendly-webhook.ts` | M | RN-18: salen el `Set` `ETAPAS_ANTES_DE_LA_DEMO` y los dos filtros literales; ahora usa `etapaAAplicar`, `filtroEtapasAnteriores`, `etapaTrasCancelarDemo` y `filtroEtapaExacta`. Mismas URL, mismos cuerpos y mismas respuestas que antes |
| `src/lib/crm-etapas.ts` | A | RF-52: `manejarEtapasCrm` — 503 sin configuración, 401 sin firma sobre el cuerpo crudo, 400 con un cuerpo que no sirve, la ventana de 65 min, la lista desde `negociosModificadosDesde` o desde el cuerpo, la traducción de las seis etiquetas y el `PATCH` con la condición de RN-18 repetida en la base |
| `src/app/api/crm/etapas/route.ts` | A | RF-52: Route Handler delgado (cuerpo crudo, encabezado de firma, variables del servidor y `crearProveedorCrm`); sin `export const runtime` |
| `n8n/workflows/pruebas/embudo-crm-etapas.json` | A | RF-52: disparo cada hora + un nodo de código que firma y llama a la ruta; `active: false`, sin credenciales, sin `IF`/`Switch`/`Filter` |
| `n8n/codigo/crm-etapas.mjs` | A | RF-52: bloque puro `// <bloque-puro crm-etapas>` con `firmar`, copia idéntica del nodo |
| `n8n/codigo/crm-etapas.d.mts` | A | RF-52: tipos del bloque puro para que el test lo importe desde TypeScript |

Ningún archivo del candado se tocó (los cuatro `*.test.ts` de `02-pruebas.md`, incluido
`src/lib/n8n-sin-negocio.test.ts`). Fuera de esa tabla no se tocó nada más.

## Criterios → test que lo cubre
**RN-18** (`pnpm exec vitest run src/lib/etapas.test.ts` → 10 passed):
- C1 → `src/lib/etapas.test.ts` › «C1 · el orden del embudo son las seis etapas y perdido queda fuera»
- C2 → `src/lib/etapas.test.ts` › «C2 · esAvance solo mira hacia adelante»
- C3 → `src/lib/etapas.test.ts` › «C3 · no retrocede»
- C4 → `src/lib/etapas.test.ts` › «C4 · perdido solo desde el CRM o la conversión»
- C5 → `src/lib/etapas.test.ts` › «C5 · de perdido solo se sale desde el CRM o la conversión»
- C6 → `src/lib/etapas.test.ts` › «C6 · la misma etapa no se vuelve a escribir»
- C7 → `src/lib/etapas.test.ts` › «C7 · cancelación vuelve a calificado»
- C8 → `src/lib/etapas.test.ts` › «C8 · el filtro repite la condición en la base»
- C9 → `src/lib/etapas.test.ts` › «C9 · un valor que no es una etapa no se aplica y no lanza»
- C10 → `src/lib/etapas.test.ts` › «C10 · etapas.ts es lógica pura y el webhook usa sus reglas»
- C11 → `pnpm exec vitest run src/lib/calendly-webhook.test.ts src/lib/integracion-escritura.test.ts src/lib/salidas.test.ts src/lib/proveedores/hubspot-crm.test.ts src/lib/n8n-sin-negocio.test.ts` → verde; y la suite entera: **Test Files 40 passed (40) · Tests 445 passed (445)**

**RF-52** (`pnpm exec vitest run src/lib/crm-etapas.test.ts src/lib/crm-etapas-n8n.test.ts` → 16 passed):
- C1 → `src/lib/crm-etapas.test.ts` › «C1 · 503 sin configuración»
- C2 → `src/lib/crm-etapas.test.ts` › «C2 · 401 sin firma válida»
- C3 → `src/lib/crm-etapas.test.ts` › «C3 · 400 con un cuerpo que no sirve»
- C4 → `src/lib/crm-etapas.test.ts` › «C4 · la ventana de la pasada» (65 min: `VENTANA_PASADA_MS`)
- C5 → `src/lib/crm-etapas.test.ts` › «C5 · sin adaptador del CRM la pasada no falla»
- C6 → `src/lib/crm-etapas.test.ts` › «C6 · aplica el avance que llegó del CRM»
- C7 → `src/lib/crm-etapas.test.ts` › «C7 · no retrocede una etapa»
- C8 → `src/lib/crm-etapas.test.ts` › «C8 · perdido llega desde el CRM en cualquier etapa»
- C9 → `src/lib/crm-etapas.test.ts` › «C9 · mapea las seis etiquetas del pipeline»
- C10 → `src/lib/crm-etapas.test.ts` › «C10 · no escribe lead_eventos ni encola salidas»; además
  `grep -n "lead_eventos\|encolarSalida" src/lib/crm-etapas.ts` → sin líneas (salida 1)
- C11 → `src/lib/crm-etapas.test.ts` › «C11 · un negocio sin lead en Supabase no detiene la pasada»
- C12 → `src/lib/crm-etapas.test.ts` › «C12 · Supabase caído deja constancia y responde 502»
- C13 → `src/lib/crm-etapas.test.ts` › «C13 · el CRM caído no filtra su error»
- C14 → `src/lib/crm-etapas.test.ts` › «C14 · el Route Handler es delgado y no exporta runtime»; los dos `grep` de
  la spec: los cinco patrones aparecen (líneas 10, 11, 14, 17, 18, 19, 20) y `grep -c "export const runtime"` → `0`
- C15 → `src/lib/crm-etapas-n8n.test.ts` › «C15 · copia idéntica del JSON, cada hora»
- C16 → `src/lib/crm-etapas-n8n.test.ts` › «C16 · firma igual que la app y llama solo a la ruta»
- C17 → `pnpm exec vitest run src/lib/n8n-sin-negocio.test.ts` → 11 passed (C1 incluye `embudo-crm-etapas.json`)

**Estándar:** `node scripts/fabrica/alcance.mjs verificar escritura-c` → «Criterios estándar: CUMPLE» (CE1 OK · CE2 OK ·
CE3 OK); CE4 no aplica y `node scripts/fabrica/base-vigente.mjs revisar --spec …` sale 0 («SIN PLANTILLAS»).
`pnpm typecheck` limpio y `pnpm lint` con 0 errores (20 warnings, todas de archivos que ya estaban así).

## Pendientes del aprobador (vuelta 2)
- **[rev-codigo] `src/lib/etapas.ts:83` y su uso en `src/lib/crm-etapas.ts:192` — la regla y el filtro se contradicen
  cuando el lead está en `perdido`: atendido tal cual lo pidió el aprobador.**
  - `src/lib/etapas.ts` suma `filtroEtapaAplicable(actual, nueva)`: devuelve `filtroEtapaExacta("perdido")` cuando
    `actual === "perdido"` y, en cualquier otro caso, exactamente `filtroEtapasAnteriores(nueva)` (una sola llamada, sin
    copiar su texto).
  - `src/lib/crm-etapas.ts` guarda la etapa leída en `const actual` y el `PATCH` usa `filtroEtapaAplicable(actual, nueva)`.
    `filtroEtapasAnteriores(nueva)` ya no aparece en el archivo, y el import cambió a `filtroEtapaAplicable`.
  - `filtroEtapasAnteriores` **no se tocó** (RN-18 · C8 fija su texto literal) y ningún test del candado se editó.
  - Verificación pedida: `pnpm exec vitest run src/lib/etapas.test.ts src/lib/crm-etapas.test.ts
    src/lib/crm-etapas-n8n.test.ts src/lib/n8n-sin-negocio.test.ts` → **Test Files 4 passed (4) · Tests 37 passed (37)**
    (RF-52 · C6 sigue viendo `or=(etapa_venta.is.null,etapa_venta.in.(lead,calificado,demo_agendada))` y RF-52 · C8
    sigue con `etapa_venta=not.eq.perdido`); `grep -n "filtroEtapaAplicable" src/lib/etapas.ts src/lib/crm-etapas.ts` →
    `etapas.ts:102` y `crm-etapas.ts:15` y `crm-etapas.ts:194`; `grep -n "filtroEtapasAnteriores(nueva)"
    src/lib/crm-etapas.ts` → ninguna línea (salida 1).
  - Suite completa: **Test Files 40 passed (40) · Tests 445 passed (445)**. `pnpm typecheck` limpio; `pnpm lint` 0
    errores (20 warnings, las mismas de la vuelta 1).

## Desvíos
- **Vuelta 2 · el caso `perdido → <etapa>` no tiene test vitest.** Los cuatro archivos de prueba del bloque
  (`src/lib/etapas.test.ts`, `src/lib/crm-etapas.test.ts`, `src/lib/crm-etapas-n8n.test.ts`,
  `src/lib/n8n-sin-negocio.test.ts`) están bajo candado en `02-pruebas.md`, así que `filtroEtapaAplicable` queda
  cubierta solo de forma indirecta: los 37 casos existentes prueban que el camino de siempre (`actual !== "perdido"`)
  no cambió, y la rama nueva se verificó por lectura. Propuesta para quien pueda tocar los tests: en
  `src/lib/etapas.test.ts`, `filtroEtapaAplicable("perdido", "prueba")` → `"etapa_venta=eq.perdido"` y
  `filtroEtapaAplicable("demo_agendada", "demo_hecha")` → igual a `filtroEtapasAnteriores("demo_hecha")`; en
  `src/lib/crm-etapas.test.ts`, un lead en `perdido` con el CRM mandando «Prueba» debe producir un `PATCH` cuya URL
  contenga `etapa_venta=eq.perdido`.
- **Vuelta 2 · `src/lib/etapas.ts` no estaba en §4 como «modificar»** (lo creó la vuelta 1, misma fila de la tabla);
  el cambio es el que pidió el aprobador y no agrega conducta fuera del alcance SÍ.
- **`src/lib/n8n-sin-negocio.test.ts` no se tocó**, aunque §4 de RF-52 lo listaba como «modificar» (C17). Está en la
  tabla «Candado» de `02-pruebas.md` y el probador-rojo ya lo dejó con `embudo-crm-etapas.json` dentro de la lista de
  «C1» (línea 91). El criterio C17 se cumple igual: el test pasa con el workflow nuevo.
- **`EtapasCrmDeps.crm` quedó tipado `ProveedorCrm | null | undefined`** (clave obligatoria). El contrato de
  `02-pruebas.md` decía `crm`, pero el test del candado lo arma con `"crm" in extra ? extra.crm : crmSimulado()` y
  `extra.crm` es opcional: con `ProveedorCrm | null` el typecheck falla (TS2322 en `crm-etapas.test.ts:100`). Se
  prefirió admitir `undefined` en el valor antes que hacer la clave opcional, para que quien llame siga obligado a
  decir qué CRM usa.
- **Dos extras pequeños, dentro del alcance SÍ:** `MAX_NEGOCIOS_POR_PASADA = 200` (tope defensivo de la pasada, RN-16)
  y `etapaDesdeElCrm` exportada (la traducción de la etiqueta, para poder probarla y reusarla). Ninguna otra conducta
  nueva.
- **En `src/lib/calendly-webhook.ts`** apareció la constante `ETAPA_DEMO = "demo_agendada"` para no repetir el literal
  en los tres puntos que lo usaban. No cambia nada de lo que hace el webhook.

## Tests que creo mal (no los toqué: decide el aprobador)
- Ninguno. Los 37 casos de los cuatro archivos del candado pasaron tal como estaban escritos.

## Notas para el responsable (fuera de alcance, no se aplicaron)
- Activar el workflow `embudo-crm-etapas` en el **n8n iapro · PRODUCCIÓN** y crear el pipeline «Escritura en un clic»
  con sus seis etapas siguen siendo pasos suyos (spec S5): hasta entonces la ruta responde, y sin pipeline el
  adaptador no devuelve negocios.
- La ventana de la pasada son 65 minutos fijos (spec S2): si el workflow se atrasa más de 5 minutos, los negocios que
  se movieron en ese hueco llegan en la pasada siguiente solo si volvieron a cambiar. Guardar la marca de la última
  pasada exige una migración y ninguna entra en este bloque.
