# Pruebas en rojo · bloque 2/6 · RF-52 y RN-18 (tarea escritura-c)

## Contrato que fijan los tests (el constructor lo sigue)
- `src/lib/etapas.ts` exporta `ORDEN_ETAPAS`, `esAvance(actual|null, nueva)`, `etapaAAplicar(actual|null, propuesta, origen)`, `etapaTrasCancelarDemo(actual|null)`, `filtroEtapasAnteriores(nueva)` y `filtroEtapaExacta(etapa)`.
- `src/lib/crm-etapas.ts` exporta `manejarEtapasCrm(deps)` con `deps = { cuerpo, firma, secreto, supabase, crm, ahora?, fetchImpl?, sleep?, logger? }` (misma forma que `manejarPendientesSalidas`) y devuelve `{ status, body }`.
- El `PATCH` a `leads` lleva `Prefer: return=minimal`, el filtro `filtroEtapasAnteriores(<etapa nueva>)` tras `leads?id=eq.<id>&`, y el email viaja solo en el cuerpo de `rpc/lead_por_email`.
- `n8n/codigo/crm-etapas.mjs` exporta `firmar(crypto, cuerpo, secreto, ahoraMs)` y trae el bloque `// <bloque-puro crm-etapas>` … `// </bloque-puro>`.

## Cn → test → falla con
| Cn | Archivo de test | Caso | Falla con |
|---|---|---|---|
| RN-18 · C1 a C10 | `src/lib/etapas.test.ts` | «C1 · el orden del embudo…» a «C10 · etapas.ts es lógica pura y el webhook usa sus reglas» | `Error: Cannot find package '@/lib/etapas'` (módulo que la spec crea; C10 además exige que `calendly-webhook.ts` lo importe) |
| RF-52 · C1 a C13 | `src/lib/crm-etapas.test.ts` | «C1 · 503 sin configuración» a «C13 · el CRM caído no filtra su error» | `Error: Cannot find package '@/lib/crm-etapas'` (módulo que la spec crea) |
| RF-52 · C14 | `src/lib/crm-etapas.test.ts` | «C14 · el Route Handler es delgado y no exporta runtime» (lectura de `route.ts`; además van los dos `grep` de la spec) | mismo import roto; con el módulo, `expect(ruta.length).toBeGreaterThan(0)` mientras `route.ts` no exista |
| RF-52 · C15 | `src/lib/crm-etapas-n8n.test.ts` | «C15 · copia idéntica del JSON, cada hora» | `Error: Cannot find module '../../n8n/codigo/crm-etapas.mjs'` (lo crea la spec) |
| RF-52 · C16 | `src/lib/crm-etapas-n8n.test.ts` | «C16 · firma igual que la app y llama solo a la ruta» | ídem |
| RF-52 · C17 | `src/lib/n8n-sin-negocio.test.ts` (modificado) | «C1 · recorre todos los workflows…» (suma `embudo-crm-etapas.json`) | `AssertionError: expected [ 'embudo-email-envios.json', …(3) ] to include 'embudo-crm-etapas.json'` |
| RN-18 · C11 | — | — | sin test nuevo: es el comando de regresión (abajo) |

## Comando y resumen
`pnpm exec vitest run src/lib/etapas.test.ts src/lib/crm-etapas.test.ts src/lib/crm-etapas-n8n.test.ts src/lib/n8n-sin-negocio.test.ts`
→ Test Files 4 failed (4) · Tests 1 failed | 10 passed (11). Los tres archivos nuevos fallan por el módulo que la spec crea (no pueden cargar); en `n8n-sin-negocio.test.ts` falla solo «C1» por su aserción y los otros 10 casos siguen verdes.

`pnpm typecheck`: los únicos errores en mis archivos son TS2307 de los tres módulos que la spec crea (`@/lib/etapas`, `@/lib/crm-etapas`, `n8n/codigo/crm-etapas.mjs`); desaparecen cuando el constructor los cree (con su `crm-etapas.d.mts` y el `firmar(crypto, cuerpo, secreto, ahoraMs)` tipado). Sin otro error de tipos.

## Cn sin test vitest
- RN-18 · C11 (regresión del webhook): se mide con `pnpm vitest run src/lib/calendly-webhook.test.ts src/lib/integracion-escritura.test.ts src/lib/salidas.test.ts src/lib/proveedores/hubspot-crm.test.ts src/lib/n8n-sin-negocio.test.ts`; los tests ya existen y no se tocan.
- RF-52 · C14 y C10 (`grep`): además de los comandos de la spec, los cubren «C14» y «C10» con `readFileSync`.
- RF-52 · C17: lo cubre el caso «C1» de `n8n-sin-negocio.test.ts`; el resto de la guardia (C2, C5, C10) ya corre sobre todos los workflows y se pondrá en rojo solo si el nuevo los viola.

## Candado (el constructor no puede editarlos)
- `src/lib/etapas.test.ts`
- `src/lib/crm-etapas.test.ts`
- `src/lib/crm-etapas-n8n.test.ts`
- `src/lib/n8n-sin-negocio.test.ts`
