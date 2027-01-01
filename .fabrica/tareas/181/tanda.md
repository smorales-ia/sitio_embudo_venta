# Tanda #181 · Tanda: campaña de correo D · el aviso cuando la copia de S1 se rinde

<!-- Lo escribe scripts/fabrica/estado.mjs en cada paso de la tanda (DF-041): no se edita a mano. -->

- **Fase:** specs · **Etapa:** pruebas
- **Bloques:** 2 · listos 0 · parciales 0 · bloqueados 0 · por hacer 2
- **Detenida:** terminó la fase «solo specs». La construcción empieza cuando Sergio responde las preguntas de abajo.
- **Cómo responder:** edita el texto del issue y agrega al final una sección `## Respuestas` con una línea por pregunta («RF-53 · P2: solo horas»; la factory no lee comentarios); después quita la etiqueta «revision-responsable» de este PR. Cada respuesta manda sobre lo que la spec suponía: la factory rehace todas las specs con ellas antes de construir.

## Bloques
| k | Bloque | RF | Base | Etapa | Resultado | Vueltas | Causa |
|---|---|---|---|---|---|---|---|
| 1 | aviso si la copia de S1 se rinde | RF-96 | no | spec | — | 0 | — |
| 2 | integración | INT-1 | no | spec | — | 0 | — |

## Specs de la fase «solo specs»
| RF | Bloque | Spec | Causa |
|---|---|---|---|
| RF-96 | 1 | lista | — |
| INT-1 | 2 | lista | — |

## Preguntas para Sergio
- **RF-96** · P1 · ¿Te sirve el texto del aviso de la tabla «Textos del aviso» (asunto «Los correos de la S1 están detenidos», el motivo y los 3 pasos con la línea para pegar en Supabase), o prefieres otras palabras? · **Bloquea:** no · **Se resuelve con:** Spec RF-96 fija el contenido; el diseño §6 no trae el texto (S1).
- **RF-96** · P2 · Si reintentas la importación y vuelve a fallar, ¿quieres un segundo aviso? Hoy la spec dice que no (RF-96: «una sola vez»). · **Bloquea:** no · **Se resuelve con:** Spec RF-96; otro aviso por cada caída pide cambiar la clave (RO-08) en un pedido aparte.
