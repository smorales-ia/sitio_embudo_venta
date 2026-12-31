# Pruebas en rojo · tarea 153 · bloque 3/5 · RF-66

## Cn → test

| Cn | Archivo | Caso | Falla con |
|---|---|---|---|
| C1 | `src/lib/lead.test.ts` | RF-66 · C1 · el alta del boletín no pide teléfono ni preguntas | `to have property "correoSecuencia" with value 's4'` |
| C2 | `src/lib/supabase.test.ts` | RF-66 · C2 · la fila del alta del boletín | la fila no trae `correo_secuencia` |
| C3 | `src/lib/lead.test.ts` | RF-66 · C3 · sin privacidad o sin la casilla de marketing no se guarda nada | `b: expected true to be false` |
| C4 | `src/lib/registroLead.test.ts` | RF-66 · C4 · un email nuevo queda en s4 y en HubSpot como lead | 3 llamadas en vez de 4 (sin `rpc/lead_por_email`) |
| C5 | `src/lib/registroLead.test.ts` | RF-66 · C5 · un lead que ya existe solo guarda la casilla de marketing | `expected [] to have a length of 1` (sin `PATCH`) |
| C6 | `src/lib/registroLead.test.ts` | RF-66 · C6 · Supabase caído: el alta queda en los logs y no pisa nada | hace `POST /leads` con Supabase caído |
| C7 | `src/lib/boletin.test.ts` | RF-66 · C7 · el formulario pide email, privacidad y marketing | `Cannot find package '@/components/BoletinPie'` (archivo nuevo de §4) |
| C8 | `src/lib/boletin.test.ts` | RF-66 · C8 · el envío no deja a la persona esperando | ídem |
| C9 | `src/lib/boletin.test.ts` | RF-66 · C9 · el formulario del pie con los textos de /empezar | ídem |
| C10 | `src/lib/boletin.test.ts` | RF-66 · C10 · enviando, listo y errores | ídem |
| C11 | `src/lib/sitio.test.ts` | RF-66 · C11 · los textos del boletín del pie (incluye el `grep` del criterio) | `falta boletinPie en src/content/sitio.ts` |
| C12 | `src/lib/sitio.test.ts` | RF-66 · C12 · el boletín va solo en el pie del sitio | `expected [] to have a length of 1` |
| C13 a C16 | `src/content/email-campana.test.ts` | RF-66 · C13 … C16 | `armarCorreoBoletin is not a function` · `codigoBoletin is not a function` |
| C17, C18, C24 | `src/lib/correos/secuencia-diagnostico.test.ts` | RF-66 · C17, C18, C24 | no se encola ningún boletín |
| C19 a C22 | `src/lib/correos/secuencia-diagnostico.test.ts` | RF-66 · C19 … C22 | `expected [] to have a length of 1` (no hay lectura de `s4`) |
| C23 | `src/lib/correos/secuencia-diagnostico.test.ts` | RF-66 · C23 · si Supabase o la cola fallan nadie se queda esperando | no hay línea de log con `secuencia: "s4"` |
| C25 | `src/lib/integracion-campana.test.ts` | INT-1 · C2 y INT-1 · C5 | `expected [] to deeply equal ['boletin-2026-12']` · `expected 0 to be greater than 0` |

## Comando y resumen
```
pnpm exec vitest run src/lib/lead.test.ts src/lib/supabase.test.ts src/lib/registroLead.test.ts src/lib/boletin.test.ts src/lib/sitio.test.ts src/content/email-campana.test.ts src/lib/correos/secuencia-diagnostico.test.ts src/lib/integracion-campana.test.ts
```
Test Files 8 failed (8) · Tests 22 failed | 162 passed (184). Además, los 4 casos de `boletin.test.ts` (C7 a C10) no
llegan a correr hasta que existan sus módulos.

`pnpm typecheck`: solo 5 errores, todos de módulos o exports que §4 manda crear (`armarCorreoBoletin`, `codigoBoletin`,
`@/components/BoletinPie`, `@/lib/boletin`, `boletinPie`).

Se comprobó que las pruebas se pueden cumplir: con una implementación desechable en una copia fuera del repo, la suite
entera dio 820 de 820.

## Contrato que las pruebas fijan y la spec no decía
- `boletin.ts`: `boletinSchema`, `leadDelBoletin(formulario, fechaIso)` y
  `suscribirBoletin(formulario, trampa, enviar = enviarLead)` → `{ estado: "inicial" | "listo", errores? }`.
- `BoletinPieVista` se puede pintar solo con `{ estado, errores }`; sus demás props son opcionales.
- `codigoBoletin(ahora)` y `armarCorreoBoletin(ahora, datos, catalogo?)` en `email-campana.ts`.
- C5: hay un solo `PATCH`; si se anota la marca de HubSpot, no puede ser con un segundo `PATCH`.

## Desvíos de la spec
- C17 a C24: el `id` `"lead-s4"` de la spec lo rechaza `firmarToken` (RN-13: número o uuid). Se usa
  `00000000-0000-4000-8000-000000000066`; la clave es `secuencia:<ese uuid>:boletin-<aaaa-mm>`.
- `secuencia-diagnostico.test.ts`, «RF-61 · C9»: el tope de lecturas de `leads` pasa de 3 a 4, por la lectura de S4.
- `sitio.test.ts`: la prueba «sin boletín, sin /seguridad y sin Términos» pasa a «sin /seguridad y sin Términos».
- `integracion-campana.test.ts`: DANI sale solo de las listas `codigosSinS3`; las de `codigosS3` siguen ciertas.

## Cn sin test
Ninguno.

## Para el constructor
`src/lib/hubspot.ts` no necesita cambios para C5 y C6: `toHubSpotProperties` ya omite lo que no viene.

## Candado
- `src/lib/lead.test.ts`
- `src/lib/supabase.test.ts`
- `src/lib/registroLead.test.ts`
- `src/lib/boletin.test.ts` (nuevo)
- `src/lib/sitio.test.ts`
- `src/content/email-campana.test.ts`
- `src/lib/correos/secuencia-diagnostico.test.ts`
- `src/lib/integracion-campana.test.ts`
