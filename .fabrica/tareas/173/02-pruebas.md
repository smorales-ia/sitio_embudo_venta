# Pruebas · tarea 173 · vuelta 2

Atiende los pendientes `[probador-rojo]` 2 y 3 de `06-aprobacion.json`. El código ya está construido (add6341): en esta
vuelta solo se ajustan cuentas y claves de las dos pruebas de integración (spec §3, C13 y C14). Código de la app sin tocar.

| Cn | Archivo de test | Caso | Falla con |
|---|---|---|---|
| C1 | `src/lib/calendly-webhook.test.ts` | `#173 · C1 · la cancelación encola el negocio a Lead antes de la etapa` | rojo en vuelta 1: `to have a length of 4 but got 2` |
| C2 | `src/lib/calendly-webhook.test.ts` | `#173 · C2 · fuera de demo agendada la cancelación no mueve el negocio` | rojo en vuelta 1: no había `GET` a `leads` |
| C3 | `src/lib/calendly-webhook.test.ts` | `#173 · C3 · si la cola falla la etapa no se toca y Calendly recibe 202` | rojo en vuelta 1: `200` en vez de `202` |
| C4 | `src/lib/calendly-webhook.test.ts` | `#173 · C4 · sin la etapa del lead no se encola ni se cambia nada` | rojo en vuelta 1: `200` en vez de `202` |
| C5 | `src/lib/calendly-webhook.test.ts` | `#173 · C5 · reprogramación, Diagnóstico o cita desconocida no mueven el negocio` | rojo en vuelta 1: el gemelo de presencia |
| C6 | `src/lib/calendly-webhook.test.ts` | `#173 · C6 · reagendar encola el negocio de vuelta a Demo agendada` | rojo en vuelta 1: faltaba `mover_negocio` |
| C7 | `src/lib/calendly-webhook.test.ts` | `#173 · C7 · si falla encolar el movimiento de la reserva Calendly recibe 202` | rojo en vuelta 1: `200` en vez de `202` |
| C8 | `src/lib/salidas.test.ts` | `#173 · C8 · la clave del movimiento lleva la cita y cada ciclo cuenta` | rojo en vuelta 1: claves sin la cita |
| C9 | `src/lib/salidas.test.ts` | `#173 · C9 · mover_negocio a lead mueve el negocio guardado` | regresión: pasaba antes de construir |
| C10 | `src/lib/proveedores/hubspot-crm.test.ts` | `#173 · C10 · mueve el negocio a la etapa de etiqueta Lead` | regresión: pasaba antes de construir |
| C12 | `src/lib/calendly-webhook.test.ts` | `#173 · C12 · cancelar, reagendar y cancelar de nuevo mueven el negocio cada vez` | rojo en vuelta 1: `expected []` |
| C13 | `src/lib/integracion-escritura.test.ts` | «C7», «C8», «C10», «C11» (y «C12» en cascada) | antes del ajuste: `length of 3 but got 4`, `5 but got 7`, `6 but got 9` |
| C14 | `src/lib/integracion-seguimiento.test.ts` | `INT-1 · C1 · el lead recorre las etapas y los correos de la tanda` | antes del ajuste: sobraba `mover_negocio:<LEAD>:demo_agendada:<INV1>` |

## Ajustes de esta vuelta
- `integracion-escritura`: «C7» suma la salida `mover_negocio` a `resumenSalidas()`; «C8» 4 salidas; «C10» 7 y las dos
  claves `demo_agendada` (INV1, INV2); «C11» 9, la clave `lead:<INV2>` entre las nuevas y las 4 claves `crm` exactas.
- `integracion-seguimiento` «INT-1 · C1»: la clave en su posición y `moverNegocio` llamado 1 vez con
  `("9001", "demo_agendada")`.
- Sin cambios en las aserciones de `negocio:<lead>`, de avisos ni de correos, ni en los simuladores.

## Comandos y resumen
- Antes del ajuste, `pnpm exec vitest run src/lib/integracion-escritura.test.ts src/lib/integracion-seguimiento.test.ts`
  → 16 pasados, **6 fallidos** (los 6 del gate).
- `pnpm exec vitest run src/lib/calendly-webhook.test.ts src/lib/salidas.test.ts src/lib/proveedores/hubspot-crm.test.ts src/lib/integracion-escritura.test.ts src/lib/integracion-seguimiento.test.ts`
  → **110 pasados, 0 fallidos**.
- `pnpm test` → 62 archivos, **765 pasados, 0 fallidos**. `pnpm typecheck` sin errores. `eslint` de los dos archivos
  ajustados, sin errores.
- No se corrieron las pruebas ajustadas contra el código de `origin/dev`: el candado bloqueó el comando que armaba la
  copia temporal y no se rodeó.

## Sin test
- **C11:** no es de vitest (es el diff de la rama). Se verifica con
  `git diff --stat origin/dev...HEAD -- src/lib/proveedores/crm.ts src/lib/proveedores/hubspot-crm.ts src/lib/hubspot.ts supabase/migrations ':(exclude).fabrica'`
  → salida vacía.

## Nota sobre C3 (vuelta 1, sigue vigente)
Sin `EMAIL_AVISOS_DUENO`, RF-48 deja la línea `aviso_dueno_sin_destinatario` con el texto del aviso, que trae el email
(`src/lib/avisos.ts`, fuera del alcance). El test excluye solo ese evento y revisa todas las demás líneas.

## Candado
- `src/lib/calendly-webhook.test.ts`
- `src/lib/salidas.test.ts`
- `src/lib/proveedores/hubspot-crm.test.ts`
- `src/lib/integracion-escritura.test.ts`
- `src/lib/integracion-seguimiento.test.ts`
