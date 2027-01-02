# Tanda #162 · Tanda: réplica B · el runner, sus barreras, el navegador y el kit

<!-- Lo escribe scripts/fabrica/estado.mjs en cada paso de la tanda (DF-041): no se edita a mano. -->

- **Fase:** cerrada · **Etapa:** cerrada
- **Bloques:** 6 · listos 5 · parciales 1 · bloqueados 0 · por hacer 0
- **Reparación pendiente (FA-187):** bloque 5 (construccion: C15 pide cambiar factory.config.json (replica:check en gate.completo y regla replica/** en riesgo), ruta fija del candado sin llave de tanda; C1 a C14 construidos y en verde) · auditoría (la auditoría quedó en FALLA (veredicto)) — la tanda siguiente no parte hasta resolverlos.

## Bloques
| k | Bloque | RF | Base | Etapa | Resultado | Vueltas | Causa |
|---|---|---|---|---|---|---|---|
| 1 | esqueleto, comandos y registro de etapas | RF-67, RF-68 | sí | cerrada | listo | 3 | — |
| 2 | barreras | RF-74 | no | cerrada | listo | 1 | — |
| 3 | navegador a 375 px y filtro de red | RF-69 | no | cerrada | listo | 2 | — |
| 4 | limpiador de secretos | RF-73 | no | cerrada | listo | 1 | — |
| 5 | kit, ambientes y replica:check en el gate | RF-82 | no | bloqueada | PARCIAL | 1 | construccion: C15 pide cambiar factory.config.json (replica:check en gate.completo y regla replica/** en riesgo), ruta fija del candado sin llave de tanda; C1 a C14 construidos y en verde |
| 6 | integración | INT-1 | no | cerrada | listo | 2 | — |

## Specs de la fase «solo specs»
| RF | Bloque | Spec | Causa |
|---|---|---|---|
| RF-67 | 1 | lista | — |
| RF-68 | 1 | lista | — |
| RF-74 | 2 | lista | — |
| RF-69 | 3 | lista | — |
| RF-73 | 4 | lista | — |
| RF-82 | 5 | lista | — |
| INT-1 | 6 | lista | — |

## Preguntas para Sergio
- **RF-69** · P1 · `01-spec-INT-1.md` (versión anterior a las respuestas) agrega `alEscribir` a `crearPestana` en su propio SÍ; esta spec lo trae ahora en el bloque 3 porque `01-spec-RF-67.md` línea 74 se lo deja a RF-69. Al rehacer INT-1, esa spec solo lo pasa desde `crearAbridor` y no lo vuelve a crear · **Bloquea:** no · **Se resuelve con:** la spec de INT-1 rehecha (se escribe después de esta, skill `spec-factory` §Tanda).
