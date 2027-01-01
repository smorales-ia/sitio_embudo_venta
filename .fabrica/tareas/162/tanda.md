# Tanda #162 · Tanda: réplica B · el runner, sus barreras, el navegador y el kit

<!-- Lo escribe scripts/fabrica/estado.mjs en cada paso de la tanda (DF-041): no se edita a mano. -->

- **Fase:** specs · **Etapa:** pruebas
- **Bloques:** 6 · listos 0 · parciales 0 · bloqueados 0 · por hacer 6
- **Detenida:** terminó la fase «solo specs». La construcción empieza cuando Sergio responde las preguntas de abajo.
- **Cómo responder:** edita el texto del issue y agrega al final una sección `## Respuestas` con una línea por pregunta («RF-53 · P2: solo horas»; la factory no lee comentarios); después quita la etiqueta «revision-responsable» de este PR. Cada respuesta manda sobre lo que la spec suponía: la factory rehace todas las specs con ellas antes de construir.
- **Respuestas recibidas:** el issue cambió; se están rehaciendo todas las specs antes de construir.

## Bloques
| k | Bloque | RF | Base | Etapa | Resultado | Vueltas | Causa |
|---|---|---|---|---|---|---|---|
| 1 | esqueleto, comandos y registro de etapas | RF-67, RF-68 | sí | spec | — | 0 | — |
| 2 | barreras | RF-74 | no | spec | — | 0 | — |
| 3 | navegador a 375 px y filtro de red | RF-69 | no | spec | — | 0 | — |
| 4 | limpiador de secretos | RF-73 | no | spec | — | 0 | — |
| 5 | kit, ambientes y replica:check en el gate | RF-82 | no | spec | — | 0 | — |
| 6 | integración | INT-1 | no | spec | — | 0 | — |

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
- **RF-67** · P1 · Las tandas C (#163: RF-71, RF-72) y E (#165: RF-84) aún no tienen spec; el NO de §3 les deja las secciones del resumen, la reanudación y el decisor según el plan `02-plan-construccion-tandas.md` §4. Sus specs tienen que tenerlas en su SÍ · **Bloquea:** no · **Se resuelve con:** `01-spec-RF-71.md` y `01-spec-RF-72.md` de #163, `01-spec-RF-84.md` de #165.
- **RF-67** · P2 · Recepción, duda 1: no está confirmado que la tanda A (#161) esté en `dev`. RF-67 no depende de ella (no lee `replica_corridas` ni el espejo) · **Bloquea:** no · **Se resuelve con:** el director, con `git log origin/dev`.
- **RF-68** · P1 · ¿La spec de RF-67 (mismo bloque 1) llama a `correrCadena` con la pestaña abierta, el `email`, la `corrida` y la configuración del Supabase de pruebas, y usa `ETAPAS[].cota` para sus topes? · **Bloquea:** no · **Se resuelve con:** `01-spec-RF-67.md` de esta tanda; si no lo dice, lo une `01-spec-INT-1.md` (skill `spec-factory` §Tanda).
- **RF-68** · P2 · #163 y #164 aún no tienen spec ni carpeta en este checkout: las líneas del NO que les dejan las etapas se apoyan en el plan §4 (Tandas C y D) y en la recepción («Pedidos hermanos»), no en su SÍ · **Bloquea:** no · **Se resuelve con:** la spec de #163 y la de #164 cuando existan (son RF propias de la Spec §7.3, no alcance de esta).
- **RF-74** · P1 · RN-28 dice que en `production` el runner «solo hace `GET /` y `GET /api/salud`», pero ninguna RF de esta tanda construye el recorrido de lectura de `production`, y RF-74 juzga escrituras, no lecturas. ¿Limitar esas dos lecturas lo hace el bloque de integración (INT-1) o una tanda posterior? · **Bloquea:** no (aquí toda escritura en `production` ya falla, C8) · **Se resuelve con:** Spec RN-28 (§7.9) y §7.1; lo decide la spec de INT-1 de #162.
- **RF-69** · P1 · El contrato de la pestaña del diseño §6.1 (`clic`, `escribir`, `marcar`, `textoDe`, `focoEn`, `iframe`, `bloquear`, `pedir`) no es un requisito de RF-69 y lo necesitan las etapas RF-75 a RF-80 (#163 y #164, que aún no tienen spec): ¿el director confirma que esas tandas lo agregan a `replica/navegador.mjs` cuando lo usen? · **Bloquea:** no · **Se resuelve con:** recepción §Pedidos hermanos, plan §4 tandas C y D, y las specs de #163 y #164 cuando existan.
- **RF-69** · P2 · El bloque 1 (RF-67) se construye antes que este y su prueba «sin caso termina en NO CORRIÓ sin abrir el navegador» necesita un punto donde el runner abre el navegador: ¿lo deja inyectable para que este bloque (o INT-1) enchufe `lanzarChromium` + `conectarCdp` + `crearPestana`? · **Bloquea:** no · **Se resuelve con:** `01-spec-RF-67.md` de esta tanda y `01-spec-INT-1.md`.
- **RF-73** · P1 · ¿En qué archivo del bloque 1 se sube la imagen de cada paso (RF-68), para que el bloque de integración la haga pasar por `capturaLimpia` con `ocultarPorCdp`? · **Bloquea:** no · **Se resuelve con:** `01-spec-RF-68.md` de esta tanda y el código del bloque 1; lo une el bloque 6 (INT-1), sin comportamiento nuevo.
- **RF-82** · P1 · ¿El dominio de réplica es `replica.invalid` (S1) u otro que elijas, y la fila centinela usa `centinela@replica.invalid`? · **Bloquea:** no · **Se resuelve con:** Spec RN-30 y diseño §4.1 (no lo nombran).
- **RF-82** · P2 · El recorrido mínimo de diseño §16.3 no trae celular, y RF-24 lo exige para ver la agenda a quien califica. Esta spec no agrega el campo (el validador no lo pide) y lo deja como pista en el README del primer kit. ¿Lo agrega la tanda C o D al recorrido cuando construya esa etapa? · **Bloquea:** no · **Se resuelve con:** Spec RF-24 (§1.2) y RF-82 (lista del recorrido sin celular).
- **INT-1** · P1 · RN-28 y el diseño D12 piden que el runner mire `production` una vez al día con `GET /` y `GET /api/salud`, pero ninguna RF de §7.2 a §7.5 construye ese recorrido (lo preguntó `01-spec-RF-74.md` P1). Esta spec deja `production` con toda escritura en `NO CORRIÓ` (C4) y la dirección solo en el perfil (C15 (b)), y no construye la lectura. ¿Va como RF nueva en una tanda siguiente? · **Bloquea:** no (la parte verificable de RN-28 queda cubierta) · **Se resuelve con:** Spec RN-28 y §7.1; decisión de Sergio sobre en qué tanda entra.
- **INT-1** · P2 · Con el email `<caso>-<AAAAMMDD>@<marca>` (S1), dos corridas del mismo caso el mismo día usan el mismo lead (la app hace upsert por email). ¿Basta así, o el email lleva también la hora? · **Bloquea:** no · **Se resuelve con:** diseño §7.2 y §16.1 (solo la fecha) y la spec de RF-71 de #163 (reanudación).
