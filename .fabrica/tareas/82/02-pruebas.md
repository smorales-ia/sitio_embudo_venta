# Pruebas en rojo · tarea 82

| Cn | Archivo de test | Caso | Falla con |
|---|---|---|---|
| C1 | src/lib/embudo-oferta.test.ts | RF-46 · P1 · C1 · el flujo del Diagnóstico declara oferta diagnostico | expected undefined to be 'diagnostico' (`flujoDe(undefined).oferta`) |
| C1 (línea 25) | src/lib/embudo-oferta.test.ts | RF-46 · C5 · sin oferta el flujo es el del Diagnóstico de hoy | expected undefined to be 'diagnostico' |
| C2 | src/lib/lead.test.ts | RF-46 · P1 · C2 · el Diagnóstico manda oferta diagnostico en las 4 llamadas | falta `"oferta": "diagnostico"` en el cuerpo de contacto |
| C3 | src/lib/lead.test.ts | RF-46 · P1 · C3 · el descartado del Diagnóstico también declara la oferta | falta `"oferta": "diagnostico"` |
| C4 | src/lib/lead.test.ts | RF-46 · P1 · C4 · declarar la oferta no cambia lo que va a HubSpot | pasa hoy (guarda de no regresión) |
| C5 | src/lib/embudo-oferta.test.ts | RF-46 · P1 · C5 · /empezar ve la misma agenda y la misma página de gracias | pasa hoy (guarda) |
| C6 | src/lib/embudo-oferta.test.ts | RF-46 · P1 · C6 · las 4 llamadas de Funnel llevan la oferta del flujo | pasa hoy (guarda) |

El caso viejo «RF-46 · C9» se reemplazó por C2, C3 y C4 más «RF-46 · sin oferta explícita los cuerpos siguen sin la clave» (el cuerpo anterior de C9, sin cambios: conserva lo de «conOferta» y RF-42).

## Comando
`pnpm exec vitest run src/lib/embudo-oferta.test.ts src/lib/lead.test.ts` → 4 fallidos (C1, C1-línea 25, C2, C3), resto pasa (47 de 51 pasan, 4 fallan por la aserción del comportamiento que falta).
`pnpm typecheck` → sin errores.

## Cn sin test vitest
- C7 (texto de la Spec): se verifica con los `grep -cF`, `git diff --numstat` y `pnpm spec:check` de la spec; no es testeable con vitest.

## Candado (el constructor no puede editarlos)
- src/lib/embudo-oferta.test.ts
- src/lib/lead.test.ts
