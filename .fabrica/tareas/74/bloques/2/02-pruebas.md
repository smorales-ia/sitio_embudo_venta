# Pruebas · tarea 74 · bloque 2/7 · RN-17

| Cn | Archivo de test | Caso | Falla con |
|---|---|---|---|
| C1 | src/lib/ofertas/escritura.test.ts | C1 · otro gana | Cannot find package '@/lib/ofertas/escritura' (el módulo lo crea la spec) |
| C2 | idem | C2 · no hago escrituras descarta | idem |
| C3 | idem | C3 · ninguna o mirando es no es momento | idem |
| C4 | idem | C4 · lo demás califica (48 y 180 combinaciones) | idem |
| C5 | idem | C5 · el descartado queda en Supabase y en el CRM con paso preguntas y su motivo | idem |
| C6 | idem | C6 · los textos de descarte están tal cual en §12.4 | idem (además `descarte` no existe en src/content/escritura.ts) |
| C7 | idem | C7 · no es para ti lleva a los videos | idem |
| C8 | idem | C8 · no es el momento lleva a la prueba gratis | idem |
| C9 | idem | C9 · el descarte de la oferta no lleva a Instagram | idem |
| C10 | idem | C10 · la URL del SaaS por defecto es la de la Spec | idem (la aserción ya se cumple: `publico.ts` tiene el valor; queda en rojo solo por el import) |

Comando: `pnpm exec vitest run src/lib/ofertas/escritura.test.ts` → Test Files 1 failed (1), Tests: no tests (el archivo no carga: falta `src/lib/ofertas/escritura.ts`, que la spec crea).
`pnpm typecheck`: el único error de mis archivos es TS2307 en ese mismo import.

## Cn sin test de vitest
- C11: se verifica con `grep -nE "lib/(supabase|hubspot|registroLead|proveedores)|process\.env|use client" src/lib/ofertas/escritura.ts` (salida vacía, código 1); es una revisión de dependencias.
- C12: se verifica con `pnpm vitest run src/lib/calificacion.test.ts src/lib/embudo.test.ts src/lib/lead.test.ts src/lib/supabase.test.ts src/lib/hubspot.test.ts` (pruebas existentes, sin cambios).

## Candado
- src/lib/ofertas/escritura.test.ts
