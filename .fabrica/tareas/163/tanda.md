# Tanda #163 · Tanda: réplica C · entrada, contacto y preguntas, con relectura y reanudación

<!-- Lo escribe scripts/fabrica/estado.mjs en cada paso de la tanda (DF-041): no se edita a mano. -->

- **Fase:** specs · **Etapa:** pruebas
- **Bloques:** 7 · listos 0 · parciales 0 · bloqueados 0 · por hacer 7
- **Detenida:** terminó la fase «solo specs». La construcción empieza cuando Sergio responde las preguntas de abajo.
- **Cómo responder:** edita el texto del issue y agrega al final una sección `## Respuestas` con una línea por pregunta («RF-53 · P2: solo horas»; la factory no lee comentarios); después quita la etiqueta «revision-responsable» de este PR. Cada respuesta manda sobre lo que la spec suponía: la factory rehace todas las specs con ellas antes de construir.

## Bloques
| k | Bloque | RF | Base | Etapa | Resultado | Vueltas | Causa |
|---|---|---|---|---|---|---|---|
| 1 | relectura contra el Supabase de pruebas y el espejo | RF-70 | sí | spec | — | 0 | — |
| 2 | etapa entrada | RF-75 | no | spec | — | 0 | — |
| 3 | etapa contacto | RF-76 | no | spec | — | 0 | — |
| 4 | etapa preguntas | RF-77 | no | spec | — | 0 | — |
| 5 | recorrido por oferta | RF-81 | no | spec | — | 0 | — |
| 6 | reanudación y resumen | RF-71, RF-72 | no | spec | — | 0 | — |
| 7 | integración | INT-1 | no | spec | — | 0 | — |

## Specs de la fase «solo specs»
| RF | Bloque | Spec | Causa |
|---|---|---|---|
| RF-70 | 1 | lista | — |
| RF-75 | 2 | lista | — |
| RF-76 | 3 | lista | — |
| RF-77 | 4 | lista | — |
| RF-81 | 5 | lista | — |
| RF-71 | 6 | lista | — |
| RF-72 | 6 | lista | — |
| INT-1 | 7 | lista | — |

## Preguntas para Sergio
- **RF-70** · P1 · ¿Se prefiere que el runner importe `src/content/*.ts` con Node 22 (quita tipos sin compilar) en vez del lector de texto? Pediría abrir la excepción en la skill `stack-app` y en `replica/runner.test.mjs` › C17, y el lector de C2 no haría falta · **Bloquea:** no · **Se resuelve con:** skill `stack-app` §Dónde vive cada cosa (fila «Réplica autónoma»), que hoy lo prohíbe; esta spec la sigue (S1).
- **RF-75** · P1 · RF-70 (bloque 1, base) también compara pantallas con la ficha y va a necesitar el mismo resolvedor de claves y `textoDe`: ¿su spec usa `replica/textos.mjs` (`literalDe`) y el contrato de `clic` y `textoDe` de C19 y C20? · **Bloquea:** no · **Se resuelve con:** el `01-spec-RF-70.md` de esta tarea y la spec INT-1. Si RF-70 los crea con otro nombre, este bloque usa los suyos y el director ajusta §4 antes de construir.
- **RF-76** · P1 · Los nombres que esta spec fija en el contexto de la etapa (`kit`, `literal`, `supabase`, `fetchImpl`, `direccion`, `firmar`, `dormir`) pueden chocar con los que fijen las specs de RF-70 (bloque 1) y RF-75 (bloque 2), que aún no existen · **Bloquea:** no · **Se resuelve con:** las specs de esos bloques; si ya fijaron otro nombre para lo mismo, manda el del bloque anterior y el bloque de integración (INT-1) lo une.
- **RF-76** · P2 · RF-76 dice que con el campo trampa «la app responde ok»; la pestaña ve la petición pero no su respuesta, así que aquí se mide el efecto (no queda fila) · **Bloquea:** no · **Se resuelve con:** el control K6 de la comparación (Spec §7.6, RF-86; diseño §9.1).
- **RF-71** · P1 · ¿Al retomar, la etapa `entrada` corre antes de la etapa de partida (S2), o la corrida parte literalmente en la etapa de la tabla del diseño §5.2 («empieza por la etapa de contacto»)? · **Bloquea:** no · **Se resuelve con:** Spec RF-75 (`entrada` no escribe) y RF-71 («sin repetir efectos»); si el responsable prefiere la lectura literal, cambian C6, C9 a C11 y la red de #162 en `replica/integracion.test.mjs`.
- **RF-71** · P2 · Los módulos reales de etapa (`contacto` y `preguntas` de esta tanda, `cita`, `recordatorios` y `correos` de #164) tienen que usar `contexto.reanudacion.hecho` para pasar por las pantallas anteriores sin que salga otra vez su `POST /api/lead` (la app lo manda sola al pulsar Continuar o la última respuesta, `Funnel.tsx`) y, en `descarte`, para mirar la pantalla de descarte sin volver a responder. ¿Lo fijan las specs de RF-76 y RF-77 de esta tanda y lo junta INT-1? · **Bloquea:** no · **Se resuelve con:** `01-spec-RF-76.md`, `01-spec-RF-77.md` y `01-spec-INT-1.md` de esta tanda (aún no escritas) y la spec de #164.
- **RF-72** · P1 · Una corrida lanzada a mano que termina en `NO CORRIÓ` antes de abrir el navegador no deja fila (S1). ¿Debe contar igual para el tope diario del decisor (RF-84 dice «cuenta también las lanzadas a mano»)? · **Bloquea:** no · **Se resuelve con:** la spec de RF-84 en #165; si debe contar, `registrar` también escribiría antes del navegador, y cambiarían C14 (c) y los criterios C7 y C11 (a) de `01-spec-RF-71.md`.
- **RF-72** · P2 · ¿Cómo sabrá el decisor que hay «una corrida en curso» (diseño §8.2, fila 2)? Esta spec escribe la fila al terminar, no al empezar · **Bloquea:** no · **Se resuelve con:** la spec de RF-84 en #165 (la tabla ya da `update` a `service_role`).
- **INT-1** · P1 · **Decisión de producto, para Sergio:** la app no recuerda en qué pantalla va la persona (`Funnel.tsx`, `useState`), así que al retomar con `--email` un lead que quedó en `contacto` o descartado, la réplica solo llega a las preguntas o al descarte volviendo a enviar el formulario o las respuestas (el mismo `POST /api/lead` otra vez), y la Spec RF-71 pide seguir «sin repetir efectos». ¿Al retomar, la réplica puede volver a enviar lo mismo (y lo anota), o solo relee la base sin pasar por esas pantallas? · **Bloquea:** no (esta spec une la reanudación con `entrada` y etapas que faltan, C3); sí la reanudación real en `dev` de esos dos estados · **Se resuelve con:** Spec RF-71 y diseño §5.2; hoy lo dejan a otro `01-spec-RF-71.md` §3 NO, `01-spec-RF-76.md` §3 NO y `01-spec-RF-77.md` §3 NO.
- **INT-1** · P2 · **Choque técnico, antes del bloque 2:** RF-70 · C14 fija `textoDe(selector)` = lista de textos y RF-75 · C20, texto del primer elemento o `null`; RF-70 crea `literalDe` en `replica/relectura.mjs` (`{ ok, texto }`) y RF-75 otro en `replica/textos.mjs` (cadena o `null`). Por S1 manda RF-70: hay que ajustar en `01-spec-RF-75.md` C7, C8, C15, C16, C20, C23 y la fila `replica/textos.mjs` de su §4 · **Bloquea:** no · **Se resuelve con:** `01-spec-RF-75.md` P1.
- **INT-1** · P3 · **Alcance sin dueño dentro de la tanda, antes del bloque 4:** los rótulos de las opciones (`preguntas.<id>.opciones[].label`, una lista) y el progreso (`progreso.texto`, una función) no los resuelve el lector de RF-70 (C2 los rechaza), RF-70 §3 NO deja el progreso a RF-77 y RF-77 §3 NO deja la resolución a RF-70 (su S1). Sin eso no se construyen RF-77 · C2 a C6 y C11. Propuesta: sumar a `01-spec-RF-77.md` §4 la lectura de una opción por su `value` y del texto de progreso, en `replica/relectura.mjs` · **Bloquea:** no (esta spec) · **Se resuelve con:** `01-spec-RF-70.md` §3 NO y `01-spec-RF-77.md` S1.
- **INT-1** · P4 · **Choque técnico, antes del bloque 3:** RF-70 fija que la clave del Supabase no llega a la etapa (§3 SÍ, C15) y RF-76 le pasa `contexto.supabase` con la clave y relee por su cuenta (C4, C15, C16). Por S1 manda RF-70: `contacto` relee con `contexto.relectura.releer()` · **Bloquea:** no · **Se resuelve con:** `01-spec-RF-76.md` P1.
- **INT-1** · P5 · En `dev` el espejo solo cambia cuando alguien pide la cola (diseño §9.4, D14) y solo `contacto` la pide; la relectura del espejo de `preguntas` (RF-77 · C9, `hubspot.preguntas` de su C15) verá siempre la calificación del contacto. ¿`preguntas` pide también la cola, como acción fuera de pantalla declarada (RN-31)? Cambiaría RF-77 · C12 · **Bloquea:** no (C1 no afirma el espejo de `preguntas`) · **Se resuelve con:** `01-spec-RF-76.md` S2 y diseño §6.2.
- **INT-1** · P6 · La oferta `escritura` no pasa de `entrada` con las etapas reales: `contacto` busca los rótulos de `src/content/landing.ts` (RF-76 §3 SÍ) y el de empresa de `escritura` es otro (`src/content/escritura.ts:141`, `etiquetaEmpresa`); RF-81 deja la lógica de cada etapa a su bloque. Spec RF-81 pide «sus textos» · **Bloquea:** no (el primer caso de `escritura` con etapas reales es `escritura-demo`, de #164) · **Se resuelve con:** `01-spec-RF-76.md` §3 NO y `01-spec-RF-81.md` §3 NO, antes de que #164 escriba su spec.
- **INT-1** · P7 · El bloque 2 es el primero que crea `replica/etapas/entrada.mjs` y con eso «INT-1 · C1» de #162 deja de cortar en `entrada` · `cargar`: su gate falla si no adapta esa prueba (§3 SÍ, última línea). `01-spec-RF-75.md` §4 ya trae `replica/integracion.test.mjs` · **Bloquea:** no · **Se resuelve con:** `replica/integracion.test.mjs:237-254`.
