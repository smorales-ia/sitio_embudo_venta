# Pruebas en rojo · tarea 66 · bloque 1/4 (RF-42, RF-50)

## Cn → test → falla con
| Cn | Archivo de test | Caso | Falla con |
|---|---|---|---|
| RF-42 · C1 | `src/lib/lead.test.ts` | C1 · leadSchema acepta oferta y respuestas de escritura | `expected undefined to be 'escritura'` |
| RF-42 · C2 | `src/lib/lead.test.ts` | C2 · cada respuesta de escritura acepta solo los valores de la tabla | `rol=dueno: expected true to be false` |
| RF-42 · C3 | `src/lib/lead.test.ts` | C3 · sin oferta leadSchema no cambia | pasa hoy a propósito (guarda de regresión: no debe cambiar tras construir) |
| RF-42 · C4 | `src/lib/lead.test.ts` | C4 · oferta acepta solo diagnostico y escritura | `expected true to be false` (acepta `oferta: "otra"`) |
| RF-42 · C5 | `src/lib/supabase.test.ts` | C5 · toLeadRow con oferta escritura | `expected { …(3) } to deeply equal { …(8) }` |
| RF-42 · C6 | `src/lib/supabase.test.ts` | C6 · sin oferta sigue siendo diagnostico | falla en la fila con `oferta: "diagnostico"` explícito (no se escribe) |
| RF-42 · C7 | `src/lib/registroLead.test.ts` | C7 · con oferta escritura las respuestas van a Supabase y no a HubSpot | `expected { …(3) } to match object { oferta: 'escritura', …(4) }` |
| RF-42 · C8 | `src/lib/migracion-escritura.test.ts` | C8 · leads suma oferta, etapa_venta y las columnas del diseño | `expected '' to contain 'alter table public.leads'` |
| RF-42 · C9 | `src/lib/migracion-escritura.test.ts` | C9 · etapa_venta solo admite sus siete valores | `expected undefined to be defined` |
| RF-42 · C10 | `src/lib/migracion-escritura.test.ts` | C10 · las seis tablas del cerebro con sus columnas y llaves | `bloque citas: expected '' not to be ''` |
| RF-42 · C11 | `src/lib/migracion-escritura.test.ts` | C11 · RLS activo sin políticas y solo service_role | `citas: expected '' to contain 'alter table public.citas enable row l…'` |
| RF-42 · C12 | `src/lib/migracion-escritura.test.ts` | C12 · lead_eventos registra también etapa_venta y oferta | `expected undefined to be defined` |
| RF-42 · C13 | `src/lib/migracion-escritura.test.ts` | C13 · cada cambio que el CRM debe saber encola una salida crm | `expected undefined to be defined` |
| RF-42 · C14 | `src/lib/migracion-escritura.test.ts` | C14 · la migración solo agrega (texto) y C14 · la migración anterior no cambia frente a origin/dev | el de texto pasa hoy (archivo vacío, nada prohibido); el segundo pasa si no hay diff (o si no existe origin/dev). Ambos vigilan tras construir |
| RF-42 · C15 | `src/lib/registroLead.test.ts` | C15 · el mismo email con dos ofertas es una fila y la última oferta manda | `expected undefined to be 'diagnostico'` |
| RF-42 · C16 | `src/lib/migracion-escritura.test.ts` | C16 · leads sigue con una fila por email | pasa hoy (sin sentencias); vigila tras construir |
| RF-50 · C1 | `src/lib/migracion-escritura.test.ts` | RF-50 · C1 · la vista se crea después de citas, conversiones y lead_eventos.etapa_venta | `expected +0 to be 1` |
| RF-50 · C2 | idem | RF-50 · C2 · la vista entrega las 10 columnas de metrica.md | `expected '' not to be ''` |
| RF-50 · C3 | idem | RF-50 · C3 · el mes se cuenta en hora de Chile | `expected '' to contain 'date_trunc(\'month\''` |
| RF-50 · C4 | idem | RF-50 · C4 · cada conteo sale de su tabla y su valor | `public.leads: expected '' to contain 'public.leads'` |
| RF-50 · C5 | idem | RF-50 · C5 · ninguna clave pública lee la vista | `expected '' to match /security_invoker…/` |
| RF-50 · C6 | idem | RF-50 · C6 · la consulta del acta solo usa columnas de la vista | `mes: expected '' to match /\bmes\b/` |
| RF-50 · C7 | idem | RF-50 · C7 · la oferta de cada conteo es la de leads | `expected '' not to be ''` |

En C11 y C13 la prueba lee la migración con tolerancia (si no existe, el texto queda vacío), así que falla por la aserción y no por un error de lectura. C14 (segundo caso) compara con `origin/dev` por `git diff --name-only`; si `origin/dev` no existe en el árbol, no hay con qué comparar y el caso pasa.

## Comando y resumen
`pnpm exec vitest run src/lib/migracion-escritura.test.ts src/lib/lead.test.ts src/lib/supabase.test.ts src/lib/registroLead.test.ts`

Resultado: 20 fallidos (los de arriba) y el resto pasa (C3, C14 ×2, C16 y todos los casos previos de esos archivos). Ningún fallo es por import roto, typo o mock mal armado.

`pnpm typecheck`: 7 errores, todos en mis archivos y todos por lo mismo: `oferta` y `respuestasEscritura` aún no existen en `Lead` / `leadSchema` (`lead.test.ts` 242, 243, 317; `registroLead.test.ts` 113, 162; `supabase.test.ts` 160, 188). Los resuelve el constructor al agregar esos campos a `src/lib/lead.ts` (C1–C4); con el tipo, desaparecen sin tocar los tests.

## Cn sin test
Ninguno. Lo no testeable con vitest: que la consulta de `metrica.md` responda sin error en el panel de Supabase (RF-50, paso del responsable en producción).

## Candado
Archivos de test creados o tocados (el constructor no puede editarlos):
- `src/lib/migracion-escritura.test.ts` (nuevo)
- `src/lib/lead.test.ts`
- `src/lib/supabase.test.ts`
- `src/lib/registroLead.test.ts`
