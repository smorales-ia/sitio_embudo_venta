# Tanda #125 · Tanda: escritura D · cierre en línea (contrato embudo → SaaS)

<!-- Lo escribe scripts/fabrica/estado.mjs en cada paso de la tanda (DF-041): no se edita a mano. -->

- **Fase:** construccion · **Etapa:** construccion · **Bloque en curso:** 2/3 «webhook de conversión»
- **Bloques:** 3 · listos 1 · parciales 0 · bloqueados 0 · por hacer 2

## Bloques
| k | Bloque | RF | Base | Etapa | Resultado | Vueltas | Causa |
|---|---|---|---|---|---|---|---|
| 1 | enlace con token saas | RF-54 | no | cerrada | listo | 1 | — |
| 2 | webhook de conversión | RF-55, RN-21 | no | construccion | — | 1 | — |
| 3 | integración | INT-1 | no | spec | — | 0 | — |

## Specs de la fase «solo specs»
| RF | Bloque | Spec | Causa |
|---|---|---|---|
| RF-54 | 1 | lista | — |
| RF-55 | 2 | lista | — |
| RN-21 | 2 | lista | — |
| INT-1 | 3 | lista | — |

## Preguntas para Sergio
- **RF-55** · P1 · La clave `negocio:<lead.id>` es la misma que encola Calendly al agendar. Si un lead agenda y convierte antes de que la cola cree el negocio (pasada cada 10 min), o si la salida `negocio` de Calendly terminó `fallida`, la de RF-55 se ignora por clave repetida: en el primer caso el negocio nace en «Demo agendada» y queda ahí hasta la siguiente conversión; en el segundo no se crea. ¿Se acepta ese borde? La spec sigue la Respuesta al pie de la letra. · **Bloquea:** no · **Se resuelve con:** `issue.md:37` (fija la clave) y `src/lib/calendly-webhook.ts:293`.
