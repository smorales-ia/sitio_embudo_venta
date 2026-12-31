# Pruebas · tarea 153 · bloque 5/5 · INT-1 (integración)

**No hay rojo en este bloque, y es lo esperado.** `01-spec-INT-1.md` no cambia código de la app (§3 NO): prueba juntas
las piezas que los bloques 1 a 4 ya construyeron. Los 13 casos pasan hoy, así que la etapa de construcción no tiene nada
que construir. No se midió que fallen quitando una pieza (el probador no toca código de la app).

## Cn → test

C1 a C13 en `src/lib/integracion-campana-c.test.ts` (nuevo). Cada caso se llama como lo pide su «Verifica».

| Cn | Caso | Falla con |
|---|---|---|
| C1 | INT-1 · C1 · S3 cada 15 días y la invitación en el quinto, medidos por el webhook | pasa |
| C2 | INT-1 · C2 · quien termina S2 entra a S3 por el quincenal | pasa |
| C3 | INT-1 · C3 · la pausa a los 90 días y el clic de Brevo que la reactiva | pasa |
| C4 | INT-1 · C4 · la baja de Brevo manda y solo la casilla marcada otra vez la levanta | pasa |
| C5 | INT-1 · C5 · el rebote duro de un correo de S3 saca a quien no está activo | pasa |
| C6 | INT-1 · C6 · el alta del pie entra a s4 y recibe un boletín al mes | pasa |
| C7 | INT-1 · C7 · S4 recibe el boletín y la queja de Brevo lo apaga | pasa |
| C8 | INT-1 · C8 · quien ya está en S3 y se suscribe desde el pie sigue en S3 | pasa |
| C9 | INT-1 · C9 · quien está en baja vuelve desde el pie solo con la casilla y a su segmento | pasa |
| C10 | INT-1 · C10 · S3 y el boletín salen armados para Brevo con la etiqueta que el webhook reconoce | pasa |
| C11 | INT-1 · C11 · el botón de la invitación lleva a la agenda y la baja del correo saca de S3 y de S4 | pasa |
| C12 | INT-1 · C12 · cada token, cada firma y el campo trampa abren solo su puerta | pasa |
| C13 | INT-1 · C13 · con Supabase caído no se marca, no se duplica y nadie se queda esperando | pasa |

## Comandos y resumen

- `pnpm exec vitest run src/lib/integracion-campana-c.test.ts` → **13 pasadas, 0 fallidas**.
- El primer comando de C15 (más `src/lib/fin-de-linea.test.ts`) → 30 archivos, **480 pasadas, 0 fallidas**.
- El segundo comando de C15 (`git diff --name-only origin/dev...HEAD -- …`) → no imprime nada.
- `pnpm typecheck` en verde; `pnpm exec eslint` del archivo nuevo, sin avisos.

## Cn sin test (se miden con comando)

- **C14:** `pnpm vitest run src/lib/integracion-campana.test.ts src/lib/integracion-asistencia.test.ts` (en verde dentro
  de la corrida de arriba) y `git diff origin/dev...HEAD -- src/lib/integracion-campana.test.ts
  src/lib/integracion-asistencia.test.ts ':(exclude).fabrica' | grep -cE '^-.*it\('` → `0`. Los dos archivos no cambian
  en este bloque.
- **C15:** son los dos comandos de la spec (miden la suite y el diff de la rama).

## Detalle

- C4: `lead_eventos` copia el segmento en cada cambio, así que Carla tiene varias filas con `ninguna`; se afirma la que
  dejó P(2027-01-06).

## Candado

- `src/lib/integracion-campana-c.test.ts` (nuevo)
