# Tanda #66 · Tanda: escritura A · cerebro: Supabase, adaptadores y cola de salida

<!-- Lo escribe scripts/fabrica/estado.mjs en cada paso de la tanda (DF-041): no se edita a mano. -->

- **Fase:** construccion · **Etapa:** construccion · **Bloque en curso:** 3/4 «cola de salida, rutas firmadas y workflow embudo-salidas»
- **Bloques:** 4 · listos 2 · parciales 0 · bloqueados 0 · por hacer 2

## Bloques
| k | Bloque | RF | Base | Etapa | Resultado | Vueltas | Causa |
|---|---|---|---|---|---|---|---|
| 1 | migración y campo oferta | RF-42, RF-50 | sí | cerrada | listo | 1 | — |
| 2 | adaptadores, batería de contrato y HubSpot con negocios | RF-43 | no | cerrada | listo | 1 | — |
| 3 | cola de salida, rutas firmadas y workflow embudo-salidas | RF-44, RN-15, RN-16 | no | construccion | — | 2 | — |
| 4 | integración | INT-1 | no | spec | — | 0 | — |

## Specs de la fase «solo specs»
| RF | Bloque | Spec | Causa |
|---|---|---|---|
| RF-42 | 1 | lista | — |
| RF-50 | 1 | lista | — |
| RF-43 | 2 | lista | — |
| RF-44 | 3 | lista | — |
| RN-15 | 3 | lista | — |
| RN-16 | 3 | lista | — |
| INT-1 | 4 | lista | — |

## Preguntas para Sergio
- **RF-42** · P1 · «La oferta más reciente manda» (issue.md §Respuestas RF-42 · P1) se cumple cuando el cuerpo trae `oferta` (C15). Pero la Spec RF-42 dice que `toLeadRow` escribe `oferta` «solo si viene» y `/empezar` hoy no la manda (Spec §6: el Diagnóstico no cambia), así que una persona que pasó por `/escritura/empezar` y después hace `/empezar` con el mismo correo seguiría con `oferta = escritura`. Gana la Spec en este bloque (skill `spec-factory` §Respuestas, «Choques»); ¿debe `/empezar` mandar `oferta: "diagnostico"` cuando exista el flujo de la oferta? · **Bloquea:** no (el caso solo aparece cuando la tanda B construya `/escritura/empezar`; hoy ningún lead puede tener `oferta = escritura`) · **Se resuelve con:** la spec de la tanda B (RF-46, Spec §6.4), que toca `Funnel.tsx` y el cuerpo de cada flujo, con la migración ya aplicada.
